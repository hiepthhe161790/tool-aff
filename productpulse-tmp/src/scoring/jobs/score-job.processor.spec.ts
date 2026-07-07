import { ScoreJobProcessor } from './score-job.processor';
import { ScoringService, ScoringResult } from '../scoring.service';
import { DataSource } from '../../common/enums/data-source.enum';
import { Job } from 'bullmq';

describe('ScoreJobProcessor', () => {
  let processor: ScoreJobProcessor;
  let mockScoringService: { generateOpportunities: jest.Mock };

  const makeJob = (data: object, overrides?: object): Partial<Job> => ({
    id: 'test-job-score-1',
    data,
    updateProgress: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  });

  beforeEach(() => {
    jest.clearAllMocks();

    mockScoringService = {
      generateOpportunities: jest.fn(),
    };

    processor = new ScoreJobProcessor(
      mockScoringService as unknown as ScoringService,
    );
  });

  it('should process job, call service, update progress, and return results', async () => {
    const jobData = { source: DataSource.SHOPEE, date: '2026-07-07' };
    const job = makeJob(jobData);

    const mockResult: ScoringResult = {
      source: DataSource.SHOPEE,
      date: '2026-07-07',
      snapshots_evaluated: 5,
      opportunities_created: 5,
    };
    mockScoringService.generateOpportunities.mockResolvedValue(mockResult);

    const result = await processor.process(job as Job);

    expect(mockScoringService.generateOpportunities).toHaveBeenCalledWith(DataSource.SHOPEE, '2026-07-07');
    expect(job.updateProgress).toHaveBeenCalledWith(10);
    expect(job.updateProgress).toHaveBeenCalledWith(100);
    expect(result).toEqual(mockResult);
  });

  it('fails if scoring service throws', async () => {
    const jobData = { source: DataSource.SHOPEE, date: '2026-07-07' };
    const job = makeJob(jobData);

    mockScoringService.generateOpportunities.mockRejectedValue(new Error('Scoring engine crash'));

    await expect(processor.process(job as Job)).rejects.toThrow(
      /Scoring engine crash/,
    );
  });
});
