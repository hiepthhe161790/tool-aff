import { TelegramService } from './telegram.service';
import { ConfigService } from '@nestjs/config';
import { OpportunitiesService } from '../../opportunities/opportunities.service';
import axios from 'axios';
import { Types } from 'mongoose';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('TelegramService', () => {
  let service: TelegramService;
  let mockConfigService: { get: jest.Mock };
  let mockOpportunitiesService: { findTop: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();

    mockConfigService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'telegram.botToken') return 'mock_token';
        if (key === 'telegram.chatId') return 'mock_chat_id';
        return '';
      }),
    };

    mockOpportunitiesService = {
      findTop: jest.fn(),
    };

    // Instantiate service without triggering onModuleInit long polling
    service = new TelegramService(
      mockConfigService as unknown as ConfigService,
      mockOpportunitiesService as unknown as OpportunitiesService,
    );
  });

  describe('sendMessage', () => {
    it('returns false if botToken is missing', async () => {
      mockConfigService.get.mockReturnValue('');
      const localService = new TelegramService(
        mockConfigService as unknown as ConfigService,
        mockOpportunitiesService as unknown as OpportunitiesService,
      );

      const result = await localService.sendMessage('123', 'test');
      expect(result).toBe(false);
    });

    it('sends POST request to Telegram API if configured correctly', async () => {
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      const result = await service.sendMessage('12345', 'Hello E2E');

      expect(result).toBe(true);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://api.telegram.org/botmock_token/sendMessage',
        {
          chat_id: '12345',
          text: 'Hello E2E',
          parse_mode: 'HTML',
          disable_web_page_preview: false,
        },
      );
    });
  });

  describe('sendTopOpportunities', () => {
    it('sends a summary message even if no opportunities exist', async () => {
      mockOpportunitiesService.findTop.mockResolvedValue([]);
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      const result = await service.sendTopOpportunities('mock_chat_id', '2026-07-07');

      expect(result.sent).toBe(true);
      expect(result.count).toBe(0);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          text: expect.stringContaining('Không có cơ hội tăng trưởng'),
        }),
      );
    });

    it('formats opportunities with name, score, price, rating, reasons, and url', async () => {
      const productId = new Types.ObjectId();
      const mockOpp = {
        score: 8.4,
        metrics: {
          sold_growth_7d: 0.8,
          review_growth_7d: 0.42,
          rating: 4.7,
          review_count: 320,
          sold: 900,
          price: 189000,
        },
        reasons: ['Review tang 42%', 'Sold tang 80%'],
        product_id: {
          _id: productId,
          canonical_name: 'May massage dau goi mini',
          url: 'https://shopee.vn/product-1001',
          rating: 4.7,
          sold: 900,
          price: 189000,
        },
      };

      mockOpportunitiesService.findTop.mockResolvedValue([mockOpp]);
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      const result = await service.sendTopOpportunities('mock_chat_id', '2026-07-07');

      expect(result.sent).toBe(true);
      expect(result.count).toBe(1);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/sendMessage'),
        expect.objectContaining({
          text: expect.stringContaining('May massage dau goi mini'),
        }),
      );

      const sentText = (mockedAxios.post.mock.calls[0][1] as any).text;
      expect(sentText).toContain('8.4/10');
      expect(sentText).toContain('189.000');
      expect(sentText).toContain('+80%');
      expect(sentText).toContain('shopee.vn/product-1001');
    });

    it('enforces cooldown for automated alerts', async () => {
      const mockOpp = {
        score: 8.4,
        metrics: {
          sold_growth_7d: 0.8,
          review_growth_7d: 0.42,
          rating: 4.7,
          review_count: 320,
          sold: 900,
        },
        reasons: [],
        product_id: {
          canonical_name: 'Test Product',
          price: 100000,
        },
      };
      mockOpportunitiesService.findTop.mockResolvedValue([mockOpp]);
      mockedAxios.post.mockResolvedValue({ data: { ok: true } });

      // First run (automated) -> succeeds
      const res1 = await service.sendTopOpportunities('mock_chat_id', '2026-07-07', 10, 0, true);
      expect(res1.sent).toBe(true);

      // Second run within cooldown (automated) -> skipped
      const res2 = await service.sendTopOpportunities('mock_chat_id', '2026-07-07', 10, 0, true);
      expect(res2.sent).toBe(false);

      // Third run (manual, isAutomated=false) -> bypasses cooldown
      const res3 = await service.sendTopOpportunities('mock_chat_id', '2026-07-07', 10, 0, false);
      expect(res3.sent).toBe(true);
    });
  });
});
