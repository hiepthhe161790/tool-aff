import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Opportunity, OpportunityDocument } from './schemas/opportunity.schema';
import { OpportunityStatus } from '../common/enums/opportunity-status.enum';
import { ProductLabel } from '../common/enums/product-label.enum';
import { IOpportunityMetrics } from '../common/interfaces/domain.interfaces';

export interface UpsertOpportunityDto {
  product_id: Types.ObjectId;
  date: string; // YYYY-MM-DD
  score: number;
  trend_score?: number;
  demand_score?: number;
  competition_score?: number;
  affiliate_score?: number;
  content_score?: number;
  risk_score?: number;
  metrics: IOpportunityMetrics;
  labels: ProductLabel[];
  reasons: string[];
}

export interface FindTopOpportunitiesQuery {
  date: string;
  source?: string;
  category?: string;
  limit?: number;
  min_score?: number;
}

@Injectable()
export class OpportunitiesService {
  private readonly logger = new Logger(OpportunitiesService.name);

  constructor(
    @InjectModel(Opportunity.name)
    private readonly opportunityModel: Model<OpportunityDocument>,
  ) {}

  /**
   * Upsert an opportunity record for a product + date.
   * Idempotent: scoring can re-run for the same date safely.
   */
  async upsert(
    dto: UpsertOpportunityDto,
  ): Promise<{ opportunity: OpportunityDocument; created: boolean }> {
    const result = await this.opportunityModel.findOneAndUpdate(
      { product_id: dto.product_id, date: dto.date },
      { $set: dto },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      },
    );

    const opportunity = result!;
    const created = (opportunity as any).$isNew === true;

    this.logger.debug(
      `[Opportunity] upsert product_id=${dto.product_id} date=${dto.date} score=${dto.score.toFixed(2)}`,
    );

    return { opportunity, created };
  }

  /**
   * Fetch top opportunities for a date, sorted by score descending.
   * Primary query for Telegram alerts.
   */
  async findTop(
    query: FindTopOpportunitiesQuery,
  ): Promise<OpportunityDocument[]> {
    const filter: Record<string, unknown> = { date: query.date };

    if (query.min_score !== undefined) {
      filter['score'] = { $gte: query.min_score };
    }

    const limit = Math.min(query.limit ?? 10, 100);

    return this.opportunityModel
      .find(filter)
      .sort({ score: -1 })
      .limit(limit)
      .populate('product_id')
      .exec();
  }

  /**
   * Find latest opportunity for a specific product.
   */
  async findLatestByProduct(
    productId: Types.ObjectId,
  ): Promise<OpportunityDocument | null> {
    return this.opportunityModel
      .findOne({ product_id: productId })
      .sort({ date: -1 })
      .exec();
  }

  /**
   * Mark opportunity as alerted (for cooldown logic in Phase 5).
   */
  async markAlerted(id: Types.ObjectId): Promise<void> {
    await this.opportunityModel.updateOne(
      { _id: id },
      { $set: { status: OpportunityStatus.ALERTED } },
    );
  }

  async count(filter: Record<string, unknown> = {}): Promise<number> {
    return this.opportunityModel.countDocuments(filter).exec();
  }
}
