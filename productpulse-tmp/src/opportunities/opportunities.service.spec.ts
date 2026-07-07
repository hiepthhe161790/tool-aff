import { OpportunitiesService, UpsertOpportunityDto } from './opportunities.service';
import { DataSource } from '../common/enums/data-source.enum';
import { ProductLabel } from '../common/enums/product-label.enum';
import { OpportunityStatus } from '../common/enums/opportunity-status.enum';
import { Types } from 'mongoose';

describe('OpportunitiesService', () => {
  let service: OpportunitiesService;

  const mockFindOneAndUpdate = jest.fn();
  const mockFindOne = jest.fn();
  const mockFind = jest.fn();
  const mockUpdateOne = jest.fn();
  const mockCountDocuments = jest.fn();

  const mockModel = {
    findOneAndUpdate: mockFindOneAndUpdate,
    findOne: mockFindOne,
    find: mockFind,
    updateOne: mockUpdateOne,
    countDocuments: mockCountDocuments,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OpportunitiesService(mockModel as any);
  });

  const productId = new Types.ObjectId();

  const makeDto = (scoreOverride = 8.4): UpsertOpportunityDto => ({
    product_id: productId,
    date: '2026-07-07',
    score: scoreOverride,
    metrics: {
      sold_growth_7d: 0.96,
      review_growth_7d: 0.65,
      velocity_score: 0.82,
      quality_score: 0.75,
      price_fit_score: 1.0,
      saturation_penalty: 0.12,
      content_score: 0.85,
      freshness_score: 0.9,
      rating: 4.7,
      review_count: 330,
      sold: 980,
    },
    labels: [ProductLabel.EARLY_TREND, ProductLabel.CONTENT_FRIENDLY],
    reasons: [
      'Review tang 65% trong 7 ngay',
      'Sold tang 96% trong 7 ngay',
      'Tong sold chua qua cao nen co the chua bao hoa',
    ],
  });

  it('upserts with correct filter (product_id + date)', async () => {
    const now = new Date();
    const fakeOpp = { ...makeDto(), status: OpportunityStatus.NEW, createdAt: now, updatedAt: now };
    mockFindOneAndUpdate.mockResolvedValue(fakeOpp);

    await service.upsert(makeDto());

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { product_id: productId, date: '2026-07-07' },
      { $set: expect.any(Object) },
      expect.objectContaining({ upsert: true, new: true }),
    );
  });

  it('re-running upsert with same product_id+date uses same filter (idempotent)', async () => {
    const now = new Date();
    const fakeOpp = { ...makeDto(), createdAt: now, updatedAt: now };
    mockFindOneAndUpdate.mockResolvedValue(fakeOpp);

    await service.upsert(makeDto(8.4));
    await service.upsert(makeDto(8.5)); // re-run with updated score

    const filter1 = mockFindOneAndUpdate.mock.calls[0][0];
    const filter2 = mockFindOneAndUpdate.mock.calls[1][0];
    expect(filter1).toEqual(filter2);
    expect(mockFindOneAndUpdate).toHaveBeenCalledTimes(2);
  });

  it('findTop passes min_score filter and sorts by score descending', async () => {
    const populate = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([]) });
    const limit = jest.fn().mockReturnValue({ populate });
    const sort = jest.fn().mockReturnValue({ limit });
    mockFind.mockReturnValue({ sort });

    await service.findTop({ date: '2026-07-07', min_score: 6.5, limit: 10 });

    expect(mockFind).toHaveBeenCalledWith({
      date: '2026-07-07',
      score: { $gte: 6.5 },
    });
    expect(sort).toHaveBeenCalledWith({ score: -1 });
    expect(limit).toHaveBeenCalledWith(10);
  });

  it('findTop caps limit at 100', async () => {
    const populate = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([]) });
    const limit = jest.fn().mockReturnValue({ populate });
    const sort = jest.fn().mockReturnValue({ limit });
    mockFind.mockReturnValue({ sort });

    await service.findTop({ date: '2026-07-07', limit: 9999 });

    expect(limit).toHaveBeenCalledWith(100);
  });

  it('markAlerted updates status to ALERTED', async () => {
    mockUpdateOne.mockResolvedValue({ modifiedCount: 1 });
    const id = new Types.ObjectId();

    await service.markAlerted(id);

    expect(mockUpdateOne).toHaveBeenCalledWith(
      { _id: id },
      { $set: { status: OpportunityStatus.ALERTED } },
    );
  });
});
