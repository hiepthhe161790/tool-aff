import { ScoringService } from './scoring.service';
import { SnapshotsService } from '../snapshots/snapshots.service';
import { ProductsService } from '../products/products.service';
import { OpportunitiesService } from '../opportunities/opportunities.service';
import { DataSource } from '../common/enums/data-source.enum';
import { Types } from 'mongoose';
import { AIService } from '../ai/ai.service';

describe('ScoringService', () => {
  let service: ScoringService;
  let mockSnapshotsService: {
    findByDate: jest.Mock;
    findByProductAndDate: jest.Mock;
    findByProductAndDateRange: jest.Mock;
  };
  let mockProductsService: { findById: jest.Mock };
  let mockOpportunitiesService: { upsert: jest.Mock };
  let mockAIService: { getOrCreateReview: jest.Mock };
  let mockAdSignalsService: { findByProduct: jest.Mock };
  let mockTrendSignalsService: { findLatestByProduct: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();

    mockSnapshotsService = {
      findByDate: jest.fn(),
      findByProductAndDate: jest.fn(),
      findByProductAndDateRange: jest.fn(),
    };

    mockProductsService = {
      findById: jest.fn(),
    };

    mockOpportunitiesService = {
      upsert: jest.fn(),
    };

    mockAIService = {
      getOrCreateReview: jest.fn(),
    };

    mockAdSignalsService = {
      findByProduct: jest.fn(),
    };
    mockAdSignalsService.findByProduct.mockResolvedValue([]);

    mockTrendSignalsService = {
      findLatestByProduct: jest.fn(),
    };
    mockTrendSignalsService.findLatestByProduct.mockResolvedValue(null);

    // By default mockAIService.getOrCreateReview returns a neutral review (5,5,5 -> 15/30 = 0.5)
    mockAIService.getOrCreateReview.mockResolvedValue({
      pain_point_score: 5,
      viral_score: 5,
      content_angle_score: 5,
      saturation_risk: 3,
      summary: 'Mock review',
      content_angles: [],
      warnings: [],
    });

    service = new ScoringService(
      mockSnapshotsService as unknown as SnapshotsService,
      mockProductsService as unknown as ProductsService,
      mockOpportunitiesService as unknown as OpportunitiesService,
      mockAIService as unknown as AIService,
      mockAdSignalsService as unknown as any,
      mockTrendSignalsService as unknown as any,
    );
  });

  it('runs scoring for snapshots and upserts opportunities', async () => {
    const productId = new Types.ObjectId();
    const mockSnapshot = {
      product_id: productId,
      source: DataSource.SHOPEE,
      date: '2026-07-07',
      price: 189000,
      rating: 4.7,
      review_count: 330,
      sold: 980,
      historical_sold: 2200,
    };

    mockSnapshotsService.findByDate.mockResolvedValue([mockSnapshot]);

    const mockProduct = {
      _id: productId,
      canonical_name: 'May massage dau goi mini',
      first_seen_at: new Date('2026-07-01T00:00:00.000Z'),
    };
    mockProductsService.findById.mockResolvedValue(mockProduct);

    // Mock 7 days ago snapshot (2026-06-30)
    const mockOldSnapshot = {
      sold: 500,
      review_count: 200,
    };
    mockSnapshotsService.findByProductAndDate.mockResolvedValue(mockOldSnapshot);

    mockOpportunitiesService.upsert.mockResolvedValue({ opportunity: {}, created: true });

    const result = await service.generateOpportunities(DataSource.SHOPEE, '2026-07-07');

    expect(mockSnapshotsService.findByDate).toHaveBeenCalledWith('2026-07-07', DataSource.SHOPEE);
    expect(mockProductsService.findById).toHaveBeenCalledWith(productId);
    expect(mockSnapshotsService.findByProductAndDate).toHaveBeenCalledWith(productId, '2026-06-30'); // 7 days before 2026-07-07
    expect(mockOpportunitiesService.upsert).toHaveBeenCalledTimes(1);

    expect(result.snapshots_evaluated).toBe(1);
    expect(result.opportunities_created).toBe(1);

    const upsertArg = mockOpportunitiesService.upsert.mock.calls[0][0];
    expect(upsertArg.product_id).toEqual(productId);
    expect(upsertArg.date).toBe('2026-07-07');
    expect(upsertArg.score).toBeGreaterThanOrEqual(7.0);
    expect(upsertArg.metrics.sold_growth_7d).toBeCloseTo(0.96, 2);
    expect(upsertArg.metrics.review_growth_7d).toBeCloseTo(0.65, 2);
  });

  it('falls back to oldest available snapshot within range if 7 days ago snapshot is missing', async () => {
    const productId = new Types.ObjectId();
    const mockSnapshot = {
      product_id: productId,
      source: DataSource.SHOPEE,
      date: '2026-07-07',
      price: 189000,
      rating: 4.7,
      review_count: 330,
      sold: 980,
      historical_sold: 2200,
    };

    mockSnapshotsService.findByDate.mockResolvedValue([mockSnapshot]);

    const mockProduct = {
      _id: productId,
      canonical_name: 'May massage dau goi mini',
      first_seen_at: new Date('2026-07-01T00:00:00.000Z'),
    };
    mockProductsService.findById.mockResolvedValue(mockProduct);

    // No snapshot exactly 7 days ago
    mockSnapshotsService.findByProductAndDate.mockResolvedValue(null);

    // Oldest snapshot in range is 2026-07-04 (3 days ago)
    const mockRangeSnapshots = [
      { date: '2026-07-04', sold: 600, review_count: 220 },
      { date: '2026-07-05', sold: 750, review_count: 270 },
      { date: '2026-07-07', sold: 980, review_count: 330 }, // today
    ];
    mockSnapshotsService.findByProductAndDateRange.mockResolvedValue(mockRangeSnapshots);

    mockOpportunitiesService.upsert.mockResolvedValue({ opportunity: {}, created: true });

    await service.generateOpportunities(DataSource.SHOPEE, '2026-07-07');

    expect(mockSnapshotsService.findByProductAndDateRange).toHaveBeenCalledWith(
      productId,
      '2026-06-30',
      '2026-07-07',
    );

    // Verify it picked the oldest snapshot (2026-07-04) as the baseline
    const upsertArg = mockOpportunitiesService.upsert.mock.calls[0][0];
    expect(upsertArg.metrics.sold_growth_7d).toBeCloseTo((980 - 600) / 600, 4);
  });

  it('incorporates high AI review score into the opportunity content_score and overall score', async () => {
    const productId = new Types.ObjectId();
    const mockSnapshot = {
      product_id: productId,
      source: DataSource.SHOPEE,
      date: '2026-07-07',
      price: 150000,
      rating: 4.8,
      review_count: 100,
      sold: 500,
      historical_sold: 1000,
    };

    mockSnapshotsService.findByDate.mockResolvedValue([mockSnapshot]);
    mockProductsService.findById.mockResolvedValue({
      _id: productId,
      canonical_name: 'Super Viral Toy',
      first_seen_at: new Date('2026-07-01T00:00:00.000Z'),
    });
    mockSnapshotsService.findByProductAndDate.mockResolvedValue({
      sold: 300,
      review_count: 80,
    });

    // High scores (9, 9, 9 -> 27/30 = 0.9)
    mockAIService.getOrCreateReview.mockResolvedValue({
      pain_point_score: 9,
      viral_score: 9,
      content_angle_score: 9,
      saturation_risk: 1,
      summary: 'High potential viral toy',
      content_angles: ['hook 1'],
      warnings: [],
    });

    mockOpportunitiesService.upsert.mockResolvedValue({ opportunity: {}, created: true });

    await service.generateOpportunities(DataSource.SHOPEE, '2026-07-07');

    expect(mockOpportunitiesService.upsert).toHaveBeenCalledTimes(1);
    const upsertArg = mockOpportunitiesService.upsert.mock.calls[0][0];
    expect(upsertArg.content_score).toBe(9); // 0.9 * 10 = 9
    expect(upsertArg.metrics.content_score).toBe(0.9);
  });
});
