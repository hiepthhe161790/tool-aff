import { Controller, Get, Put, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { WatchlistService } from './watchlist.service';
import { UpdateWatchlistDto } from './dto/watchlist-config.dto';

@Controller('config')
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Get('watchlist')
  async getWatchlist() {
    const list = this.watchlistService.getAll();
    const keywords = list.map((item) => ({
      keyword: item.keyword,
      category: item.category,
      enabled: item.enabled,
      limit_per_day: item.limit_per_keyword ?? 100,
    }));
    return {
      ok: true,
      data: {
        keywords,
      },
    };
  }

  @Put('watchlist')
  @HttpCode(HttpStatus.OK)
  async updateWatchlist(@Body() dto: UpdateWatchlistDto) {
    const configs = dto.keywords.map((item) => ({
      keyword: item.keyword,
      category: item.category,
      enabled: item.enabled,
      limit_per_keyword: item.limit_per_day ?? 100,
    }));
    this.watchlistService.setWatchlist(configs);
    return {
      ok: true,
      data: {
        keywords: dto.keywords,
      },
    };
  }
}
