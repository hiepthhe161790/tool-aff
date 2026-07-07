import { Controller, Get, Query } from '@nestjs/common';
import { OpportunitiesService } from './opportunities.service';
import { GetTopOpportunitiesDto } from './dto/get-top-opportunities.dto';

@Controller('opportunities')
export class OpportunitiesController {
  constructor(private readonly opportunitiesService: OpportunitiesService) {}

  /**
   * GET /opportunities/top
   * Returns sorted leaderboard of high potential products for a date.
   * Matches the structure of the API contract in docs/07-api-contract.md.
   */
  @Get('top')
  async getTop(@Query() query: GetTopOpportunitiesDto) {
    const opportunities = await this.opportunitiesService.findTop(query);

    const data = opportunities.map((opp, idx) => {
      const product = opp.product_id as any; // populated product document
      return {
        rank: idx + 1,
        product_id: product?._id?.toString() ?? opp.product_id?.toString(),
        name: product?.canonical_name ?? 'Unknown Product',
        score: opp.score,
        trend_score: opp.trend_score,
        competition_score: opp.competition_score,
        metrics: {
          sold_growth_7d: opp.metrics.sold_growth_7d,
          review_growth_7d: opp.metrics.review_growth_7d,
          rating: product?.rating ?? 0,
          review_count: product?.review_count ?? 0,
          sold: product?.sold ?? 0,
        },
        labels: opp.labels,
        reasons: opp.reasons,
        url: product?.url ?? '',
      };
    });

    return {
      ok: true,
      data,
    };
  }
}
