import { WatchlistService } from './watchlist.service';

describe('WatchlistService', () => {
  let service: WatchlistService;

  beforeEach(() => {
    service = new WatchlistService();
  });

  it('getEnabledKeywords returns only enabled entries', () => {
    const enabled = service.getEnabledKeywords();
    const all = service.getAll();

    expect(enabled.length).toBeLessThanOrEqual(all.length);
    expect(enabled.every((q) => q.enabled)).toBe(true);
  });

  it('default watchlist has at least 1 enabled keyword', () => {
    const enabled = service.getEnabledKeywords();
    expect(enabled.length).toBeGreaterThan(0);
  });

  it('filters by keyword when keywordFilter is provided', () => {
    const result = service.getEnabledKeywords(['may massage dau goi']);
    expect(result.every((q) => q.keyword === 'may massage dau goi')).toBe(true);
  });

  it('returns empty array when filter matches no enabled keyword', () => {
    const result = service.getEnabledKeywords(['nonexistent keyword xyz']);
    expect(result).toHaveLength(0);
  });

  it('setEnabled disables a keyword', () => {
    const keyword = service.getEnabledKeywords()[0].keyword;
    service.setEnabled(keyword, false);

    const enabled = service.getEnabledKeywords();
    expect(enabled.find((q) => q.keyword === keyword)).toBeUndefined();
  });

  it('setEnabled returns false for unknown keyword', () => {
    const result = service.setEnabled('nonexistent keyword', false);
    expect(result).toBe(false);
  });

  it('setWatchlist replaces the watchlist', () => {
    service.setWatchlist([
      { keyword: 'custom keyword', category: 'test', limit_per_keyword: 10, enabled: true },
    ]);
    const enabled = service.getEnabledKeywords();
    expect(enabled).toHaveLength(1);
    expect(enabled[0].keyword).toBe('custom keyword');
  });
});
