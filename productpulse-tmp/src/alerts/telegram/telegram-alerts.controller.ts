import { Controller, Post, Body } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { DailyAlertDto } from './dto/daily-alert.dto';

@Controller('alerts/telegram')
export class TelegramAlertsController {
  constructor(private readonly telegramService: TelegramService) {}

  /**
   * POST /alerts/telegram/test
   * Sends a test connection message to the Telegram chat.
   */
  @Post('test')
  async sendTest() {
    const sent = await this.telegramService.sendMessage(
      '', // uses configured default chatId
      '🔔 <b>ProductPulse Test Connection</b>\n\nKết nối bot Telegram thành công và sẵn sàng gửi cảnh báo xu hướng!',
    );

    return {
      ok: true,
      data: {
        sent,
      },
    };
  }

  /**
   * POST /alerts/telegram/daily
   * Sends top opportunities list for a specific date.
   */
  @Post('daily')
  async sendDaily(@Body() dto: DailyAlertDto) {
    const { sent, count } = await this.telegramService.sendTopOpportunities(
      '', // uses default chatId
      dto.date,
      dto.limit,
      dto.min_score,
      true, // automated check (cooldown active)
    );

    return {
      ok: true,
      data: {
        sent,
        opportunities_sent: count,
      },
    };
  }

  /**
   * POST /alerts/telegram/rank-trends
   * Sends top rank-based opportunities list for a specific date.
   */
  @Post('rank-trends')
  async sendRankTrends(@Body() dto: DailyAlertDto) {
    const { sent, count } = await this.telegramService.sendTopRankOpportunities(
      '', // uses default chatId
      dto.date,
      dto.limit,
      true, // automated check (cooldown active)
    );

    return {
      ok: true,
      data: {
        sent,
        opportunities_sent: count,
      },
    };
  }
}
