import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { AdSignalsService } from './ad-signals.service';
import { AdSignal } from './schemas/ad-signal.schema';
import { Types } from 'mongoose';

describe('AdSignalsService', () => {
  let service: AdSignalsService;
  let mockAdSignalModel: any;

  beforeEach(async () => {
    mockAdSignalModel = {
      findOneAndUpdate: jest.fn().mockReturnThis(),
      exec: jest.fn(),
      find: jest.fn().mockReturnThis(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdSignalsService,
        {
          provide: getModelToken(AdSignal.name),
          useValue: mockAdSignalModel,
        },
      ],
    }).compile();

    service = module.get<AdSignalsService>(AdSignalsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('upserts ad signals correctly', async () => {
    const mockRecord = { ad_id: 'ad1', source: 'meta_ads', product_id: new Types.ObjectId() };
    mockAdSignalModel.exec.mockResolvedValue(mockRecord);

    const result = await service.upsert(mockRecord);

    expect(mockAdSignalModel.findOneAndUpdate).toHaveBeenCalledWith(
      { source: 'meta_ads', ad_id: 'ad1', product_id: mockRecord.product_id },
      expect.any(Object),
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    expect(result).toEqual(mockRecord);
  });

  it('finds ad signals by product', async () => {
    const productId = new Types.ObjectId();
    const mockSignals = [{ ad_id: 'ad1' }];
    mockAdSignalModel.exec.mockResolvedValue(mockSignals);

    const result = await service.findByProduct(productId);

    expect(mockAdSignalModel.find).toHaveBeenCalledWith({ product_id: productId });
    expect(result).toEqual(mockSignals);
  });
});
