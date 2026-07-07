import { CollectJobProcessor, CollectJobResult } from './collect-job.processor';
import { ShopeeCollectorService } from '../shopee/shopee-collector.service';
import { WatchlistService } from '../watchlist/watchlist.service';
import { DataSource } from '../../common/enums/data-source.enum';
import { Job } from 'bullmq';

describe('CollectJobProcessor', () => {
  let processor: CollectJobProcessor;
  let mockShopeeCollector: { collect: jest.Mock };
  let mockWatchlistService: { getEnabledKeywords: jest.Mock };

  const makeJob = (data: object, overrides?: object): Partial<Job> => ({
    id: 'test-job-1',
    data,
    updateProgress: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockShopeeCollector = {
      collect: jest.fn().mockResolvedValue([{ source: DataSource.SHOPEE }]),
    };

    mockWatchlistService = {
      getEnabledKeywords: jest.fn().mockReturnValue([
        { keyword: 'may massage dau goi', category: 'health', limit_per_keyword: 60, enabled: true },
        { keyword: 'may hut bui mini', category: 'household', limit_per_keyword: 60, enabled: true },
      ]),
    };

    processor = new CollectJobProcessor(
      mockShopeeCollector as unknown as ShopeeCollectorService,
      mockWatchlistService as unknown as WatchlistService,
    );
  });

  it('processes all enabled keywords and returns correct counts', async () => {
    const job = makeJob({ source: 'shopee', date: '2026-07-07' });

    const result = await processor.process(job as Job) as CollectJobResult;

    expect(result.total_keywords).toBe(2);
    expect(result.succeeded_keywords).toBe(2);
    expect(result.failed_keywords).toBe(0);
    expect(result.raw_records_created).toBe(2); // 1 record per keyword
    expect(result.errors).toHaveLength(0);
  });

  it('isolates failures — one keyword failing does not stop others', async () => {
    // First keyword fails, second succeeds
    mockShopeeCollector.collect
      .mockRejectedValueOnce(new Error('timeout after 3 attempts'))
      .mockResolvedValueOnce([{ source: DataSource.SHOPEE }]);

    const job = makeJob({ source: 'shopee', date: '2026-07-07' });

    const result = await processor.process(job as Job) as CollectJobResult;

    expect(result.succeeded_keywords).toBe(1);
    expect(result.failed_keywords).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].keyword).toBe('may massage dau goi');
    expect(result.errors[0].error).toMatch(/timeout/);
    // Second keyword still ran
    expect(mockShopeeCollector.collect).toHaveBeenCalledTimes(2);
  });

  it('all keywords fail — still returns a result object, does not throw', async () => {
    mockShopeeCollector.collect.mockRejectedValue(new Error('network error'));

    const job = makeJob({ source: 'shopee', date: '2026-07-07' });

    const result = await processor.process(job as Job) as CollectJobResult;

    expect(result.failed_keywords).toBe(2);
    expect(result.succeeded_keywords).toBe(0);
    expect(result.errors).toHaveLength(2);
  });

  it('throws for unsupported source', async () => {
    const job = makeJob({ source: 'tiktok', date: '2026-07-07' });

    await expect(processor.process(job as Job)).rejects.toThrow(
      /Unsupported source/,
    );
  });

  it('passes keyword filter from job data to watchlist', async () => {
    const job = makeJob({
      source: 'shopee',
      date: '2026-07-07',
      keywords: ['may massage dau goi'],
    });

    await processor.process(job as Job);

    expect(mockWatchlistService.getEnabledKeywords).toHaveBeenCalledWith([
      'may massage dau goi',
    ]);
  });
});
