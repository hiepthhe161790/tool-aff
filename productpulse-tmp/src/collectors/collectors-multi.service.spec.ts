import { Test, TestingModule } from '@nestjs/testing';
import { TiktokCollectorService } from './tiktok/tiktok-collector.service';
import { MetaAdsCollectorService } from './meta-ads/meta-ads-collector.service';
import { GoogleTrendsCollectorService } from './google-trends/google-trends-collector.service';
import { AffiliateCollectorService } from './affiliate/affiliate-collector.service';
import { RawRecordsService } from '../raw-records/raw-records.service';
import { DataSource } from '../common/enums/data-source.enum';

describe('Multi-source Collectors', () => {
  let mockRawRecordsService: {
    upsertByHash: jest.Mock;
  };

  beforeEach(() => {
    mockRawRecordsService = {
      upsertByHash: jest.fn().mockResolvedValue({
        record: { _id: 'mock_id_1' },
        created: true,
      }),
    };
  });

  describe('TiktokCollectorService', () => {
    it('collects TikTok ads and writes to raw_records', async () => {
      const service = new TiktokCollectorService(mockRawRecordsService as any);
      const records = await service.collect('may massage dau goi');

      expect(service.source).toBe(DataSource.TIKTOK);
      expect(records).toHaveLength(1);
      expect(records[0].source).toBe(DataSource.TIKTOK);
      expect(records[0].query).toBe('may massage dau goi');
      expect(records[0].payload.ads[0].ad_id).toContain('tiktok_ad_');
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);
    });
  });

  describe('MetaAdsCollectorService', () => {
    it('collects Meta ads and writes to raw_records', async () => {
      const service = new MetaAdsCollectorService(mockRawRecordsService as any);
      const records = await service.collect('may massage dau goi');

      expect(service.source).toBe(DataSource.META_ADS);
      expect(records).toHaveLength(1);
      expect(records[0].source).toBe(DataSource.META_ADS);
      expect(records[0].query).toBe('may massage dau goi');
      expect(records[0].payload.ads[0].ad_id).toContain('meta_ad_');
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);
    });
  });

  describe('GoogleTrendsCollectorService', () => {
    it('collects Google Trends search interest and writes to raw_records', async () => {
      const service = new GoogleTrendsCollectorService(mockRawRecordsService as any);
      const records = await service.collect('may massage dau goi');

      expect(service.source).toBe(DataSource.GOOGLE_TRENDS);
      expect(records).toHaveLength(1);
      expect(records[0].source).toBe(DataSource.GOOGLE_TRENDS);
      expect(records[0].query).toBe('may massage dau goi');
      expect(records[0].payload.points).toBeDefined();
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);
    });
  });

  describe('AffiliateCollectorService', () => {
    it('collects Affiliate commission rates and writes to raw_records', async () => {
      const service = new AffiliateCollectorService(mockRawRecordsService as any);
      const records = await service.collect('may massage dau goi');

      expect(service.source).toBe(DataSource.MANUAL);
      expect(records).toHaveLength(1);
      expect(records[0].source).toBe(DataSource.MANUAL);
      expect(records[0].query).toBe('may massage dau goi');
      expect(records[0].payload.commissions).toHaveLength(4);
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);
    });
  });
});
