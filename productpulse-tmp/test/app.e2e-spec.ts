import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AIService } from './../src/ai/ai.service';
import { AppModule } from './../src/app.module';

describe('App & Opportunities E2E Smoke Tests', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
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
  });

  it('/health (GET) - health check', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.ok).toBe(true);
        expect(res.body.data.status).toBe('ok');
        expect(res.body.data.mongo).toBe('ok');
        expect(res.body.data.redis).toBe('ok');
      });
  });

  it('/opportunities/top (GET) - top opportunities', () => {
    return request(app.getHttpServer())
      .get('/opportunities/top?date=2026-07-07')
      .expect(200)
      .expect((res) => {
        expect(res.body.ok).toBe(true);
        expect(Array.isArray(res.body.data)).toBe(true);
      });
  });

  it('/alerts/telegram/test (POST) - send test alert', () => {
    return request(app.getHttpServer())
      .post('/alerts/telegram/test')
      .expect(201)
      .expect((res) => {
        expect(res.body.ok).toBe(true);
        expect(res.body.data).toHaveProperty('sent');
      });
  });

  it('/alerts/telegram/daily (POST) - send daily alert', () => {
    return request(app.getHttpServer())
      .post('/alerts/telegram/daily')
      .send({ date: '2026-07-07', limit: 5 })
      .expect(201)
      .expect((res) => {
        expect(res.body.ok).toBe(true);
        expect(res.body.data).toHaveProperty('sent');
        expect(res.body.data).toHaveProperty('opportunities_sent');
      });
  });

  it('/alerts/telegram/rank-trends (POST) - send rank trend alert', () => {
    return request(app.getHttpServer())
      .post('/alerts/telegram/rank-trends')
      .send({ date: '2026-07-07', limit: 5 })
      .expect(201)
      .expect((res) => {
        expect(res.body.ok).toBe(true);
        expect(res.body.data).toHaveProperty('sent');
        expect(res.body.data).toHaveProperty('opportunities_sent');
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
