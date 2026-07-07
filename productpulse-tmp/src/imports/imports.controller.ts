import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ImportsService } from './imports.service';
import { ImportShopeeJsonDto } from './dto/import-shopee-json.dto';
import { ImportShopeeCsvDto } from './dto/import-shopee-csv.dto';
import { ImportFixtureDto } from './dto/import-fixture.dto';
import { ImportSearchResultsJsonDto } from './dto/import-search-results-json.dto';
import { ImportSearchResultsCsvDto } from './dto/import-search-results-csv.dto';

@Controller('imports')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  /**
   * POST /imports/fixture/shopee
   *
   * Import sản phẩm từ fixture data có sẵn trong hệ thống.
   * Dùng để test pipeline mà không cần Shopee API.
   *
   * Body (optional):
   *   { "date": "2026-07-05", "fixture": "raw-search-day-1" }
   */
  @Post('fixture/shopee')
  @HttpCode(HttpStatus.OK)
  async importFixture(@Body() dto: ImportFixtureDto) {
    const result = await this.importsService.importFromFixture(dto);
    return {
      ok: true,
      message: `Imported ${result.items_imported} items from fixture. Run /jobs/normalize next.`,
      data: result,
    };
  }

  /**
   * POST /imports/shopee-json
   *
   * Import sản phẩm từ JSON payload thủ công.
   * Phù hợp khi lấy data từ bất kỳ nguồn nào và convert sang format chuẩn.
   *
   * Body:
   * {
   *   "date": "2026-07-05",
   *   "category": "health",
   *   "query": "may massage dau goi",
   *   "items": [
   *     { "name": "May massage", "price": 189000, "rating": 4.7, "sold": 500, ... }
   *   ]
   * }
   */
  @Post('shopee-json')
  @HttpCode(HttpStatus.OK)
  async importJson(@Body() dto: ImportShopeeJsonDto) {
    const result = await this.importsService.importFromJson(dto);
    return {
      ok: true,
      message: `Imported ${result.items_imported} items. Run /jobs/normalize next.`,
      data: result,
    };
  }

  /**
   * POST /imports/shopee-csv
   *
   * Import sản phẩm từ CSV (từ Google Sheets, Excel, hoặc paste thủ công).
   * Tự động detect delimiter (comma hoặc tab).
   *
   * Body:
   * {
   *   "date": "2026-07-05",
   *   "category": "health",
   *   "query": "may massage",
   *   "csv": "name,price,rating,review_count,sold,shop_name\nMay massage,189000,4.7,200,500,Khoe Moi Ngay"
   * }
   *
   * Columns hỗ trợ (tiếng Anh + tiếng Việt):
   *   name / tên / ten
   *   price / giá / gia
   *   rating / đánh giá
   *   review_count / review
   *   sold / đã bán / ban
   *   historical_sold / tổng_bán
   *   shop_name / shop / cửa hàng
   *   shop_location / location / địa chỉ
   *   url / link
   */
  @Post('shopee-csv')
  @HttpCode(HttpStatus.OK)
  async importCsv(@Body() dto: ImportShopeeCsvDto) {
    const result = await this.importsService.importFromCsv(dto);
    return {
      ok: true,
      message: `Imported ${result.items_imported} items from CSV. Run /jobs/normalize next.`,
      data: result,
    };
  }

  /**
   * POST /imports/search-results/json
   *
   * Import và tự động normalize rank snapshots từ JSON.
   */
  @Post('search-results/json')
  @HttpCode(HttpStatus.OK)
  async importSearchResultsJson(@Body() dto: ImportSearchResultsJsonDto) {
    const result = await this.importsService.importSearchResultsJson(dto);
    return {
      ok: true,
      message: `Successfully imported and normalized ${result.items_processed} items.`,
      data: result,
    };
  }

  /**
   * POST /imports/search-results/csv
   *
   * Import và tự động normalize rank snapshots từ CSV.
   */
  @Post('search-results/csv')
  @HttpCode(HttpStatus.OK)
  async importSearchResultsCsv(@Body() dto: ImportSearchResultsCsvDto) {
    const result = await this.importsService.importSearchResultsCsv(dto);
    return {
      ok: true,
      message: `Successfully imported and normalized ${result.items_processed} items.`,
      data: result,
    };
  }
}
