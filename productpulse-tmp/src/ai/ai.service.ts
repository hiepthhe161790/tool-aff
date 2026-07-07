import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AIReview, AIReviewDocument } from './schemas/ai-review.schema';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly apiKey: string;
  private readonly modelName: string;

  constructor(
    @InjectModel(AIReview.name)
    private readonly aiReviewModel: Model<AIReviewDocument>,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('ai.geminiApiKey') || '';
    this.modelName = this.configService.get<string>('ai.geminiModel') || 'gemini-1.5-flash';

    if (!this.apiKey) {
      this.logger.warn(
        '[AI] GEMINI_API_KEY is not configured. Falling back to default scoring in production.',
      );
    }
  }

  /**
   * Check if an AI review exists for this product and date, or create one by calling Gemini API (or falling back)
   */
  async getOrCreateReview(
    product: { _id: Types.ObjectId | string; canonical_name: string },
    snapshot: { price: number; rating: number; sold: number },
    date: string,
  ): Promise<AIReview> {
    const productId = new Types.ObjectId(product._id);

    // 1. Check database for existing review
    const existing = await this.aiReviewModel.findOne({ product_id: productId, date }).exec();
    if (existing) {
      return existing;
    }

    // 2. Fetch/Generate evaluation
    let evalResult = this.getDefaultFallbackEvaluation();

    if (this.apiKey) {
      try {
        evalResult = await this.generateEvaluationFromGemini(product.canonical_name, snapshot);
      } catch (err) {
        this.logger.error(
          `[AI] Gemini evaluation failed for product "${product.canonical_name}". Falling back. Error: ${err.message}`,
        );
      }
    }

    // 3. Save to database
    try {
      const created = await this.aiReviewModel.findOneAndUpdate(
        { product_id: productId, date },
        {
          product_id: productId,
          date,
          ...evalResult,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      ).exec();

      return created;
    } catch (dbErr) {
      this.logger.error(`[AI] Failed to save AI review to DB: ${dbErr.message}`);
      // Return temporary object to not break caller
      return {
        product_id: productId,
        date,
        ...evalResult,
      };
    }
  }

  private getDefaultFallbackEvaluation() {
    return {
      pain_point_score: 5,
      viral_score: 5,
      content_angle_score: 5,
      saturation_risk: 3,
      summary: 'Đánh giá mặc định (Gemini API chưa được cấu hình hoặc lỗi).',
      content_angles: ['Quảng cáo tính năng cơ bản của sản phẩm'],
      warnings: ['Chưa được đánh giá trực tiếp bởi AI'],
    };
  }

  private async generateEvaluationFromGemini(
    productName: string,
    snapshot: { price: number; rating: number; sold: number },
  ) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:generateContent?key=${this.apiKey}`;

    const prompt = `
Bạn là chuyên gia phân tích và đánh giá sản phẩm cho mô hình kinh doanh MMO, Dropshipping và TikTok Shop Affiliate.
Hãy đánh giá tiềm năng làm nội dung tiếp thị liên kết (Affiliate Video/Shorts) của sản phẩm sau đây:
- Tên sản phẩm: "${productName}"
- Giá bán: ${snapshot.price || 0} VND
- Điểm đánh giá: ${snapshot.rating || 0} / 5
- Đã bán: ${snapshot.sold || 0} sản phẩm

Hãy trả về kết quả dưới định dạng JSON khớp hoàn toàn với cấu trúc JSON Schema đã chỉ định.
    `.trim();

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        pain_point_score: {
          type: 'INTEGER',
          description: 'Điểm mức độ giải quyết nỗi đau của khách hàng (0-10). Sản phẩm giải quyết nỗi đau lớn hoặc nhu cầu cấp thiết sẽ được điểm cao.',
        },
        viral_score: {
          type: 'INTEGER',
          description: 'Điểm tiềm năng tạo video viral (0-10). Sản phẩm dễ quay trực quan, có hiệu ứng trước/sau (before-after), hoặc thú vị sẽ được điểm cao.',
        },
        content_angle_score: {
          type: 'INTEGER',
          description: 'Điểm độ đa dạng của các góc khai thác nội dung (0-10). Sản phẩm có thể bán cho nhiều đối tượng hoặc nhiều kịch bản sử dụng khác nhau.',
        },
        saturation_risk: {
          type: 'INTEGER',
          description: 'Điểm nguy cơ bão hòa thị trường (0-10). Nếu sản phẩm quá phổ biến, dễ sao chép thì điểm rủi ro bão hòa sẽ cao.',
        },
        summary: {
          type: 'STRING',
          description: 'Tóm tắt ngắn gọn tiềm năng tiếp thị của sản phẩm trong 1-2 câu tiếng Việt.',
        },
        content_angles: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Mảng chứa 2 đến 3 góc quay kịch bản video/hook sáng tạo để bán sản phẩm này.',
        },
        warnings: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Các cảnh báo rủi ro về chất lượng, quảng cáo sai sự thật hoặc hạn chế vận chuyển nếu có.',
        },
      },
      required: [
        'pain_point_score',
        'viral_score',
        'content_angle_score',
        'saturation_risk',
        'summary',
        'content_angles',
        'warnings',
      ],
    };

    const payload = {
      contents: [
        {
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      },
    };

    // Throttle: 2s delay to stay within free tier rate limits (15 RPM)
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Retry up to 3 times on 429 rate limit with exponential backoff
    let lastError: Error;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await axios.post(url, payload, { timeout: 20000 });

        const textResponse = res.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!textResponse) {
          throw new Error('Empty response from Gemini API');
        }

        const parsed = JSON.parse(textResponse);

        // Validate structure and ranges
        const pain_point_score = this.clampScore(parsed.pain_point_score);
        const viral_score = this.clampScore(parsed.viral_score);
        const content_angle_score = this.clampScore(parsed.content_angle_score);
        const saturation_risk = this.clampScore(parsed.saturation_risk);

        return {
          pain_point_score,
          viral_score,
          content_angle_score,
          saturation_risk,
          summary: parsed.summary || 'Không có tóm tắt.',
          content_angles: Array.isArray(parsed.content_angles) ? parsed.content_angles : [],
          warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
        };
      } catch (err: any) {
        lastError = err;
        const status = err?.response?.status;

        if (status === 429) {
          const backoff = attempt * 5000; // 5s, 10s, 15s
          this.logger.warn(
            `[AI] Gemini rate limited (429) attempt=${attempt}/3. Retrying in ${backoff / 1000}s...`,
          );
          await new Promise(resolve => setTimeout(resolve, backoff));
          continue;
        }

        // Non-retriable error
        throw err;
      }
    }

    throw lastError!;
  }

  private clampScore(val: any): number {
    const num = Number(val);
    if (isNaN(num)) return 5;
    return Math.max(0, Math.min(10, num));
  }
}
