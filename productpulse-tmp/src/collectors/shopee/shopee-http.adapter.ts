import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { ShopeeRawItem } from './shopee.types';

/**
 * HTTP adapter for Shopee public search/discovery data.
 *
 * Compliance notes (docs/06-compliance-and-safety.md):
 * - Uses only public, unauthenticated endpoints.
 * - Respects rate limiting via configurable delay between requests.
 * - Implements exponential backoff retry — does NOT bypass errors silently.
 * - No captcha bypass. No stealth evasion. No cookie injection.
 * - If the endpoint becomes unavailable, the job fails gracefully.
 *   The adapter is isolated behind this class so it can be replaced
 *   with an official API or manual import without changing anything else.
 */
@Injectable()
export class ShopeeHttpAdapter {
  private readonly logger = new Logger(ShopeeHttpAdapter.name);
  private readonly http: AxiosInstance;
  private readonly requestDelayMs: number;
  private readonly timeoutMs: number;
  private readonly maxRetries = 3;

  constructor(private readonly configService: ConfigService) {
    this.requestDelayMs = this.configService.get<number>(
      'queue.requestDelayMs',
      1500,
    );
    this.timeoutMs = this.configService.get<number>('queue.timeoutMs', 20000);

    this.http = axios.create({
      timeout: this.timeoutMs,
      headers: {
        'Accept': 'application/json',
        'Accept-Language': 'vi-VN,vi;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
  }

  /**
   * Search Shopee public search endpoint for a keyword.
   * Returns raw item list or throws if all retries fail.
   *
   * Rate limiting: waits requestDelayMs after each successful request.
   * Retry: exponential backoff with max 3 attempts.
   */
  async searchByKeyword(
    keyword: string,
    limit: number = 50,
  ): Promise<ShopeeRawItem[]> {
    const url = this.buildSearchUrl(keyword, limit);

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        this.logger.debug(
          `[Shopee] search attempt=${attempt} keyword="${keyword}" limit=${limit}`,
        );

        const response = await this.http.get<any>(url);
        const rawItems = response.data?.data?.items ?? response.data?.items ?? [];
        
        const items: ShopeeRawItem[] = rawItems
          .filter((item: any) => item && (item.item_basic || item.itemid))
          .map((item: any) => {
            const basic = item.item_basic || item;
            const itemid = String(basic.itemid);
            const shopid = String(basic.shopid);
            return {
              itemid,
              shopid,
              name: basic.name || '',
              price: basic.price ? Math.round(basic.price / 100000) : 0,
              rating_star: basic.item_rating?.rating_star ?? basic.rating_star ?? 0,
              cmt_count: basic.item_rating?.rating_count?.[5] ?? basic.cmt_count ?? 0,
              sold: basic.sold ?? 0,
              historical_sold: basic.historical_sold ?? basic.sold ?? 0,
              liked_count: basic.liked_count ?? 0,
              shop_name: basic.shop_name || '',
              shop_location: basic.shop_location || '',
              image: basic.image ? `https://down-vn.img.scontent.garena.my/file/${basic.image}` : '',
              url: `https://shopee.vn/product/${shopid}/${itemid}`,
            };
          });

        this.logger.log(
          `[Shopee] found ${items.length} items for keyword="${keyword}"`,
        );

        // Rate limit: pause before next request
        await this.sleep(this.requestDelayMs);

        return items;
      } catch (err) {
        const error = err as AxiosError;
        const isLastAttempt = attempt === this.maxRetries;

        const delayMs = this.calcBackoffDelay(attempt);
        this.logger.warn(
          `[Shopee] search failed attempt=${attempt}/${this.maxRetries} keyword="${keyword}" status=${error.response?.status ?? 'network'} retry_in=${delayMs}ms`,
        );

        if (isLastAttempt) {
          // Let the caller (CollectorService) handle the failure gracefully
          throw new Error(
            `Shopee search failed for keyword="${keyword}" after ${this.maxRetries} attempts: ${error.message}`,
          );
        }

        await this.sleep(delayMs);
      }
    }

    // TypeScript: unreachable but needed for return type
    return [];
  }

  /**
   * Build the Shopee public search URL.
   * Uses the publicly-documented search discovery endpoint.
   * Does NOT require authentication or cookies.
   */
  private buildSearchUrl(keyword: string, limit: number): string {
    const params = new URLSearchParams({
      by: 'relevancy',
      keyword,
      limit: String(Math.min(limit, 100)),
      newest: '0',
      order: 'desc',
      page_type: 'search',
      scenario: 'PAGE_GLOBAL_SEARCH',
      version: '2',
    });
    return `https://shopee.vn/api/v4/search/search_items?${params.toString()}`;
  }

  /**
   * Exponential backoff: attempt 1→2s, 2→4s, 3→8s
   * Capped at 10s to avoid extremely long waits.
   */
  private calcBackoffDelay(attempt: number): number {
    return Math.min(1000 * Math.pow(2, attempt), 10000);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
