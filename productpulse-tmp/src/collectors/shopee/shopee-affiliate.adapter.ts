import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RawRecordsService } from '../../raw-records/raw-records.service';
import { DataSource } from '../../common/enums/data-source.enum';
import { CollectedRecord } from '../collector.interface';

/**
 * Shopee Affiliate API Adapter
 *
 * Uses the official Shopee Affiliate API (open-api.affiliate.shopee.vn).
 * Only activated when SHOPEE_AFFILIATE_API_KEY is present in environment.
 *
 * Benefits over public API crawler:
 * - Official, stable, TOS-compliant
 * - Includes commission_rate per product — critical for MMO/Affiliate scoring
 * - Not blocked by anti-bot measures
 * - Deployable on VPS without IP rotation
 *
 * To activate:
 * 1. Register at https://affiliate.shopee.vn/
 * 2. Apply for API access in Developer section
 * 3. Set SHOPEE_AFFILIATE_API_KEY=your_key in .env
 *
 * Reference: https://open.shopee.com/documents (Affiliate API section)
 */
@Injectable()
export class ShopeeAffiliateAdapter {
  private readonly logger = new Logger(ShopeeAffiliateAdapter.name);
  private readonly apiKey: string | undefined;
  private readonly apiBaseUrl = 'https://open-api.affiliate.shopee.vn/graphql';

  constructor(
    private readonly configService: ConfigService,
    private readonly rawRecordsService: RawRecordsService,
  ) {
    this.apiKey = this.configService.get<string>('SHOPEE_AFFILIATE_API_KEY');
  }

  get isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Collect hot/trending products with commission rates from Shopee Affiliate API.
   * Returns collected records ready for normalizer.
   */
  async collect(keyword: string, category?: string): Promise<CollectedRecord[]> {
    if (!this.isConfigured) {
      this.logger.warn(
        `[ShopeeAffiliate] SHOPEE_AFFILIATE_API_KEY not configured — skipping. ` +
        `Register at https://affiliate.shopee.vn/ to enable this collector.`,
      );
      return [];
    }

    this.logger.log(
      `[ShopeeAffiliate] collecting keyword="${keyword}" via Affiliate API`,
    );

    try {
      // GraphQL query for Shopee Affiliate product search
      // NOTE: Exact schema depends on Shopee Affiliate API version you are approved for.
      // This stub shows the expected query structure.
      const query = `
        query SearchProducts($keyword: String!, $limit: Int!) {
          searchProducts(keyword: $keyword, limit: $limit) {
            items {
              itemId
              shopId
              productName
              priceMin
              priceMax
              ratingStar
              sold
              commissionRate
              shopName
              productLink
              imageUrl
            }
          }
        }
      `;

      const response = await fetch(this.apiBaseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          query,
          variables: { keyword, limit: 50 },
        }),
      });

      if (!response.ok) {
        throw new Error(`Affiliate API responded with status ${response.status}`);
      }

      const data = await response.json() as any;
      const items = data?.data?.searchProducts?.items ?? [];

      if (items.length === 0) {
        this.logger.warn(
          `[ShopeeAffiliate] no items returned for keyword="${keyword}"`,
        );
        return [];
      }

      // Map to Shopee raw format (same as public adapter for normalizer compatibility)
      const shopeeItems = items.map((item: any) => ({
        itemid: String(item.itemId),
        shopid: String(item.shopId),
        name: item.productName,
        price: item.priceMin ?? 0,
        item_rating: {
          rating_star: item.ratingStar ?? 0,
          rating_count: [0, 0, 0, 0, 0, 0],
        },
        sold: item.sold ?? 0,
        historical_sold: item.sold ?? 0,
        liked_count: 0,
        shop_location: '',
        shop_name: item.shopName ?? '',
        image: item.imageUrl ?? '',
        item_url: item.productLink ?? '',
        // Affiliate-specific fields
        commission_rate: item.commissionRate ?? 0.05,
      }));

      const date = new Date().toISOString().slice(0, 10);
      const payload = {
        items: shopeeItems,
        source: 'shopee_affiliate',
        keyword,
        commission_rates: shopeeItems.map((i: any) => ({
          platform_product_id: i.itemid,
          commission_rate: i.commission_rate,
        })),
      };

      const hash = RawRecordsService.computePayloadHash(payload);
      const { record, created } = await this.rawRecordsService.upsertByHash({
        source: DataSource.SHOPEE,
        source_record_id: `affiliate_${date}_${keyword}_${hash.slice(0, 8)}`,
        query: keyword,
        category: category ?? 'general',
        collected_at: new Date(),
        payload,
      });

      this.logger.log(
        `[ShopeeAffiliate] saved ${shopeeItems.length} items for keyword="${keyword}" created=${created}`,
      );

      return [
        {
          source: DataSource.SHOPEE,
          sourceRecordId: record._id?.toString() ?? `affiliate_${date}_${keyword}_${hash.slice(0, 8)}`,
          query: keyword,
          category: category ?? 'general',
          collectedAt: new Date(),
          payload,
          payloadHash: hash,
        },
      ];
    } catch (err) {
      this.logger.error(
        `[ShopeeAffiliate] failed to collect keyword="${keyword}": ${err.message}`,
      );
      throw err;
    }
  }
}
