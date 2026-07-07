import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { RawRecordsService } from '../raw-records/raw-records.service';
import { DataSource } from '../common/enums/data-source.enum';
import { ImportShopeeJsonDto, ShopeeJsonItemDto } from './dto/import-shopee-json.dto';
import { ImportShopeeCsvDto } from './dto/import-shopee-csv.dto';
import { ImportFixtureDto } from './dto/import-fixture.dto';
import { KeywordsService } from '../keywords/keywords.service';
import { ProductsService } from '../products/products.service';
import { RankSnapshotsService } from '../rank-snapshots/rank-snapshots.service';
import { ImportSearchResultsJsonDto } from './dto/import-search-results-json.dto';
import { ImportSearchResultsCsvDto } from './dto/import-search-results-csv.dto';
import * as path from 'path';
import * as fs from 'fs';

export interface ImportResult {
  source: DataSource;
  date: string;
  raw_record_id: string;
  items_imported: number;
  created: boolean;
}

@Injectable()
export class ImportsService {
  private readonly logger = new Logger(ImportsService.name);

  constructor(
    private readonly rawRecordsService: RawRecordsService,
    private readonly keywordsService: KeywordsService,
    private readonly productsService: ProductsService,
    private readonly rankSnapshotsService: RankSnapshotsService,
  ) {}

  /**
   * Import from built-in test fixture.
   * Useful for dev, demos, and pipeline validation without live Shopee access.
   */
  async importFromFixture(dto: ImportFixtureDto): Promise<ImportResult> {
    const date = dto.date ?? new Date().toISOString().slice(0, 10);
    const fixtureName = dto.fixture ?? 'raw-search-day-1';

    // Search for fixture in test directory
    const fixturePath = path.resolve(
      __dirname,
      '../../test/fixtures/shopee',
      `${fixtureName}.json`,
    );

    if (!fs.existsSync(fixturePath)) {
      throw new BadRequestException(
        `Fixture file not found: ${fixtureName}.json. Available: raw-search-day-1, raw-search-day-2`,
      );
    }

    const payload = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));
    const items = payload.items ?? [];

    this.logger.log(
      `[Import] importing fixture="${fixtureName}" items=${items.length} date=${date}`,
    );

    return this.saveToRawRecords(
      DataSource.SHOPEE,
      date,
      'fixture-import',
      'general',
      { items, source: 'fixture', fixture: fixtureName },
    );
  }

  /**
   * Import from a JSON payload.
   * Accepts an array of product items in a flexible structure.
   */
  async importFromJson(dto: ImportShopeeJsonDto): Promise<ImportResult> {
    const date = dto.date ?? new Date().toISOString().slice(0, 10);
    const query = dto.query ?? 'manual-import';
    const category = dto.category ?? 'general';

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('items array cannot be empty');
    }

    // Map simplified DTO items → Shopee raw format
    const items = dto.items.map((item, idx) =>
      this.mapJsonItemToShopeeRaw(item, idx),
    );

    this.logger.log(
      `[Import] importing JSON items=${items.length} date=${date} query="${query}"`,
    );

    return this.saveToRawRecords(DataSource.SHOPEE, date, query, category, {
      items,
      source: 'manual_json',
    });
  }

  /**
   * Import from a CSV string.
   * Detects columns from header row — order is flexible.
   * Supports common exports from Google Sheets, Excel.
   */
  async importFromCsv(dto: ImportShopeeCsvDto): Promise<ImportResult> {
    const date = dto.date ?? new Date().toISOString().slice(0, 10);
    const query = dto.query ?? 'csv-import';
    const category = dto.category ?? 'general';

    const rows = this.parseCsv(dto.csv);

    if (rows.length === 0) {
      throw new BadRequestException('CSV has no data rows');
    }

    const items = rows.map((row, idx) =>
      this.mapCsvRowToShopeeRaw(row, idx),
    );

    this.logger.log(
      `[Import] importing CSV rows=${items.length} date=${date} query="${query}"`,
    );

    return this.saveToRawRecords(DataSource.SHOPEE, date, query, category, {
      items,
      source: 'manual_csv',
    });
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async saveToRawRecords(
    source: DataSource,
    date: string,
    query: string,
    category: string,
    payload: Record<string, unknown>,
  ): Promise<ImportResult> {
    const collectedAt = new Date(`${date}T06:00:00.000Z`);
    const hash = RawRecordsService.computePayloadHash(payload);

    const { record, created } = await this.rawRecordsService.upsertByHash({
      source,
      source_record_id: `import_${source}_${date}_${hash.slice(0, 8)}`,
      query,
      category,
      collected_at: collectedAt,
      payload,
    });

    const itemCount = (payload.items as any[])?.length ?? 0;

    this.logger.log(
      `[Import] raw_record ${created ? 'created' : 'already exists'} id=${record._id} items=${itemCount}`,
    );

    return {
      source,
      date,
      raw_record_id: record._id?.toString(),
      items_imported: itemCount,
      created,
    };
  }

  /**
   * Map a simplified JSON item to Shopee raw format (compatible with normalizer).
   */
  private mapJsonItemToShopeeRaw(item: ShopeeJsonItemDto, idx: number): Record<string, unknown> {
    const itemid = item.platform_product_id ?? `manual_${idx + 1}`;
    const shopid = item.platform_shop_id ?? `shop_${idx + 1}`;

    return {
      itemid,
      shopid,
      name: item.name,
      price: item.price,
      rating_star: item.rating ?? 0,
      cmt_count: item.review_count ?? 0,
      item_rating: {
        rating_star: item.rating ?? 0,
        rating_count: [0, 0, 0, 0, 0, item.review_count ?? 0],
      },
      sold: item.sold ?? 0,
      historical_sold: item.historical_sold ?? item.sold ?? 0,
      liked_count: 0,
      shop_location: item.shop_location ?? '',
      shop_name: item.shop_name ?? '',
      image: item.image_url ?? '',
      item_url: item.url ?? `https://shopee.vn/product/${shopid}/${itemid}`,
    };
  }

  /**
   * Parse CSV string with flexible column detection.
   * Supports comma-separated and tab-separated (TSV from Google Sheets paste).
   */
  private parseCsv(csv: string): Record<string, string>[] {
    const lines = csv.trim().split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];

    // Detect delimiter: tab (from Sheets) or comma
    const delimiter = lines[0].includes('\t') ? '\t' : ',';
    const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase());

    return lines.slice(1).map((line) => {
      const values = line.split(delimiter);
      const row: Record<string, string> = {};
      headers.forEach((header, i) => {
        row[header] = (values[i] ?? '').trim();
      });
      return row;
    });
  }

  /**
   * Map CSV row (flexible column names) to Shopee raw format.
   */
  private mapCsvRowToShopeeRaw(row: Record<string, string>, idx: number): Record<string, unknown> {
    const name = row['name'] ?? row['tên'] ?? row['ten'] ?? `Product ${idx + 1}`;
    const price = parseFloat(row['price'] ?? row['giá'] ?? row['gia'] ?? '0') || 0;
    const rating = parseFloat(row['rating'] ?? row['đánh giá'] ?? '0') || 0;
    const reviewCount = parseInt(row['review_count'] ?? row['review'] ?? row['đánh_giá'] ?? '0', 10) || 0;
    const sold = parseInt(row['sold'] ?? row['đã bán'] ?? row['ban'] ?? '0', 10) || 0;
    const historicalSold = parseInt(row['historical_sold'] ?? row['tổng_bán'] ?? String(sold), 10) || sold;
    const shopName = row['shop_name'] ?? row['shop'] ?? row['cửa hàng'] ?? '';
    const shopLocation = row['shop_location'] ?? row['location'] ?? row['địa chỉ'] ?? '';
    const url = row['url'] ?? row['link'] ?? '';
    const itemId = row['product_id'] ?? row['id'] ?? `csv_${idx + 1}`;
    const shopId = row['shop_id'] ?? `csvshop_${idx + 1}`;

    return {
      itemid: itemId,
      shopid: shopId,
      name,
      price: price,
      rating_star: rating,
      cmt_count: reviewCount,
      item_rating: {
        rating_star: rating,
        rating_count: [0, 0, 0, 0, 0, reviewCount],
      },
      sold,
      historical_sold: historicalSold,
      liked_count: 0,
      shop_location: shopLocation,
      shop_name: shopName,
      image: '',
      item_url: url,
    };
  }

  /**
   * Import search results from JSON format and automatically normalize them.
   */
  async importSearchResultsJson(
    dto: ImportSearchResultsJsonDto,
  ): Promise<{ items_processed: number; raw_record_id: string }> {
    const platform = dto.platform.toLowerCase().trim();
    const source = DataSource.SHOPEE; // default
    const date = dto.date ?? new Date().toISOString().slice(0, 10);
    const collectedAt = new Date(`${date}T06:00:00.000Z`);

    const keywordDoc = await this.keywordsService.findOrCreate(platform, dto.keyword);

    const shopeeItems = dto.items.map((item, idx) => {
      const parsedUrl = this.parseShopeeUrl(item.url || '');
      const shopid = parsedUrl?.shopid ?? 'manual';
      const itemid = parsedUrl?.itemid ?? `prod_${this.hashString(item.url || item.name) || idx}`;

      return {
        itemid,
        shopid,
        name: item.name,
        price: item.price ?? 0,
        rating_star: item.rating ?? 0,
        cmt_count: 0,
        item_rating: {
          rating_star: item.rating ?? 0,
          rating_count: [0, 0, 0, 0, 0, 0],
        },
        sold: 0,
        historical_sold: 0,
        liked_count: 0,
        shop_location: item.location ?? '',
        shop_name: item.shop_name ?? '',
        image: item.image_url ?? '',
        item_url: item.url ?? `https://shopee.vn/product/${shopid}/${itemid}`,
        rank: item.rank,
        discount: item.discount ?? 0,
      };
    });

    const payload = {
      items: shopeeItems,
      source: 'search_results_json',
      keyword: dto.keyword,
      platform,
    };

    const hash = RawRecordsService.computePayloadHash(payload);
    const { record } = await this.rawRecordsService.upsertByHash({
      source,
      source_record_id: `import_sr_${platform}_${date}_${hash.slice(0, 8)}`,
      query: dto.keyword,
      category: keywordDoc.category || 'imported',
      collected_at: collectedAt,
      payload,
    });

    for (const rawItem of shopeeItems) {
      const platform_product_id = `${rawItem.shopid}_${rawItem.itemid}`;
      const productDto = {
        canonical_name: rawItem.name,
        normalized_name: rawItem.name.toLowerCase().trim(),
        source,
        platform_product_id,
        platform_shop_id: rawItem.shopid,
        shop_name: rawItem.shop_name,
        shop_location: rawItem.shop_location,
        category: keywordDoc.category || 'imported',
        url: rawItem.item_url,
        image_url: rawItem.image,
        price: rawItem.price,
        currency: 'VND',
        rating: rawItem.rating_star,
        review_count: 0,
        sold: 0,
        historical_sold: 0,
        last_seen_at: collectedAt,
      };

      const { product } = await this.productsService.upsert(productDto);

      const page = Math.ceil(rawItem.rank / 50) || 1;
      const position = ((rawItem.rank - 1) % 50) + 1;

      await this.rankSnapshotsService.upsert({
        product_id: product._id.toString(),
        keyword_id: keywordDoc._id.toString(),
        platform,
        date,
        rank: rawItem.rank,
        page,
        position,
        price: rawItem.price,
        rating: rawItem.rating_star,
        discount: rawItem.discount,
        search_result_url: rawItem.item_url,
        raw_record_id: record._id.toString(),
        collected_at: collectedAt,
      });
    }

    return {
      items_processed: shopeeItems.length,
      raw_record_id: record._id.toString(),
    };
  }

  /**
   * Import search results from CSV format and automatically normalize them.
   */
  async importSearchResultsCsv(
    dto: ImportSearchResultsCsvDto,
  ): Promise<{ items_processed: number; raw_record_id: string }> {
    const rows = this.parseCsv(dto.csv);
    if (rows.length === 0) {
      throw new BadRequestException('CSV has no data rows');
    }

    const items = rows.map((row, idx) => {
      const rankVal = parseInt(row['rank'] ?? row['thứ hạng'] ?? row['xếp hạng'] ?? String(idx + 1), 10);
      const rank = isNaN(rankVal) ? idx + 1 : rankVal;

      const name = row['name'] ?? row['tên'] ?? row['ten'] ?? `Product ${idx + 1}`;
      const url = row['url'] ?? row['link'] ?? '';
      const imageUrl = row['image_url'] ?? row['image'] ?? row['ảnh'] ?? '';
      const price = parseFloat(row['price'] ?? row['giá'] ?? row['gia'] ?? '0') || 0;
      const discount = parseFloat(row['discount'] ?? row['giảm giá'] ?? '0') || 0;
      const rating = parseFloat(row['rating'] ?? row['đánh giá'] ?? '0') || 0;
      const shopName = row['shop_name'] ?? row['shop'] ?? row['cửa hàng'] ?? '';
      const location = row['location'] ?? row['địa chỉ'] ?? row['vị trí'] ?? '';

      return {
        rank,
        name,
        url,
        image_url: imageUrl,
        price,
        discount,
        rating,
        shop_name: shopName,
        location,
      };
    });

    return this.importSearchResultsJson({
      platform: dto.platform,
      keyword: dto.keyword,
      date: dto.date,
      items,
    });
  }

  private parseShopeeUrl(url: string): { shopid: string; itemid: string } | null {
    if (!url) return null;
    const match1 = url.match(/i\.(\d+)\.(\d+)/);
    if (match1) {
      return { shopid: match1[1], itemid: match1[2] };
    }
    const match2 = url.match(/product\/(\d+)\/(\d+)/);
    if (match2) {
      return { shopid: match2[1], itemid: match2[2] };
    }
    return null;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }
}
