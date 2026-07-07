import { Injectable, Logger } from '@nestjs/common';
import { ShopeeQueryConfig } from '../shopee/shopee.types';

/**
 * Default keyword watchlist — MVP starting point.
 * In future phases, this will be configurable via PUT /config/watchlist API
 * and stored in MongoDB. For Phase 2, it is hardcoded here as config.
 *
 * Each entry is independently enabled/disabled.
 * limit_per_keyword controls max items fetched per query run.
 */
const DEFAULT_WATCHLIST: ShopeeQueryConfig[] = [
  {
    keyword: 'may massage dau goi',
    category: 'health',
    limit_per_keyword: 60,
    enabled: true,
  },
  {
    keyword: 'may hut bui mini cam tay',
    category: 'household',
    limit_per_keyword: 60,
    enabled: true,
  },
  {
    keyword: 'may lam sach kinh mat',
    category: 'accessories',
    limit_per_keyword: 60,
    enabled: true,
  },
  {
    keyword: 'den cam ung ngu',
    category: 'household',
    limit_per_keyword: 60,
    enabled: true,
  },
  {
    keyword: 'giam can thuc pham chuc nang',
    category: 'health',
    limit_per_keyword: 50,
    // Disabled: risky_claim risk per docs/03-scoring-algorithm.md
    enabled: false,
  },
];

@Injectable()
export class WatchlistService {
  private readonly logger = new Logger(WatchlistService.name);
  private watchlist: ShopeeQueryConfig[] = [...DEFAULT_WATCHLIST];

  /**
   * Get all enabled keywords from the watchlist.
   * If keywordFilter is provided, only return matching keywords (for manual override).
   */
  getEnabledKeywords(keywordFilter?: string[]): ShopeeQueryConfig[] {
    let list = this.watchlist.filter((q) => q.enabled);

    if (keywordFilter && keywordFilter.length > 0) {
      list = list.filter((q) => keywordFilter.includes(q.keyword));
    }

    this.logger.debug(
      `[Watchlist] ${list.length} enabled keywords` +
        (keywordFilter ? ` (filtered from ${keywordFilter.length})` : ''),
    );

    return list;
  }

  getAll(): ShopeeQueryConfig[] {
    return [...this.watchlist];
  }

  /**
   * Replace watchlist (called from admin API PUT /config/watchlist in future phase).
   */
  setWatchlist(configs: ShopeeQueryConfig[]): void {
    this.watchlist = configs;
    this.logger.log(`[Watchlist] updated: ${configs.length} entries`);
  }

  /**
   * Toggle a single keyword on/off.
   */
  setEnabled(keyword: string, enabled: boolean): boolean {
    const entry = this.watchlist.find((q) => q.keyword === keyword);
    if (!entry) return false;
    entry.enabled = enabled;
    return true;
  }
}
