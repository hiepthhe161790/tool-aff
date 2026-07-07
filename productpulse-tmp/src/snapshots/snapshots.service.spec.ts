import { SnapshotsService, UpsertSnapshotDto } from './snapshots.service';
import { DataSource } from '../common/enums/data-source.enum';
import { Types } from 'mongoose';

describe('SnapshotsService', () => {
  let service: SnapshotsService;

  const mockFindOneAndUpdate = jest.fn();
  const mockFindOne = jest.fn();
  const mockFind = jest.fn();
  const mockCountDocuments = jest.fn();

  const mockModel = {
    findOneAndUpdate: mockFindOneAndUpdate,
    findOne: mockFindOne,
    find: mockFind,
    countDocuments: mockCountDocuments,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SnapshotsService(mockModel as any);
  });

  const productId = new Types.ObjectId();

  const makeDto = (overrides: Partial<UpsertSnapshotDto> = {}): UpsertSnapshotDto => ({
    product_id: productId,
    source: DataSource.SHOPEE,
    date: '2026-07-07',
    price: 189000,
    rating: 4.7,
    review_count: 330,
    sold: 980,
    historical_sold: 2800,
    liked_count: 1300,
    ...overrides,
  });

  it('calls findOneAndUpdate with upsert=true and correct filter', async () => {
    const now = new Date();
    const fakeSnapshot = { ...makeDto(), createdAt: now, updatedAt: now };
    mockFindOneAndUpdate.mockResolvedValue(fakeSnapshot);

    await service.upsert(makeDto());

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { product_id: productId, date: '2026-07-07' },
      { $set: expect.any(Object) },
      expect.objectContaining({ upsert: true, new: true }),
    );
  });

  it('calling upsert twice with same product_id+date does not throw', async () => {
    const now = new Date();
    const fakeSnapshot = { ...makeDto(), createdAt: now, updatedAt: now };
    mockFindOneAndUpdate.mockResolvedValue(fakeSnapshot);

    await service.upsert(makeDto());
    await service.upsert(makeDto({ review_count: 350 })); // simulate re-run

    expect(mockFindOneAndUpdate).toHaveBeenCalledTimes(2);
    // Both calls use the same filter — MongoDB unique index handles dedup
    const call1Filter = mockFindOneAndUpdate.mock.calls[0][0];
    const call2Filter = mockFindOneAndUpdate.mock.calls[1][0];
    expect(call1Filter).toEqual(call2Filter);
  });

  it('findByProductAndDate queries with product_id and date', async () => {
    mockFindOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await service.findByProductAndDate(productId, '2026-07-01');

    expect(mockFindOne).toHaveBeenCalledWith({
      product_id: productId,
      date: '2026-07-01',
    });
  });

  it('findByProductAndDateRange uses $gte/$lte for date range', async () => {
    mockFind.mockReturnValue({
      sort: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue([]) }),
    });

    await service.findByProductAndDateRange(productId, '2026-07-01', '2026-07-07');

    expect(mockFind).toHaveBeenCalledWith({
      product_id: productId,
      date: { $gte: '2026-07-01', $lte: '2026-07-07' },
    });
  });

  it('findByDate filters by date only when no source given', async () => {
    mockFind.mockReturnValue({ exec: jest.fn().mockResolvedValue([]) });

    await service.findByDate('2026-07-07');

    expect(mockFind).toHaveBeenCalledWith({ date: '2026-07-07' });
  });
});
