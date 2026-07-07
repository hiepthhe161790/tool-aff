import { RawRecordsService } from './raw-records.service';
import { DataSource } from '../common/enums/data-source.enum';

describe('RawRecordsService', () => {
  describe('computePayloadHash (static)', () => {
    it('returns a 64-char SHA-256 hex string', () => {
      const payload = { itemid: '1001', shopid: '501', name: 'Test' };
      const hash = RawRecordsService.computePayloadHash(payload);
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[a-f0-9]+$/);
    });

    it('produces the same hash regardless of key insertion order', () => {
      const payloadA = { name: 'Test', sold: 500, price: 189000 };
      const payloadB = { price: 189000, name: 'Test', sold: 500 };
      expect(RawRecordsService.computePayloadHash(payloadA)).toBe(
        RawRecordsService.computePayloadHash(payloadB),
      );
    });

    it('produces different hashes for different payloads', () => {
      const p1 = { itemid: '1001', sold: 500 };
      const p2 = { itemid: '1001', sold: 600 };
      expect(RawRecordsService.computePayloadHash(p1)).not.toBe(
        RawRecordsService.computePayloadHash(p2),
      );
    });

    it('handles empty payload', () => {
      const hash = RawRecordsService.computePayloadHash({});
      expect(hash).toHaveLength(64);
    });
  });

  describe('upsertByHash (with mocked model)', () => {
    let service: RawRecordsService;
    const mockModel = {
      findOne: jest.fn(),
      create: jest.fn(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
      service = new RawRecordsService(mockModel as any);
    });

    const dto = {
      source: DataSource.SHOPEE,
      source_record_id: '501_1001',
      query: 'may massage dau goi',
      collected_at: new Date('2026-07-01T06:00:00Z'),
      payload: { itemid: '1001', shopid: '501', name: 'Test product' },
    };

    it('creates a new record when hash does not exist', async () => {
      mockModel.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
      const expectedRecord = { ...dto, payload_hash: 'abc' };
      mockModel.create.mockResolvedValue(expectedRecord);

      const { record, created } = await service.upsertByHash(dto);

      expect(created).toBe(true);
      expect(mockModel.create).toHaveBeenCalledTimes(1);
      expect(record).toBe(expectedRecord);
    });

    it('skips insert when record with same hash already exists', async () => {
      const existingRecord = { ...dto, payload_hash: 'existing_hash' };
      mockModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(existingRecord),
      });

      const { record, created } = await service.upsertByHash(dto);

      expect(created).toBe(false);
      expect(mockModel.create).not.toHaveBeenCalled();
      expect(record).toBe(existingRecord);
    });
  });
});
