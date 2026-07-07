import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { TrendSignalsService } from './trend-signals.service';
import { TrendSignal } from './schemas/trend-signal.schema';
import { Types } from 'mongoose';

describe('TrendSignalsService', () => {
  let service: TrendSignalsService;
  let mockTrendSignalModel: any;

  beforeEach(async () => {
    mockTrendSignalModel = {
      findOneAndUpdate: jest.fn().mockReturnThis(),
      exec: jest.fn(),
      findOne: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrendSignalsService,
        {
          provide: getModelToken(TrendSignal.name),
          useValue: mockTrendSignalModel,
        },
      ],
    }).compile();

    service = module.get<TrendSignalsService>(TrendSignalsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('upserts trend signals correctly', async () => {
    const productId = new Types.ObjectId();
    const trendData = {
      product_id: productId,
      source: 'google_trends',
      date: '2026-07-04',
      search_volume_score: 85,
      keyword: 'may massage dau goi',
    };
    const mockResult = { ...trendData };
    mockTrendSignalModel.exec.mockResolvedValue(mockResult);

    const result = await service.upsert(trendData);

    expect(mockTrendSignalModel.findOneAndUpdate).toHaveBeenCalledWith(
      { product_id: productId, source: 'google_trends', date: '2026-07-04' },
      expect.objectContaining({ search_volume_score: 85 }),
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    expect(result).toEqual(mockResult);
  });

  it('returns null when no trend signal exists for a product', async () => {
    const productId = new Types.ObjectId();
    mockTrendSignalModel.exec.mockResolvedValue(null);

    const result = await service.findLatestByProduct(productId);

    expect(mockTrendSignalModel.findOne).toHaveBeenCalledWith({ product_id: productId });
    expect(result).toBeNull();
  });

  it('returns the latest trend signal sorted by date desc', async () => {
    const productId = new Types.ObjectId();
    const mockSignal = { product_id: productId, source: 'google_trends', date: '2026-07-04', search_volume_score: 85 };
    mockTrendSignalModel.exec.mockResolvedValue(mockSignal);

    const result = await service.findLatestByProduct(productId);

    expect(mockTrendSignalModel.sort).toHaveBeenCalledWith({ date: -1 });
    expect(result).toEqual(mockSignal);
  });
});
