import { AIService } from './ai.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Types } from 'mongoose';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('AIService', () => {
  let service: AIService;
  let mockAIReviewModel: any;
  let mockConfigService: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockAIReviewModel = {
      findOne: jest.fn().mockReturnValue({
        exec: jest.fn(),
      }),
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn(),
      }),
    };

    mockConfigService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'ai.geminiApiKey') return 'mock_gemini_key';
        if (key === 'ai.geminiModel') return 'gemini-1.5-flash';
        return '';
      }),
    };

    service = new AIService(mockAIReviewModel, mockConfigService);
  });

  it('should return existing review if found in DB', async () => {
    const productId = new Types.ObjectId();
    const existingReview = {
      product_id: productId,
      date: '2026-07-07',
      pain_point_score: 8,
      viral_score: 9,
      content_angle_score: 7,
      saturation_risk: 4,
      summary: 'Existing summary',
      content_angles: ['angle 1'],
      warnings: [],
    };

    mockAIReviewModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(existingReview),
    });

    const result = await service.getOrCreateReview(
      { _id: productId, canonical_name: 'Product Name' },
      { price: 100000, rating: 4.8, sold: 120 },
      '2026-07-07',
    );

    expect(result).toEqual(existingReview);
    expect(mockAIReviewModel.findOne).toHaveBeenCalledWith({
      product_id: productId,
      date: '2026-07-07',
    });
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('should fallback to default values if GEMINI_API_KEY is missing', async () => {
    // Recreate service with missing key
    mockConfigService.get.mockImplementation((key: string) => {
      if (key === 'ai.geminiApiKey') return '';
      return '';
    });
    const localService = new AIService(mockAIReviewModel, mockConfigService);

    const productId = new Types.ObjectId();
    mockAIReviewModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    mockAIReviewModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        product_id: productId,
        date: '2026-07-07',
        pain_point_score: 5,
        viral_score: 5,
        content_angle_score: 5,
        saturation_risk: 3,
        summary: 'Đánh giá mặc định (Gemini API chưa được cấu hình hoặc lỗi).',
      }),
    });

    const result = await localService.getOrCreateReview(
      { _id: productId, canonical_name: 'Product Name' },
      { price: 100000, rating: 4.8, sold: 120 },
      '2026-07-07',
    );

    expect(result.pain_point_score).toBe(5);
    expect(result.summary).toContain('chưa được cấu hình');
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('should call Gemini API if key is present and save result', async () => {
    const productId = new Types.ObjectId();
    mockAIReviewModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    const mockResponseText = JSON.stringify({
      pain_point_score: 9,
      viral_score: 8,
      content_angle_score: 8,
      saturation_risk: 2,
      summary: 'Potential hot product',
      content_angles: ['Angle 1', 'Angle 2'],
      warnings: ['No warning'],
    });

    mockedAxios.post.mockResolvedValue({
      data: {
        candidates: [
          {
            content: {
              parts: [{ text: mockResponseText }],
            },
          },
        ],
      },
    });

    const savedReview = {
      product_id: productId,
      date: '2026-07-07',
      pain_point_score: 9,
      viral_score: 8,
      content_angle_score: 8,
      saturation_risk: 2,
      summary: 'Potential hot product',
    };

    mockAIReviewModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(savedReview),
    });

    const result = await service.getOrCreateReview(
      { _id: productId, canonical_name: 'Hot item' },
      { price: 200000, rating: 4.9, sold: 400 },
      '2026-07-07',
    );

    expect(mockedAxios.post).toHaveBeenCalled();
    expect(result.pain_point_score).toBe(9);
    expect(mockAIReviewModel.findOneAndUpdate).toHaveBeenCalledWith(
      { product_id: productId, date: '2026-07-07' },
      expect.objectContaining({
        pain_point_score: 9,
        viral_score: 8,
        content_angle_score: 8,
        saturation_risk: 2,
        summary: 'Potential hot product',
      }),
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  });

  it('should handle API failure gracefully and return fallback values', async () => {
    const productId = new Types.ObjectId();
    mockAIReviewModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });

    mockedAxios.post.mockRejectedValue(new Error('API quota exceeded'));

    const fallbackReview = {
      product_id: productId,
      date: '2026-07-07',
      pain_point_score: 5,
      viral_score: 5,
      content_angle_score: 5,
      saturation_risk: 3,
      summary: 'Đánh giá mặc định (Gemini API chưa được cấu hình hoặc lỗi).',
    };

    mockAIReviewModel.findOneAndUpdate.mockReturnValue({
      exec: jest.fn().mockResolvedValue(fallbackReview),
    });

    const result = await service.getOrCreateReview(
      { _id: productId, canonical_name: 'Hot item' },
      { price: 200000, rating: 4.9, sold: 400 },
      '2026-07-07',
    );

    expect(mockedAxios.post).toHaveBeenCalled();
    expect(result.pain_point_score).toBe(5);
    expect(result.summary).toContain('chưa được cấu hình hoặc lỗi');
  });
});
