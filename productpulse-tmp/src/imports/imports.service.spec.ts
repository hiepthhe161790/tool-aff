import { Test, TestingModule } from '@nestjs/testing';
import { ImportsService } from './imports.service';
import { RawRecordsService } from '../raw-records/raw-records.service';
import { DataSource } from '../common/enums/data-source.enum';
import { Types } from 'mongoose';
import * as path from 'path';
import * as fs from 'fs';

import { KeywordsService } from '../keywords/keywords.service';
import { ProductsService } from '../products/products.service';
import { RankSnapshotsService } from '../rank-snapshots/rank-snapshots.service';

describe('ImportsService', () => {
  let service: ImportsService;
  let mockRawRecordsService: {
    upsertByHash: jest.Mock;
  };
  let mockKeywordsService: {
    findOrCreate: jest.Mock;
  };
  let mockProductsService: {
    upsert: jest.Mock;
  };
  let mockRankSnapshotsService: {
    upsert: jest.Mock;
  };

  beforeEach(async () => {
    mockRawRecordsService = {
      upsertByHash: jest.fn().mockResolvedValue({
        record: { _id: new Types.ObjectId() },
        created: true,
      }),
    };

    mockKeywordsService = {
      findOrCreate: jest.fn().mockResolvedValue({
        _id: new Types.ObjectId(),
        category: 'imported',
      }),
    };

    mockProductsService = {
      upsert: jest.fn().mockResolvedValue({
        product: { _id: new Types.ObjectId() },
        created: true,
      }),
    };

    mockRankSnapshotsService = {
      upsert: jest.fn().mockResolvedValue({
        record: { _id: new Types.ObjectId() },
        created: true,
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImportsService,
        {
          provide: RawRecordsService,
          useValue: mockRawRecordsService,
        },
        {
          provide: KeywordsService,
          useValue: mockKeywordsService,
        },
        {
          provide: ProductsService,
          useValue: mockProductsService,
        },
        {
          provide: RankSnapshotsService,
          useValue: mockRankSnapshotsService,
        },
      ],
    }).compile();

    service = module.get<ImportsService>(ImportsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('importFromFixture', () => {
    it('successfully loads a built-in fixture and saves it as raw_records', async () => {
      // Mock path.resolve to use actual fixture in project
      const result = await service.importFromFixture({
        date: '2026-07-05',
        fixture: 'raw-search-day-1',
      });

      expect(result.source).toBe(DataSource.SHOPEE);
      expect(result.date).toBe('2026-07-05');
      expect(result.items_imported).toBeGreaterThan(0);
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);

      const callArg = mockRawRecordsService.upsertByHash.mock.calls[0][0];
      expect(callArg.source).toBe(DataSource.SHOPEE);
      expect(callArg.query).toBe('fixture-import');
      expect(callArg.collected_at).toEqual(new Date('2026-07-05T06:00:00.000Z'));
      expect(callArg.payload.items).toBeDefined();
      expect(callArg.payload.fixture).toBe('raw-search-day-1');
    });

    it('throws error when fixture file does not exist', async () => {
      await expect(
        service.importFromFixture({ fixture: 'non-existent-fixture-123' }),
      ).rejects.toThrow(/Fixture file not found/);
    });
  });

  describe('importFromJson', () => {
    it('successfully imports custom JSON array and maps items to Shopee raw schema', async () => {
      const result = await service.importFromJson({
        date: '2026-07-05',
        category: 'toys',
        query: 'rubik 3x3',
        items: [
          {
            name: 'Rubik 3x3 MoYu RS3M',
            price: 120000,
            rating: 4.8,
            review_count: 150,
            sold: 300,
            historical_sold: 500,
            shop_name: 'Rubik Store',
            platform_product_id: 'rubik_rs3m',
          },
        ],
      });

      expect(result.items_imported).toBe(1);
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);

      const callArg = mockRawRecordsService.upsertByHash.mock.calls[0][0];
      expect(callArg.query).toBe('rubik 3x3');
      expect(callArg.category).toBe('toys');
      
      const importedItem = callArg.payload.items[0];
      expect(importedItem.name).toBe('Rubik 3x3 MoYu RS3M');
      expect(importedItem.itemid).toBe('rubik_rs3m');
      expect(importedItem.price).toBe(120000);
      expect(importedItem.item_rating.rating_star).toBe(4.8);
      expect(importedItem.sold).toBe(300);
    });
  });

  describe('importFromCsv', () => {
    it('successfully parses and imports comma-separated CSV', async () => {
      const csvContent = `name,price,rating,review_count,sold,historical_sold,shop_name,product_id\nMay massage dau goi,189000,4.7,200,500,1800,Khoe Moi Ngay,1001`;

      const result = await service.importFromCsv({
        date: '2026-07-05',
        query: 'may massage',
        csv: csvContent,
      });

      expect(result.items_imported).toBe(1);
      expect(mockRawRecordsService.upsertByHash).toHaveBeenCalledTimes(1);

      const callArg = mockRawRecordsService.upsertByHash.mock.calls[0][0];
      const importedItem = callArg.payload.items[0];
      expect(importedItem.name).toBe('May massage dau goi');
      expect(importedItem.price).toBe(189000);
      expect(importedItem.item_rating.rating_star).toBe(4.7);
      expect(importedItem.sold).toBe(500);
      expect(importedItem.historical_sold).toBe(1800);
      expect(importedItem.shop_name).toBe('Khoe Moi Ngay');
      expect(importedItem.itemid).toBe('1001');
    });

    it('successfully parses and imports tab-separated CSV from Google Sheets', async () => {
      const tsvContent = `name\tprice\trating\tsold\tproduct_id\nMay massage dau goi\t189000\t4.7\t500\t1001`;

      const result = await service.importFromCsv({
        date: '2026-07-05',
        csv: tsvContent,
      });

      expect(result.items_imported).toBe(1);
      const callArg = mockRawRecordsService.upsertByHash.mock.calls[0][0];
      const importedItem = callArg.payload.items[0];
      expect(importedItem.name).toBe('May massage dau goi');
      expect(importedItem.price).toBe(189000);
      expect(importedItem.item_rating.rating_star).toBe(4.7);
      expect(importedItem.sold).toBe(500);
      expect(importedItem.itemid).toBe('1001');
    });
  });
});
