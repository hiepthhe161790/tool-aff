import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TrendSignal, TrendSignalDocument } from './schemas/trend-signal.schema';

@Injectable()
export class TrendSignalsService {
  constructor(
    @InjectModel(TrendSignal.name)
    private readonly trendSignalModel: Model<TrendSignalDocument>,
  ) {}

  async upsert(data: Partial<TrendSignal>): Promise<TrendSignal> {
    const { product_id, source, date } = data;
    if (!product_id || !source || !date) {
      throw new Error('product_id, source, and date are required for TrendSignal upsert');
    }

    const prodId = new Types.ObjectId(product_id);

    return this.trendSignalModel
      .findOneAndUpdate(
        { product_id: prodId, source, date },
        { ...data, product_id: prodId },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();
  }

  async findLatestByProduct(productId: Types.ObjectId | string): Promise<TrendSignal | null> {
    return this.trendSignalModel
      .findOne({ product_id: new Types.ObjectId(productId) })
      .sort({ date: -1 })
      .exec();
  }
}
