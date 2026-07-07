import { ProductsService, UpsertProductDto } from './products.service';
import { DataSource } from '../common/enums/data-source.enum';
import { ProductStatus } from '../common/enums/product-status.enum';
import { Types } from 'mongoose';

describe('ProductsService', () => {
  let service: ProductsService;

  const mockProduct = (overrides: Partial<any> = {}) => ({
    _id: new Types.ObjectId(),
    source: DataSource.SHOPEE,
    platform_product_id: '501_1001',
    canonical_name: 'May massage dau goi mini',
    normalized_name: 'may massage dau goi mini',
    status: ProductStatus.ACTIVE,
    first_seen_at: new Date('2026-07-01T06:00:00Z'),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const mockFindOneAndUpdate = jest.fn();

  const mockModel = {
    findOneAndUpdate: mockFindOneAndUpdate,
    findById: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProductsService(mockModel as any);
  });

  const dto: UpsertProductDto = {
    source: DataSource.SHOPEE,
    platform_product_id: '501_1001',
    platform_shop_id: '501',
    canonical_name: 'May massage dau goi mini',
    normalized_name: 'may massage dau goi mini',
    shop_name: 'Khoe Moi Ngay',
    category: 'health',
    url: 'https://example.com/product/1001',
    price: 189000,
    rating: 4.7,
    review_count: 330,
    sold: 980,
    historical_sold: 2800,
    last_seen_at: new Date('2026-07-07T06:00:00Z'),
  };

  it('calls findOneAndUpdate with upsert=true', async () => {
    const fakeProduct = mockProduct();
    mockFindOneAndUpdate.mockResolvedValue(fakeProduct);

    await service.upsert(dto);

    expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
      { source: DataSource.SHOPEE, platform_product_id: '501_1001' },
      expect.objectContaining({ $set: expect.any(Object), $setOnInsert: expect.any(Object) }),
      expect.objectContaining({ upsert: true, new: true }),
    );
  });

  it('sets first_seen_at via $setOnInsert so it is not overwritten', async () => {
    const fakeProduct = mockProduct();
    mockFindOneAndUpdate.mockResolvedValue(fakeProduct);

    const firstSeen = new Date('2026-07-01T00:00:00Z');
    await service.upsert({ ...dto, first_seen_at: firstSeen });

    const callArgs = mockFindOneAndUpdate.mock.calls[0];
    const update = callArgs[1];

    expect(update.$setOnInsert.first_seen_at).toEqual(firstSeen);
    expect(update.$set).not.toHaveProperty('first_seen_at');
  });

  it('upserts the same product twice without throwing', async () => {
    const fakeProduct = mockProduct();
    mockFindOneAndUpdate.mockResolvedValue(fakeProduct);

    await service.upsert(dto);
    await service.upsert({ ...dto, review_count: 400 }); // simulate next day

    expect(mockFindOneAndUpdate).toHaveBeenCalledTimes(2);
  });
});
