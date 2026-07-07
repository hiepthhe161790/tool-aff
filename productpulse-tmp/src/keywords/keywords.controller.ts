import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { KeywordsService } from './keywords.service';
import { CreateKeywordDto } from './dto/create-keyword.dto';
import { UpdateKeywordDto } from './dto/update-keyword.dto';

@Controller('keywords')
export class KeywordsController {
  constructor(private readonly keywordsService: KeywordsService) {}

  @Post()
  async create(@Body() createKeywordDto: CreateKeywordDto) {
    const data = await this.keywordsService.create(createKeywordDto);
    return {
      ok: true,
      data,
    };
  }

  @Get()
  async findAll(
    @Query('enabled') enabled?: string,
    @Query('platform') platform?: string,
    @Query('category') category?: string,
  ) {
    let isEnabled: boolean | undefined;
    if (enabled === 'true') isEnabled = true;
    if (enabled === 'false') isEnabled = false;

    const data = await this.keywordsService.findAll({
      enabled: isEnabled,
      platform,
      category,
    });
    return {
      ok: true,
      data,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const data = await this.keywordsService.findOne(id);
    return {
      ok: true,
      data,
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateKeywordDto: UpdateKeywordDto,
  ) {
    const data = await this.keywordsService.update(id, updateKeywordDto);
    return {
      ok: true,
      data,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const data = await this.keywordsService.remove(id);
    return {
      ok: true,
      data,
    };
  }
}
