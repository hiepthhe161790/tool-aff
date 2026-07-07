import { Controller, Get, Post, Query, Body, BadRequestException } from '@nestjs/common';
import { RankTrendService } from './rank-trend.service';

@Controller()
export class RankTrendController {
  constructor(private readonly rankTrendService: RankTrendService) {}

  /**
   * GET /trends/products/top
   * Returns top trending products based on rank-based opportunity score.
   */
  @Get('trends/products/top')
  async getTopProducts(
    @Query('date') date: string,
    @Query('limit') limit?: string,
  ) {
    if (!date) {
      throw new BadRequestException('Query parameter "date" (YYYY-MM-DD) is required');
    }
    const limitVal = limit ? parseInt(limit, 10) : 10;
    const opportunities = await this.rankTrendService.findTopOpportunities(date, limitVal);

    const data = opportunities.map((opp, idx) => {
      const product = opp.product_id as any;
      return {
        rank: idx + 1,
        product_id: product?._id?.toString() ?? opp.product_id?.toString(),
        name: product?.canonical_name ?? 'Unknown Product',
        score: opp.score,
        product_momentum: opp.product_momentum,
        keyword_momentum: opp.keyword_momentum,
        price_fit_score: opp.price_fit_score,
        rating_score: opp.rating_score,
        reasons: opp.reasons,
        labels: opp.labels,
        url: product?.url ?? '',
      };
    });

    return {
      ok: true,
      data,
    };
  }

  /**
   * GET /opportunities/rank-based/top
   * Alias of /trends/products/top matching the opportunity routing API contract.
   */
  @Get('opportunities/rank-based/top')
  async getTopRankBasedOpportunities(
    @Query('date') date: string,
    @Query('limit') limit?: string,
  ) {
    return this.getTopProducts(date, limit);
  }

  /**
   * GET /trends/keywords/top
   * Returns top keywords sorted by keyword momentum descending.
   */
  @Get('trends/keywords/top')
  async getTopKeywords(
    @Query('date') date: string,
    @Query('limit') limit?: string,
  ) {
    if (!date) {
      throw new BadRequestException('Query parameter "date" (YYYY-MM-DD) is required');
    }
    const limitVal = limit ? parseInt(limit, 10) : 10;
    const stats = await this.rankTrendService.findTopKeywords(date, limitVal);

    const data = stats.map((stat) => {
      const keyword = stat.keyword_id as any;
      return {
        keyword_id: keyword?._id?.toString() ?? stat.keyword_id?.toString(),
        keyword: keyword?.keyword ?? 'Unknown Keyword',
        platform: keyword?.platform ?? 'shopee',
        tracked_products: stat.tracked_products,
        new_products: stat.new_products,
        avg_rank_change: stat.avg_rank_change,
        top_mover_count: stat.top_mover_count,
        keyword_momentum: stat.keyword_momentum,
      };
    });

    return {
      ok: true,
      data,
    };
  }

  /**
   * POST /trends/calculate
   * Manually triggers trend computations for a specific day.
   */
  @Post('trends/calculate')
  async calculateTrends(@Body('date') date: string) {
    if (!date) {
      throw new BadRequestException('Body property "date" (YYYY-MM-DD) is required');
    }
    const result = await this.rankTrendService.calculateTrends(date);
    return {
      ok: true,
      data: result,
    };
  }
}
