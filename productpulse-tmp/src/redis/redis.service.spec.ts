import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from './redis.service';
import { ConfigService } from '@nestjs/config';

describe('RedisService', () => {
  let service: RedisService;

  const mockConfigService = {
    get: jest.fn((key: string, defaultVal?: unknown) => {
      const config: Record<string, unknown> = {
        'redis.host': 'localhost',
        'redis.port': 6379,
        'redis.password': undefined,
      };
      return config[key] ?? defaultVal;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RedisService,
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<RedisService>(RedisService);
    // Skip actual Redis connection in unit tests
    (service as any).client = {
      ping: jest.fn().mockResolvedValue('PONG'),
      quit: jest.fn().mockResolvedValue(undefined),
    };
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('ping returns true when Redis replies PONG', async () => {
    const result = await service.ping();
    expect(result).toBe(true);
  });

  it('ping returns false when Redis throws', async () => {
    (service as any).client.ping.mockRejectedValue(new Error('Connection refused'));
    const result = await service.ping();
    expect(result).toBe(false);
  });
});
