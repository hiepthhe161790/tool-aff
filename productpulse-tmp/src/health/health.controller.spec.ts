import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { getConnectionToken } from '@nestjs/mongoose';
import { RedisService } from '../redis/redis.service';

describe('HealthController', () => {
  let controller: HealthController;
  let redisService: { ping: jest.Mock };
  let mongoConnection: { readyState: number };

  beforeEach(async () => {
    mongoConnection = { readyState: 1 }; // 1 = connected
    redisService = { ping: jest.fn().mockResolvedValue(true) };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: getConnectionToken(),
          useValue: mongoConnection,
        },
        {
          provide: RedisService,
          useValue: redisService,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns ok when mongo and redis are healthy', async () => {
    const result = await controller.check();

    expect(result.ok).toBe(true);
    expect(result.data.status).toBe('ok');
    expect(result.data.mongo).toBe('ok');
    expect(result.data.redis).toBe('ok');
    expect(result.data.service).toBe('productpulse-api');
    expect(typeof result.data.uptime_seconds).toBe('number');
  });

  it('returns degraded when mongo is disconnected', async () => {
    mongoConnection.readyState = 0; // disconnected

    const result = await controller.check();

    expect(result.ok).toBe(false);
    expect(result.data.status).toBe('degraded');
    expect(result.data.mongo).toBe('disconnected');
  });

  it('returns degraded when redis is down', async () => {
    redisService.ping.mockResolvedValue(false);

    const result = await controller.check();

    expect(result.ok).toBe(false);
    expect(result.data.status).toBe('degraded');
    expect(result.data.redis).toBe('error');
  });
});
