import { RankSnapshotsService } from './rank-snapshots.service';
import { UpsertRankSnapshotDto } from './dto/upsert-rank-snapshot.dto';
import { Types } from 'mongoose';

describe('RankSnapshotsService', () => {
  let service: RankSnapshotsService;

  const mockFindOneAndUpdate = jest.fn();
  const mockFind = jest.fn();
  const mockCountDocuments = jest.fn();

  const mockModel = {
    findOneAndUpdate: mockFindOneAndUpdate,
    find: mockFind,
    countDocuments: mockCountDocuments,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RankSnapshotsService(mockModel as any);
  });

  const productId = new Types.ObjectId();
  const keywordId = new Types.ObjectId();
  const rawRecordId = new Types.ObjectId();

  const makeDto = (
    overrides: Partial<UpsertRankSnapshotDto> = {},
  ): UpsertRankSnapshotDto => ({
    product_id: productId.toString(),
    keyword_id: keywordId.toString(),
    platform: 'shopee',
    date: '2026-07-07',
    rank: 12,
    page: 1,
    position: 12,
    price: 189000,
    rating: 4.7,
    discount: 20,
    search_result_url: 'https://shopee.vn/product-link',
    raw_record_id: rawRecordId.toString(),
    ...overrides,
  });

  describe('upsert', () => {
    it('calls findOneAndUpdate with upsert=true and proper filters', async () => {
      const dto = makeDto();
      const fakeSnapshot = {
        ...dto,
        product_id: productId,
        keyword_id: keywordId,
        raw_record_id: rawRecordId,
        collected_at: new Date(),
      };
      mockFindOneAndUpdate.mockResolvedValue(fakeSnapshot);

      await service.upsert(dto);

      expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
        {
          product_id: productId,
          keyword_id: keywordId,
          date: '2026-07-07',
        },
        {
          $set: {
            ...dto,
            product_id: productId,
            keyword_id: keywordId,
            raw_record_id: rawRecordId,
          },
        },
        expect.objectContaining({ upsert: true, new: true }),
      );
    });
  });

  describe('findByKeywordAndDate', () => {
    it('queries by keyword_id and date sorted by rank', async () => {
      mockFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      await service.findByKeywordAndDate(keywordId, '2026-07-07');

      expect(mockFind).toHaveBeenCalledWith({
        keyword_id: keywordId,
        date: '2026-07-07',
      });
    });
  });

  describe('findByProductAndDateRange', () => {
    it('queries by product_id and date range sorted by date', async () => {
      mockFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      await service.findByProductAndDateRange(productId, '2026-07-01', '2026-07-07');

      expect(mockFind).toHaveBeenCalledWith({
        product_id: productId,
        date: { $gte: '2026-07-01', $lte: '2026-07-07' },
      });
    });
  });

  describe('findByProductAndKeywordAndDateRange', () => {
    it('queries by product_id, keyword_id, and date range sorted by date', async () => {
      mockFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      await service.findByProductAndKeywordAndDateRange(productId, keywordId, '2026-07-01', '2026-07-07');

      expect(mockFind).toHaveBeenCalledWith({
        product_id: productId,
        keyword_id: keywordId,
        date: { $gte: '2026-07-01', $lte: '2026-07-07' },
      });
    });
  });

  describe('find', () => {
    it('applies query filters and objectifies IDs', async () => {
      mockFind.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      await service.find({
        product_id: productId.toString(),
        keyword_id: keywordId.toString(),
        date: '2026-07-07',
        platform: 'shopee',
      });

      expect(mockFind).toHaveBeenCalledWith({
        product_id: productId,
        keyword_id: keywordId,
        date: '2026-07-07',
        platform: 'shopee',
      });
    });
  });
});
