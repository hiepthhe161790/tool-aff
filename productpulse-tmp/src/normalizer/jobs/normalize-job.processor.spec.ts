import { NormalizeJobProcessor } from './normalize-job.processor';
import { NormalizerService, NormalizerResult } from '../normalizer.service';
import { DataSource } from '../../common/enums/data-source.enum';
import { Job } from 'bullmq';

describe('NormalizeJobProcessor', () => {
  let processor: NormalizeJobProcessor;
  let mockNormalizerService: { normalize: jest.Mock };

  const makeJob = (data: object, overrides?: object): Partial<Job> => ({
    id: 'test-job-normalize-1',
    data,
    updateProgress: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockNormalizerService = {
      normalize: jest.fn(),
    };

    processor = new NormalizeJobProcessor(
      mockNormalizerService as unknown as NormalizerService,
    );
  });

  it('should process job, call service, update progress, and return results', async () => {
    const jobData = { source: DataSource.SHOPEE, date: '2026-07-01' };
    const job = makeJob(jobData);

    const mockResult: NormalizerResult = {
      source: DataSource.SHOPEE,
      date: '2026-07-01',
      processed_raw_records: 1,
      products_processed: 3,
      snapshots_processed: 3,
    };
    mockNormalizerService.normalize.mockResolvedValue(mockResult);

    const result = await processor.process(job as Job);

    expect(mockNormalizerService.normalize).toHaveBeenCalledWith(DataSource.SHOPEE, '2026-07-01');
    expect(job.updateProgress).toHaveBeenCalledWith(10);
    expect(job.updateProgress).toHaveBeenCalledWith(100);
    expect(result).toEqual(mockResult);
  });

  it('fails if normalizer service throws', async () => {
    const jobData = { source: DataSource.SHOPEE, date: '2026-07-01' };
    const job = makeJob(jobData);

    mockNormalizerService.normalize.mockRejectedValue(new Error('Database unavailable'));

    await expect(processor.process(job as Job)).rejects.toThrow(
      /Database unavailable/,
    );
  });
});
