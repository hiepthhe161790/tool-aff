import { Controller, Get, Query } from '@nestjs/common';
import { RankSnapshotsService } from './rank-snapshots.service';

@Controller('rank-snapshots')
export class RankSnapshotsController {
  constructor(private readonly rankSnapshotsService: RankSnapshotsService) {}

  @Get()
  async find(
    @Query('product_id') productId?: string,
    @Query('keyword_id') keywordId?: string,
    @Query('date') date?: string,
    @Query('platform') platform?: string,
  ) {
    const data = await this.rankSnapshotsService.find({
      product_id: productId,
      keyword_id: keywordId,
      date,
      platform,
    });

    return {
      ok: true,
      data,
    };
  }
}
