import { Controller, Get, Query } from '@nestjs/common';
import { BriefQueryDto } from './brief-query.dto';
import { BriefResponse, BriefService } from './brief.service';

@Controller('brief')
export class BriefController {
  constructor(private readonly brief: BriefService) {}

  @Get()
  getBrief(@Query() { date }: BriefQueryDto): Promise<BriefResponse> {
    return this.brief.getBrief(date);
  }
}
