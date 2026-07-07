import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { KeywordsService } from './../src/keywords/keywords.service';
import { RankSnapshotsService } from './../src/rank-snapshots/rank-snapshots.service';
import { ProductsService } from './../src/products/products.service';
import { DataSource } from './../src/common/enums/data-source.enum';
import { ProductLabel } from './../src/common/enums/product-label.enum';
import { Connection } from 'mongoose';
import { getConnectionToken } from '@nestjs/mongoose';
import { AIService } from './../src/ai/ai.service';

describe('Rank Trend Engine E2E Tests', () => {
  let app: INestApplication<App>;
  let keywordsService: KeywordsService;
  let rankSnapshotsService: RankSnapshotsService;
  let productsService: ProductsService;
  let connection: Connection;

  let keywordId: string;
  let prodMoverId: string;
  let prodStableId: string;
  let prodDroppedId: string;

  const date1 = '2026-07-01';
  const date2 = '2026-07-08';

  beforeAll(async () => {
    jest.setTimeout(60000);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AIService)
      .useValue({
        getOrCreateReview: jest.fn().mockResolvedValue({
          pain_point_score: 5,
          viral_score: 5,
          content_angle_score: 5,
          saturation_risk: 3,
          summary: 'Đánh giá E2E Mock.',
          content_angles: ['Góc quay E2E 1', 'Góc quay E2E 2'],
          warnings: ['Cảnh báo E2E'],
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    keywordsService = app.get(KeywordsService);
    rankSnapshotsService = app.get(RankSnapshotsService);
    productsService = app.get(ProductsService);
    connection = app.get(getConnectionToken());

    // Ensure database clean
    await connection.collection('keyword_daily_stats').deleteMany({});
    await connection.collection('rank_based_opportunities').deleteMany({});
    await connection.collection('rank_snapshots').deleteMany({});
    await connection.collection('keywords').deleteMany({});
    await connection.collection('products').deleteMany({});

    // Ensure indexes are ready
    await (keywordsService as any).keywordModel.ensureIndexes();
    await (rankSnapshotsService as any).rankSnapshotModel.ensureIndexes();

    // 1. Seed Keyword
    const kw = await keywordsService.create({
      keyword: `den_hoc_e2e_${Date.now()}`,
      category: 'lighting',
      platform: 'shopee',
    });
    keywordId = kw._id.toString();

    // 2. Seed Products
    const mover = await productsService.upsert({
      canonical_name: 'Đèn Học Chống Cận Thị E2E',
      normalized_name: 'đèn học chống cận thị e2e',
      source: DataSource.SHOPEE,
      platform_product_id: `mover_${Date.now()}`,
      platform_shop_id: 'shop1',
      shop_name: 'Lamps Shop',
      category: 'lighting',
      url: 'https://shopee.vn/lamp-mover',
      price: 150000,
      rating: 4.8,
      review_count: 50,
      sold: 100,
      historical_sold: 200,
      last_seen_at: new Date(),
    });
    prodMoverId = mover.product._id.toString();

    const stable = await productsService.upsert({
      canonical_name: 'Đèn Bàn Cổ Điển E2E',
      normalized_name: 'đèn bàn cổ điển e2e',
      source: DataSource.SHOPEE,
      platform_product_id: `stable_${Date.now()}`,
      platform_shop_id: 'shop2',
      shop_name: 'Classic Lamps',
      category: 'lighting',
      url: 'https://shopee.vn/lamp-stable',
      price: 250000,
      rating: 4.9,
      review_count: 1500, // higher reviews to increase saturation slightly
      sold: 500,
      historical_sold: 25000, // highly saturated/stable
      last_seen_at: new Date(),
    });
    prodStableId = stable.product._id.toString();

    const dropped = await productsService.upsert({
      canonical_name: 'Đèn Học Mini Tiện Lợi E2E',
      normalized_name: 'đèn học mini tiện lợi e2e',
      source: DataSource.SHOPEE,
      platform_product_id: `dropped_${Date.now()}`,
      platform_shop_id: 'shop3',
      shop_name: 'Mini Lamps',
      category: 'lighting',
      url: 'https://shopee.vn/lamp-dropped',
      price: 49000,
      rating: 4.2,
      review_count: 20,
      sold: 10,
      historical_sold: 50,
      last_seen_at: new Date(),
    });
    prodDroppedId = dropped.product._id.toString();

    // 3. Seed Rank Snapshots Day 1 (date1)
    // Product 1 (mover): Rank 35
    await rankSnapshotsService.upsert({
      product_id: prodMoverId,
      keyword_id: keywordId,
      platform: 'shopee',
      date: date1,
      rank: 35,
      page: 1,
      position: 35,
      price: 150000,
      rating: 4.8,
    });
    // Product 2 (stable): Rank 2
    await rankSnapshotsService.upsert({
      product_id: prodStableId,
      keyword_id: keywordId,
      platform: 'shopee',
      date: date1,
      rank: 2,
      page: 1,
      position: 2,
      price: 250000,
      rating: 4.9,
    });
    // Product 3 (dropped): Rank 10
    await rankSnapshotsService.upsert({
      product_id: prodDroppedId,
      keyword_id: keywordId,
      platform: 'shopee',
      date: date1,
      rank: 10,
      page: 1,
      position: 10,
      price: 49000,
      rating: 4.2,
    });

    // 4. Seed Rank Snapshots Day 8 (date2)
    // Product 1 (mover) improved to Rank 5 (rankChange = 30)
    await rankSnapshotsService.upsert({
      product_id: prodMoverId,
      keyword_id: keywordId,
      platform: 'shopee',
      date: date2,
      rank: 5,
      page: 1,
      position: 5,
      price: 150000,
      rating: 4.8,
    });
    // Product 2 (stable) remained at Rank 2 (stable best seller)
    await rankSnapshotsService.upsert({
      product_id: prodStableId,
      keyword_id: keywordId,
      platform: 'shopee',
      date: date2,
      rank: 2,
      page: 1,
      position: 2,
      price: 250000,
      rating: 4.9,
    });
    // Product 3 (dropped) is NOT seeded today (it disappeared)
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /trends/calculate - calculates trends and populates database', async () => {
    const res = await request(app.getHttpServer())
      .post('/trends/calculate')
      .send({ date: date2 })
      .expect(201 || 200);

    expect(res.body.ok).toBe(true);
    expect(res.body.data.keywords_processed).toBe(1);
    expect(res.body.data.opportunities_created).toBe(3); // 2 active + 1 dropped
  });

  it('GET /trends/keywords/top - retrieves keyword daily stats with momentum', async () => {
    const res = await request(app.getHttpServer())
      .get(`/trends/keywords/top?date=${date2}`)
      .expect(200);

    expect(res.body.ok).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);

    const kwStat = res.body.data.find((k: any) => k.keyword_id === keywordId);
    expect(kwStat).toBeDefined();
    expect(kwStat.tracked_products).toBe(2);
    expect(kwStat.top_mover_count).toBe(1); // mover product (35 -> 5)
    expect(kwStat.keyword_momentum).toBeGreaterThan(0);
  });

  it('GET /trends/products/top - retrieves opportunities evaluating stable vs emerging vs dropped', async () => {
    const res = await request(app.getHttpServer())
      .get(`/trends/products/top?date=${date2}`)
      .expect(200);

    expect(res.body.ok).toBe(true);
    expect(res.body.data.length).toBe(3);

    // Mover Product should score high and be labeled EARLY_TREND
    const moverOpp = res.body.data.find((o: any) => o.product_id === prodMoverId);
    expect(moverOpp).toBeDefined();
    expect(moverOpp.labels).toContain(ProductLabel.EARLY_TREND);
    expect(moverOpp.reasons.some((r: string) => r.includes('Tăng trưởng thứ hạng vượt bậc'))).toBe(true);

    // Stable Product should be penalized/marked low priority due to stability
    const stableOpp = res.body.data.find((o: any) => o.product_id === prodStableId);
    expect(stableOpp).toBeDefined();
    expect(stableOpp.labels).toContain(ProductLabel.LOW_PRIORITY);
    expect(stableOpp.reasons.some((r: string) => r.includes('duy trì thứ hạng cao ổn định'))).toBe(true);

    // Dropped Product should be penalized and marked LOW_PRIORITY
    const droppedOpp = res.body.data.find((o: any) => o.product_id === prodDroppedId);
    expect(droppedOpp).toBeDefined();
    expect(droppedOpp.labels).toContain(ProductLabel.LOW_PRIORITY);
    expect(droppedOpp.reasons.some((r: string) => r.includes('biến mất hoàn toàn'))).toBe(true);
  });

  it('GET /opportunities/rank-based/top - provides same dataset as products trend endpoint', async () => {
    const res = await request(app.getHttpServer())
      .get(`/opportunities/rank-based/top?date=${date2}`)
      .expect(200);

    expect(res.body.ok).toBe(true);
    expect(res.body.data.length).toBe(3);
    expect(res.body.data[0].score).toBeDefined();
  });
});
