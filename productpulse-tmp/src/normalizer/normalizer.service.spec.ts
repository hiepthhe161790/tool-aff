import { NormalizerService } from './normalizer.service';
import { RawRecordsService } from '../raw-records/raw-records.service';
import { ProductsService } from '../products/products.service';
import { SnapshotsService } from '../snapshots/snapshots.service';
import { DataSource } from '../common/enums/data-source.enum';
import { mapShopeeItemToProduct, mapShopeeItemToSnapshot } from './mappers/shopee.mapper';
import { Types } from 'mongoose';
import * as path from 'path';
import * as fs from 'fs';

// Load raw fixture to verify mapping and normalization
const fixtureDay1 = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, '../../test/fixtures/shopee/raw-search-day-1.json'),
    'utf-8',
  ),
);

describe('NormalizerService & Mappers', () => {
  let service: NormalizerService;
  let mockRawRecordsService: { findBySourceAndDate: jest.Mock };
  let mockProductsService: { upsert: jest.Mock; find: jest.Mock; findByPlatformProductId: jest.Mock };
  let mockSnapshotsService: { upsert: jest.Mock };
  let mockAdSignalsService: { upsert: jest.Mock };
  let mockTrendSignalsService: { upsert: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();

    mockRawRecordsService = {
      findBySourceAndDate: jest.fn(),
    };

    mockProductsService = {
      upsert: jest.fn(),
      find: jest.fn(),
      findByPlatformProductId: jest.fn(),
    };

    mockSnapshotsService = {
      upsert: jest.fn(),
    };

    mockAdSignalsService = {
      upsert: jest.fn(),
    };

    mockTrendSignalsService = {
      upsert: jest.fn(),
    };

    service = new NormalizerService(
      mockRawRecordsService as unknown as RawRecordsService,
      mockProductsService as unknown as ProductsService,
      mockSnapshotsService as unknown as SnapshotsService,
      mockAdSignalsService as unknown as any,
      mockTrendSignalsService as unknown as any,
    );
  });

  describe('Shopee Mapper', () => {
    it('mapShopeeItemToProduct maps raw shopee structure correctly', () => {
      const rawItem = fixtureDay1.items[0]; // May massage dau goi mini
      const collectedAt = new Date('2026-07-01T06:00:00.000Z');
      const product = mapShopeeItemToProduct(rawItem, 'health', collectedAt);

      expect(product.canonical_name).toBe('May massage dau goi mini');
      expect(product.normalized_name).toBe('may massage dau goi mini');
      expect(product.source).toBe(DataSource.SHOPEE);
      expect(product.platform_product_id).toBe('501_1001'); // shopid_itemid
      expect(product.platform_shop_id).toBe('501');
      expect(product.shop_name).toBe('Khoe Moi Ngay');
      expect(product.shop_location).toBe('Ha Noi');
      expect(product.category).toBe('health');
      expect(product.price).toBe(189000);
      expect(product.rating).toBe(4.7);
      expect(product.review_count).toBe(200);
      expect(product.sold).toBe(500);
      expect(product.historical_sold).toBe(1800);
      expect(product.last_seen_at).toEqual(collectedAt);
    });

    it('mapShopeeItemToSnapshot maps raw shopee structure correctly', () => {
      const rawItem = fixtureDay1.items[0]; // May massage dau goi mini
      const productId = new Types.ObjectId();
      const snapshot = mapShopeeItemToSnapshot(rawItem, productId, '2026-07-01');

      expect(snapshot.product_id).toEqual(productId);
      expect(snapshot.source).toBe(DataSource.SHOPEE);
      expect(snapshot.date).toBe('2026-07-01');
      expect(snapshot.price).toBe(189000);
      expect(snapshot.rating).toBe(4.7);
      expect(snapshot.review_count).toBe(200);
      expect(snapshot.sold).toBe(500);
      expect(snapshot.historical_sold).toBe(1800);
      expect(snapshot.liked_count).toBe(850);
    });
  });

  describe('NormalizerService.normalize', () => {
    it('normalizes all raw records and upserts products/snapshots', async () => {
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.SHOPEE,
        query: 'may massage dau goi',
        category: 'health',
        collected_at: new Date('2026-07-01T06:00:00.000Z'),
        payload: fixtureDay1,
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);

      const mockProductDoc = {
        _id: new Types.ObjectId(),
        canonical_name: 'May massage dau goi mini',
      };
      mockProductsService.upsert.mockResolvedValue({ product: mockProductDoc, created: true });
      mockSnapshotsService.upsert.mockResolvedValue({ snapshot: {}, created: true });

      const result = await service.normalize(DataSource.SHOPEE, '2026-07-01');

      expect(mockRawRecordsService.findBySourceAndDate).toHaveBeenCalledWith(
        DataSource.SHOPEE,
        new Date('2026-07-01T00:00:00.000Z'),
        new Date('2026-07-01T23:59:59.999Z'),
      );

      // We have 3 items in the day-1 fixture
      expect(mockProductsService.upsert).toHaveBeenCalledTimes(3);
      expect(mockSnapshotsService.upsert).toHaveBeenCalledTimes(3);

      expect(result.processed_raw_records).toBe(1);
      expect(result.products_processed).toBe(3);
      expect(result.snapshots_processed).toBe(3);

      // Verify the first product upsert payload
      const firstProductCall = mockProductsService.upsert.mock.calls[0][0];
      expect(firstProductCall.canonical_name).toBe('May massage dau goi mini');
      expect(firstProductCall.platform_product_id).toBe('501_1001');

      // Verify snapshot references the created product's _id
      const firstSnapshotCall = mockSnapshotsService.upsert.mock.calls[0][0];
      expect(firstSnapshotCall.product_id).toEqual(mockProductDoc._id);
      expect(firstSnapshotCall.date).toBe('2026-07-01');
      expect(firstSnapshotCall.raw_record_id).toEqual(mockRawRecord._id);
    });

    it('idempotency: running normalize twice with same inputs still performs upsert calls', async () => {
      // The idempotency is guaranteed by unique index in database (upsert: true).
      // The normalizer service should always call upsert on the underlying services
      // to let MongoDB handle the unique constraint.
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.SHOPEE,
        query: 'may massage dau goi',
        category: 'health',
        collected_at: new Date('2026-07-01T06:00:00.000Z'),
        payload: fixtureDay1,
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);

      const mockProductDoc = { _id: new Types.ObjectId() };
      mockProductsService.upsert.mockResolvedValue({ product: mockProductDoc, created: false });
      mockSnapshotsService.upsert.mockResolvedValue({ snapshot: {}, created: false });

      // Run 1
      await service.normalize(DataSource.SHOPEE, '2026-07-01');
      // Run 2
      await service.normalize(DataSource.SHOPEE, '2026-07-01');

      expect(mockProductsService.upsert).toHaveBeenCalledTimes(6);
      expect(mockSnapshotsService.upsert).toHaveBeenCalledTimes(6);
    });

    it('isolates item failures — one invalid item does not crash entire process', async () => {
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.SHOPEE,
        query: 'may massage dau goi',
        category: 'health',
        collected_at: new Date('2026-07-01T06:00:00.000Z'),
        payload: fixtureDay1,
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);

      // Make product upsert fail for the first item, succeed for others
      mockProductsService.upsert
        .mockRejectedValueOnce(new Error('DB Unique index error'))
        .mockResolvedValue({ product: { _id: new Types.ObjectId() }, created: true });

      mockSnapshotsService.upsert.mockResolvedValue({ snapshot: {}, created: true });

      const result = await service.normalize(DataSource.SHOPEE, '2026-07-01');

      // 1 failed, 2 succeeded
      expect(result.products_processed).toBe(2);
      expect(result.snapshots_processed).toBe(2);
    });

    it('normalizes TikTok raw records and upserts ad signals', async () => {
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.TIKTOK,
        query: 'may massage dau goi',
        collected_at: new Date(),
        payload: {
          source: 'tiktok',
          query: 'may massage dau goi',
          ads: [
            {
              ad_id: 'tiktok_ad_1',
              advertiser_name: 'Tiktok Shop Seller 1',
              creative_text: 'May massage dau goi sieu thich luon moi nguoi',
              first_seen_at: '2026-06-25T00:00:00.000Z',
              last_seen_at: '2026-07-04T00:00:00.000Z',
              active_days: 10,
              is_active: true,
            },
          ],
        },
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);
      const mockProduct = { _id: new Types.ObjectId(), canonical_name: 'May massage dau goi mini' };
      mockProductsService.find.mockResolvedValue([mockProduct]);

      const result = await service.normalize(DataSource.TIKTOK, '2026-07-04');

      expect(mockProductsService.find).toHaveBeenCalledWith({ q: 'may massage dau goi' });
      expect(mockAdSignalsService.upsert).toHaveBeenCalledWith({
        product_id: mockProduct._id,
        source: 'tiktok',
        advertiser_name: 'Tiktok Shop Seller 1',
        ad_id: 'tiktok_ad_1',
        creative_text: 'May massage dau goi sieu thich luon moi nguoi',
        first_seen_at: new Date('2026-06-25T00:00:00.000Z'),
        last_seen_at: new Date('2026-07-04T00:00:00.000Z'),
        active_days: 10,
        is_active: true,
        detected_product_name: 'May massage dau goi mini',
      });
      expect(result.products_processed).toBe(1);
    });

    it('normalizes Meta Ads raw records and upserts ad signals', async () => {
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.META_ADS,
        query: 'may massage dau goi',
        collected_at: new Date(),
        payload: {
          source: 'meta_ads',
          query: 'may massage dau goi',
          ads: [
            {
              ad_id: 'meta_ad_1',
              advertiser_name: 'Gia Dung Thong Minh',
              creative_text: 'Giam dau goi va vai gay sau 7 ngay su dung',
              first_seen_at: '2026-06-10T00:00:00.000Z',
              last_seen_at: '2026-07-04T00:00:00.000Z',
              active_days: 24,
              is_active: true,
              landing_url: 'https://example.com/may-massage',
            },
          ],
        },
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);
      const mockProduct = { _id: new Types.ObjectId(), canonical_name: 'May massage dau goi mini' };
      mockProductsService.find.mockResolvedValue([mockProduct]);

      const result = await service.normalize(DataSource.META_ADS, '2026-07-04');

      expect(mockProductsService.find).toHaveBeenCalledWith({ q: 'may massage dau goi' });
      expect(mockAdSignalsService.upsert).toHaveBeenCalledWith({
        product_id: mockProduct._id,
        source: 'meta_ads',
        advertiser_name: 'Gia Dung Thong Minh',
        ad_id: 'meta_ad_1',
        ad_url: '',
        creative_text: 'Giam dau goi va vai gay sau 7 ngay su dung',
        first_seen_at: new Date('2026-06-10T00:00:00.000Z'),
        last_seen_at: new Date('2026-07-04T00:00:00.000Z'),
        active_days: 24,
        is_active: true,
        landing_url: 'https://example.com/may-massage',
        detected_product_name: 'May massage dau goi mini',
      });
      expect(result.products_processed).toBe(1);
    });

    it('normalizes Google Trends raw records and upserts trend signals', async () => {
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.GOOGLE_TRENDS,
        query: 'may massage dau goi',
        collected_at: new Date(),
        payload: {
          source: 'google_trends',
          query: 'may massage dau goi',
          points: [{ date: '2026-07-04', score: 85 }],
        },
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);
      const mockProduct = { _id: new Types.ObjectId(), canonical_name: 'May massage dau goi mini' };
      mockProductsService.find.mockResolvedValue([mockProduct]);

      const result = await service.normalize(DataSource.GOOGLE_TRENDS, '2026-07-04');

      expect(mockProductsService.find).toHaveBeenCalledWith({ q: 'may massage dau goi' });
      expect(mockTrendSignalsService.upsert).toHaveBeenCalledWith({
        product_id: mockProduct._id,
        source: 'google_trends',
        date: '2026-07-04',
        search_volume_score: 85,
        keyword: 'may massage dau goi',
      });
      expect(result.products_processed).toBe(1);
    });

    it('normalizes Affiliate commission raw records and updates snapshot commission rate', async () => {
      const mockRawRecord = {
        _id: new Types.ObjectId(),
        source: DataSource.MANUAL,
        query: 'may massage dau goi',
        collected_at: new Date(),
        payload: {
          source: 'manual',
          query: 'may massage dau goi',
          commissions: [
            { platform_product_id: '1001', commission_rate: 0.15 },
          ],
        },
      };

      mockRawRecordsService.findBySourceAndDate.mockResolvedValue([mockRawRecord]);
      const mockProduct = {
        _id: new Types.ObjectId(),
        source: DataSource.SHOPEE,
        price: 150000,
        rating: 4.5,
        review_count: 50,
        sold: 200,
        historical_sold: 500,
      };
      mockProductsService.findByPlatformProductId.mockResolvedValue(mockProduct);

      const result = await service.normalize(DataSource.MANUAL, '2026-07-04');

      expect(mockProductsService.findByPlatformProductId).toHaveBeenCalledWith(
        DataSource.SHOPEE,
        '1001',
      );
      expect(mockSnapshotsService.upsert).toHaveBeenCalledWith({
        product_id: mockProduct._id,
        source: DataSource.SHOPEE,
        date: '2026-07-04',
        price: 150000,
        rating: 4.5,
        review_count: 50,
        sold: 200,
        historical_sold: 500,
        commission_rate: 0.15,
      });
      expect(result.snapshots_processed).toBe(1);
    });
  });
});
