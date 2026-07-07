import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { KeywordsService } from './../src/keywords/keywords.service';
import { RankSnapshotsService } from './../src/rank-snapshots/rank-snapshots.service';
import { ProductsService } from './../src/products/products.service';
import { RawRecordsService } from './../src/raw-records/raw-records.service';
import { DataSource } from './../src/common/enums/data-source.enum';

describe('Import Engine E2E Tests', () => {
  let app: INestApplication<App>;
  let keywordsService: KeywordsService;
  let rankSnapshotsService: RankSnapshotsService;
  let productsService: ProductsService;
  let rawRecordsService: RawRecordsService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    keywordsService = app.get(KeywordsService);
    rankSnapshotsService = app.get(RankSnapshotsService);
    productsService = app.get(ProductsService);
    rawRecordsService = app.get(RawRecordsService);

    // Build database indexes
    await (keywordsService as any).keywordModel.ensureIndexes();
    await (rankSnapshotsService as any).rankSnapshotModel.ensureIndexes();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /imports/search-results/json', () => {
    const testKeyword = `import_json_kw_${Date.now()}`;
    const testDate = '2026-07-08';

    const testPayload = {
      platform: 'shopee',
      keyword: testKeyword,
      date: testDate,
      items: [
        {
          rank: 1,
          name: 'Máy Massage Chân Cao Cấp',
          url: 'https://shopee.vn/product/111/222',
          image_url: 'https://example.com/massage-foot.jpg',
          price: 499000,
          discount: 15,
          rating: 4.9,
          shop_name: 'Foot Care Store',
          location: 'Ha Noi',
        },
        {
          rank: 2,
          name: 'Máy Massage Cổ Vai Gáy Xịn',
          url: 'https://shopee.vn/product/333/444',
          image_url: 'https://example.com/massage-neck.jpg',
          price: 299000,
          discount: 5,
          rating: 4.7,
          shop_name: 'Healthy Life Shop',
          location: 'TP. Ho Chi Minh',
        },
      ],
    };

    it('successfully imports and normalizes search result items from JSON', async () => {
      const res = await request(app.getHttpServer())
        .post('/imports/search-results/json')
        .send(testPayload)
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.data.items_processed).toBe(2);
      expect(res.body.data.raw_record_id).toBeDefined();

      // Verify that keyword was auto-created
      const keyword = await keywordsService.findOneByPlatformAndKeyword('shopee', testKeyword);
      expect(keyword).toBeDefined();
      expect(keyword?.keyword).toBe(testKeyword);

      // Verify products were created
      const prod1 = await productsService.findByPlatformProductId(DataSource.SHOPEE, '111_222');
      expect(prod1).toBeDefined();
      expect(prod1?.canonical_name).toBe('Máy Massage Chân Cao Cấp');
      expect(prod1?.price).toBe(499000);

      const prod2 = await productsService.findByPlatformProductId(DataSource.SHOPEE, '333_444');
      expect(prod2).toBeDefined();
      expect(prod2?.canonical_name).toBe('Máy Massage Cổ Vai Gáy Xịn');

      // Verify rank snapshots were created
      const snapshots = await rankSnapshotsService.find({
        keyword_id: keyword?._id.toString(),
        date: testDate,
      });
      expect(snapshots.length).toBe(2);

      const snap1 = snapshots.find((s) => s.product_id.toString() === prod1?._id.toString());
      expect(snap1).toBeDefined();
      expect(snap1?.rank).toBe(1);
      expect(snap1?.page).toBe(1);
      expect(snap1?.position).toBe(1);
      expect(snap1?.discount).toBe(15);
    });

    it('re-importing the same JSON payload is idempotent and updates existing records', async () => {
      // Re-importing with updated rank/price
      const updatedPayload = {
        ...testPayload,
        items: [
          {
            ...testPayload.items[0],
            rank: 3, // rank changed from 1 to 3
            price: 450000, // price discount updated
          },
          testPayload.items[1],
        ],
      };

      const res = await request(app.getHttpServer())
        .post('/imports/search-results/json')
        .send(updatedPayload)
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.data.items_processed).toBe(2);

      // Verify that rank snapshot was updated instead of duplicated
      const keyword = await keywordsService.findOneByPlatformAndKeyword('shopee', testKeyword);
      const prod1 = await productsService.findByPlatformProductId(DataSource.SHOPEE, '111_222');

      const snapshots = await rankSnapshotsService.find({
        keyword_id: keyword?._id.toString(),
        date: testDate,
      });

      // Total snapshots for this keyword and date must still be 2, not 3 or 4
      expect(snapshots.length).toBe(2);

      const snap1 = snapshots.find((s) => s.product_id.toString() === prod1?._id.toString());
      expect(snap1?.rank).toBe(3); // updated rank
      expect(snap1?.price).toBe(450000); // updated price
    });
  });

  describe('POST /imports/search-results/csv', () => {
    const testKeyword = `import_csv_kw_${Date.now()}`;
    const testDate = '2026-07-09';

    const csvData = `thứ hạng,tên,link,ảnh,giá,giảm giá,đánh giá,shop,địa chỉ
1,Đèn học để bàn chống cận,https://shopee.vn/product/777/888,https://example.com/lamp.jpg,150000,10,4.8,Gia Dung Store,Ha Noi
2,Hộp bút đa năng cho bé,https://shopee.vn/product/999/000,https://example.com/box.jpg,50000,0,4.5,Smart Kids Shop,TP. Ho Chi Minh`;

    it('successfully parses, imports, and normalizes search result items from CSV using custom/Vietnamese headers', async () => {
      const res = await request(app.getHttpServer())
        .post('/imports/search-results/csv')
        .send({
          platform: 'shopee',
          keyword: testKeyword,
          date: testDate,
          csv: csvData,
        })
        .expect(200);

      expect(res.body.ok).toBe(true);
      expect(res.body.data.items_processed).toBe(2);

      // Verify products were created
      const prod1 = await productsService.findByPlatformProductId(DataSource.SHOPEE, '777_888');
      expect(prod1).toBeDefined();
      expect(prod1?.canonical_name).toBe('Đèn học để bàn chống cận');
      expect(prod1?.price).toBe(150000);

      // Verify rank snapshots
      const keyword = await keywordsService.findOneByPlatformAndKeyword('shopee', testKeyword);
      const snapshots = await rankSnapshotsService.find({
        keyword_id: keyword?._id.toString(),
        date: testDate,
      });
      expect(snapshots.length).toBe(2);

      const snap1 = snapshots.find((s) => s.product_id.toString() === prod1?._id.toString());
      expect(snap1).toBeDefined();
      expect(snap1?.rank).toBe(1);
      expect(snap1?.discount).toBe(10);
    });
  });
});
