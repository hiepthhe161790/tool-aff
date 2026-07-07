import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpportunitiesService } from '../../opportunities/opportunities.service';
import { RankTrendService } from '../../rank-trends/rank-trend.service';
import axios from 'axios';

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private botToken: string;
  private chatId: string;
  private polling = false;
  private offset = 0;
  private lastAlertTime = 0;
  private readonly cooldownMs = 5 * 60 * 1000; // 5 minutes cooldown for automated alerts

  constructor(
    private readonly configService: ConfigService,
    private readonly opportunitiesService: OpportunitiesService,
    private readonly rankTrendService: RankTrendService,
  ) {
    this.botToken = this.configService.get<string>('telegram.botToken') || '';
    this.chatId = this.configService.get<string>('telegram.chatId') || '';
  }

  async onModuleInit() {
    if (this.botToken) {
      this.startPolling();
    } else {
      this.logger.warn('TELEGRAM_BOT_TOKEN is missing. Telegram bot service disabled.');
    }
  }

  onModuleDestroy() {
    this.polling = false;
  }

  /**
   * Start long polling for manual command updates (like /top).
   */
  private async startPolling() {
    this.polling = true;
    this.logger.log('Starting Telegram bot long-polling...');

    // Runs in background
    (async () => {
      while (this.polling) {
        try {
          const response = await axios.get(
            `https://api.telegram.org/bot${this.botToken}/getUpdates`,
            {
              params: {
                offset: this.offset,
                timeout: 5,
              },
              timeout: 10000,
            },
          );

          const updates = response.data?.result || [];
          for (const update of updates) {
            this.offset = update.update_id + 1;
            if (update.message) {
              await this.handleMessage(update.message);
            }
          }
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : String(err);
          this.logger.debug(`Telegram polling connection issues: ${errMsg}`);
          // Wait before retry
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
    })();
  }

  /**
   * Handle incoming message updates from Telegram bot.
   */
  private async handleMessage(message: any) {
    const text = message.text?.trim();
    const messageChatId = message.chat?.id;

    if (!text || !messageChatId) return;

    this.logger.log(`Received Telegram message "${text}" from chatId=${messageChatId}`);

    if (text.startsWith('/top')) {
      const todayStr = new Date().toISOString().slice(0, 10);
      await this.sendTopOpportunities(messageChatId, todayStr, 10, 0);
    } else if (text.startsWith('/trends') || text.startsWith('/rank')) {
      const todayStr = new Date().toISOString().slice(0, 10);
      await this.sendTopRankOpportunities(messageChatId, todayStr, 10);
    } else if (text.startsWith('/start')) {
      await this.sendMessage(
        messageChatId,
        `Chào mừng bạn đến với <b>ProductPulse Bot</b>!\n\nGõ lệnh <b>/top</b> để nhận danh sách 10 cơ hội doanh số tốt nhất ngày hôm nay.\nGõ lệnh <b>/trends</b> hoặc <b>/rank</b> để nhận danh sách cơ hội thăng hạng ngày hôm nay.`,
      );
    }
  }

  /**
   * Helper to send HTML formatted message.
   */
  async sendMessage(customChatId: string | number, text: string): Promise<boolean> {
    const targetChatId = customChatId || this.chatId;

    if (!this.botToken) {
      this.logger.warn('[Telegram] Cannot send message: botToken is missing.');
      return false;
    }

    if (!targetChatId) {
      this.logger.warn('[Telegram] Cannot send message: chatId is missing.');
      return false;
    }

    try {
      await axios.post(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
        chat_id: targetChatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      });
      return true;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[Telegram] failed to send message to ${targetChatId}: ${errMsg}`);
      return false;
    }
  }

  /**
   * Formats and sends top opportunities list for a specific date.
   */
  async sendTopOpportunities(
    targetChatId: string | number,
    date: string,
    limit = 10,
    minScore = 0,
    isAutomated = false,
  ): Promise<{ sent: boolean; count: number }> {
    // Check cooldown if automated
    if (isAutomated && Date.now() - this.lastAlertTime < this.cooldownMs) {
      this.logger.log(`[Telegram] automated alert skipped due to cooldown. Last sent: ${new Date(this.lastAlertTime).toISOString()}`);
      return { sent: false, count: 0 };
    }

    const opportunities = await this.opportunitiesService.findTop({
      date,
      limit,
      min_score: minScore,
    });

    if (opportunities.length === 0) {
      await this.sendMessage(
        targetChatId,
        `🔔 <b>Thông báo ProductPulse (${date})</b>\n\nKhông có cơ hội tăng trưởng doanh số nào khớp với tiêu chí ngày hôm nay.`,
      );
      return { sent: true, count: 0 };
    }

    let msg = `<b>🔥 TOP ${opportunities.length} CƠ HỘI DOANH SỐ (${date}) 🔥</b>\n\n`;

    opportunities.forEach((opp, idx) => {
      const rank = idx + 1;
      const product = opp.product_id as any;
      const name = product?.canonical_name || 'Sản phẩm';
      const rating = product?.rating || opp.metrics.rating || 0;
      const sold = product?.sold || opp.metrics.sold || 0;
      const growthSold = Math.round(opp.metrics.sold_growth_7d * 100);
      const growthReviews = Math.round(opp.metrics.review_growth_7d * 100);
      const priceStr = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
      }).format(product?.price || 0);

      msg += `${rank}. <b>${name}</b>\n`;
      msg += `⭐ Điểm: <b>${opp.score}/10</b> | Giá: <b>${priceStr}</b>\n`;
      msg += `📊 Lượt bán: <b>${sold}</b> (+${growthSold}%) | Nhận xét: (+${growthReviews}%)\n`;
      msg += `✍️ Lý do: <i>${opp.reasons.join('; ')}</i>\n`;
      if (product?.url) {
        msg += `🔗 <a href="${product.url}">Xem chi tiết trên Shopee</a>\n`;
      }
      msg += `\n`;
    });

    const sent = await this.sendMessage(targetChatId, msg);
    if (sent && isAutomated) {
      this.lastAlertTime = Date.now();
    }

    return { sent, count: opportunities.length };
  }

  /**
   * Formats and sends top rank-based opportunities for a specific date.
   */
  async sendTopRankOpportunities(
    targetChatId: string | number,
    date: string,
    limit = 10,
    isAutomated = false,
  ): Promise<{ sent: boolean; count: number }> {
    if (isAutomated && Date.now() - this.lastAlertTime < this.cooldownMs) {
      this.logger.log(`[Telegram] automated rank alert skipped due to cooldown.`);
      return { sent: false, count: 0 };
    }

    const opportunities = await this.rankTrendService.findTopOpportunities(date, limit);

    if (opportunities.length === 0) {
      await this.sendMessage(
        targetChatId,
        `🔔 <b>Cảnh Báo Xu Hướng Thứ Hạng (${date})</b>\n\nKhông có cơ hội thăng hạng nào được tìm thấy cho ngày này.`,
      );
      return { sent: true, count: 0 };
    }

    let msg = `<b>📈 TOP ${opportunities.length} CƠ HỘI THĂNG HẠNG XU HƯỚNG (${date}) 📈</b>\n\n`;

    opportunities.forEach((opp, idx) => {
      const rank = idx + 1;
      const product = opp.product_id as any;
      const name = product?.canonical_name || 'Sản phẩm';
      const score = opp.score;
      const priceStr = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
      }).format(product?.price || 0);

      msg += `${rank}. <b>${name}</b>\n`;
      msg += `⭐ Điểm: <b>${score}/10</b> | Giá: <b>${priceStr}</b>\n`;
      msg += `📈 Momentum SP: <b>${Math.round(opp.product_momentum * 100)}%</b> | Từ khóa: <b>${Math.round(opp.keyword_momentum * 100)}%</b>\n`;
      if (opp.ai_summary) {
        msg += `🤖 AI: <i>${opp.ai_summary}</i>\n`;
      }
      if (opp.content_angles && opp.content_angles.length > 0) {
        msg += `🎬 Góc quay video gợi ý:\n`;
        opp.content_angles.forEach((angle) => {
          msg += `  • ${angle}\n`;
        });
      }
      msg += `✍️ Lý do: <i>${opp.reasons.join('; ')}</i>\n`;
      if (product?.url) {
        msg += `🔗 <a href="${product.url}">Xem chi tiết trên Shopee</a>\n`;
      }
      msg += `\n`;
    });

    const sent = await this.sendMessage(targetChatId, msg);
    if (sent && isAutomated) {
      this.lastAlertTime = Date.now();
    }

    return { sent, count: opportunities.length };
  }
}
