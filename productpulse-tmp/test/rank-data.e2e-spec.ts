import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { KeywordsService } from './../src/keywords/keywords.service';
import { RankSnapshotsService } from './../src/rank-snapshots/rank-snapshots.service';
import { ProductsService } from './../src/products/products.service';
import { DataSource } from './../src/common/enums/data-source.enum';
import { Types } from 'mongoose';

describe('Keywords & RankSnapshots E2E Tests', () => {
  let app: INestApplication<App>;
  let keywordsService: KeywordsService;
  let rankSnapshotsService: RankSnapshotsService;
  let productsService: ProductsService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    keywordsService = app.get(KeywordsService);
    rankSnapshotsService = app.get(RankSnapshotsService);
    productsService = app.get(ProductsService);

    // Build indexes immediately to prevent race conditions during tests
    await (keywordsService as any).keywordModel.ensureIndexes();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Keywords CRUD (REST)', () => {
    let createdKeywordId: string;
    const testKeyword = `test_keyword_${Date.now()}`;

    it('POST /keywords - creates a keyword', async () => {
      const res = await request(app.getHttpServer())
        .post('/keywords')
        .send({
          keyword: testKeyword,
          category: 'e2e_health',
          platform: 'shopee',
          enabled: true,
          priority: 5,
          crawl_limit: 80,
        })
        .expect(201);

      expect(res.body.ok).toBe(true);
      expect(res.body.data.keyword).toBe(testKeyword);
      expect(res.body.data.category).toBe('e2e_health');
      expect(res.body.data._id).toBeDefined();
      createdKeywordId = res.body.data._id;
    });

    it('POST /keywords - returns 409 Conflict on duplicates', async () => {
      await request(app.getHttpServer())
        .post('/keywords')
        .send({
          keyword: testKeyword,
          category: 'e2e_health',
          platform: 'shopee',
        })
        .expect(409);
    });

    it('GET /keywords - lists created keywords with filters', async () => {
      const res = await request(app.getHttpServer())
        .get('/keywords?enabled=true&platform=shopee')
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      const found = res.body.data.find((k: any) => k._id === createdKeywordId);
      expect(found).toBeDefined();
      expect(found.priority).toBe(5);
    });

    it('GET /keywords/:id - retrieves a single keyword', async () => {
      const res = await request(app.getHttpServer())
        .get(`/keywords/${createdKeywordId}`)
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.data._id).toBe(createdKeywordId);
      expect(res.body.data.keyword).toBe(testKeyword);
    });

    it('PATCH /keywords/:id - updates keyword fields', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/keywords/${createdKeywordId}`)
        .send({
          priority: 9,
          enabled: false,
        })
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.data.priority).toBe(9);
      expect(res.body.data.enabled).toBe(false);
    });

    it('DELETE /keywords/:id - removes keyword', async () => {
      await request(app.getHttpServer())
        .delete(`/keywords/${createdKeywordId}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/keywords/${createdKeywordId}`)
        .expect(404);
    });
  });

  describe('RankSnapshots Integration', () => {
    let seededProductId: Types.ObjectId;
    let seededKeywordId: Types.ObjectId;
    const testDate = '2026-07-07';

    beforeAll(async () => {
      // Ensure index is created immediately
      await (keywordsService as any).keywordModel.ensureIndexes();
      await (rankSnapshotsService as any).rankSnapshotModel.ensureIndexes();

      // Seed a test product
      const productResult = await productsService.upsert({
        canonical_name: 'Test E2E Product',
        normalized_name: 'test e2e product',
        source: DataSource.SHOPEE,
        platform_product_id: `e2e_prod_${Date.now()}`,
        platform_shop_id: 'shop123',
        shop_name: 'E2E Shop',
        category: 'general',
        url: 'https://shopee.vn/test-product',
        price: 99000,
        rating: 4.8,
        review_count: 50,
        sold: 100,
        historical_sold: 150,
        last_seen_at: new Date(),
      });
      seededProductId = productResult.product._id as Types.ObjectId;

      // Seed a test keyword
      const keywordResult = await keywordsService.create({
        keyword: `seeded_keyword_${Date.now()}`,
        category: 'general',
        platform: 'shopee',
      });
      seededKeywordId = keywordResult._id as Types.ObjectId;
    });

    it('successfully upserts a rank snapshot and enforces idempotency', async () => {
      // Call service upsert first time
      const upsert1 = await rankSnapshotsService.upsert({
        product_id: seededProductId.toString(),
        keyword_id: seededKeywordId.toString(),
        platform: 'shopee',
        date: testDate,
        rank: 15,
        page: 1,
        position: 15,
        price: 99000,
        rating: 4.8,
      });

      expect(upsert1.created).toBe(true);
      expect(upsert1.snapshot.rank).toBe(15);

      // Call service upsert second time (idempotency check)
      const upsert2 = await rankSnapshotsService.upsert({
        product_id: seededProductId.toString(),
        keyword_id: seededKeywordId.toString(),
        platform: 'shopee',
        date: testDate,
        rank: 12, // rank improved!
        page: 1,
        position: 12,
        price: 99000,
        rating: 4.8,
      });

      expect(upsert2.created).toBe(false);
      expect(upsert2.snapshot.rank).toBe(12);

      // Query REST GET /rank-snapshots
      const res = await request(app.getHttpServer())
        .get(`/rank-snapshots?product_id=${seededProductId.toString()}&date=${testDate}`)
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].rank).toBe(12);
      expect(res.body.data[0].keyword_id).toBe(seededKeywordId.toString());
    });
  });
});
