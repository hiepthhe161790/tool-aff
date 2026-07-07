import { ShopeeCollectorService } from './shopee-collector.service';
import { ShopeeHttpAdapter } from './shopee-http.adapter';
import { ShopeeAffiliateAdapter } from './shopee-affiliate.adapter';
import { RawRecordsService } from '../../raw-records/raw-records.service';
import { DataSource } from '../../common/enums/data-source.enum';
import { ShopeeQueryConfig } from './shopee.types';

describe('ShopeeCollectorService', () => {
  let service: ShopeeCollectorService;
  let mockHttpAdapter: { searchByKeyword: jest.Mock };
  let mockAffiliateAdapter: { isConfigured: boolean; collect: jest.Mock };
  let mockRawRecordsService: {
    upsertByHash: jest.Mock;
  };
  let mockConfigService: { get: jest.Mock };

  const query: ShopeeQueryConfig = {
    keyword: 'may massage dau goi',
    category: 'health',
    limit_per_keyword: 60,
    enabled: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockHttpAdapter = {
      searchByKeyword: jest.fn(),
    };

    mockAffiliateAdapter = {
      isConfigured: false,
      collect: jest.fn().mockResolvedValue([
        {
          source: DataSource.SHOPEE,
          sourceRecordId: 'affiliate_mock_record_id',
          query: 'may massage dau goi',
          category: 'health',
          collectedAt: new Date(),
          payload: { items: [] },
          payloadHash: 'mock_hash',
        },
      ]),
    };

    mockRawRecordsService = {
      upsertByHash: jest.fn(),
    };

    mockConfigService = { get: jest.fn() };
  });

  describe('when Affiliate API is NOT configured', () => {
    beforeEach(() => {
      mockAffiliateAdapter.isConfigured = false;
      mockHttpAdapter.searchByKeyword.mockResolvedValue([
        {
          itemid: '111',
          shopid: '222',
          name: 'may massage dau goi',
          price: 189000,
          rating_star: 4.7,
          cmt_count: 200,
          sold: 500,
          historical_sold: 500,
          liked_count: 50,
          shop_name: 'Store A',
          shop_location: 'Hanoi',
          image: 'img_url',
          url: 'product_url',
        },
      ]);
      mockRawRecordsService.upsertByHash.mockResolvedValue({
        record: { _id: 'mocked_db_record_id' },
        created: true,
      });

      service = new ShopeeCollectorService(
        mockHttpAdapter as unknown as ShopeeHttpAdapter,
        mockAffiliateAdapter as unknown as ShopeeAffiliateAdapter,
        mockRawRecordsService as unknown as RawRecordsService,
        mockConfigService as any,
      );
    });

    it('should fall back to ShopeeHttpAdapter and return collected records', async () => {
      const records = await service.collect(query);
      expect(mockAffiliateAdapter.collect).not.toHaveBeenCalled();
      expect(mockHttpAdapter.searchByKeyword).toHaveBeenCalledWith(
        'may massage dau goi',
        60,
      );
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalled();
      expect(records).toHaveLength(1);
      expect(records[0].sourceRecordId).toBe('mocked_db_record_id');
      expect(records[0].payload.items).toHaveLength(1);
      expect(records[0].payload.items[0].itemid).toBe('111');
    });
  });

  describe('when Affiliate API IS configured', () => {
    beforeEach(() => {
      mockAffiliateAdapter.isConfigured = true;
      service = new ShopeeCollectorService(
        mockHttpAdapter as unknown as ShopeeHttpAdapter,
        mockAffiliateAdapter as unknown as ShopeeAffiliateAdapter,
        mockRawRecordsService as unknown as RawRecordsService,
        mockConfigService as any,
      );
    });

    it('should delegate to ShopeeAffiliateAdapter', async () => {
      const records = await service.collect(query);
      expect(records).toHaveLength(1);
      expect(records[0].sourceRecordId).toBe('affiliate_mock_record_id');
      expect(mockAffiliateAdapter.collect).toHaveBeenCalledWith(
        'may massage dau goi',
        'health',
      );
      expect(mockHttpAdapter.searchByKeyword).not.toHaveBeenCalled();
    });
  });
});
