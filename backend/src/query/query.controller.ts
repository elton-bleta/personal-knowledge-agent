import { Controller, Post, Body } from '@nestjs/common';
import { QueryService, QueryResult } from './query.service';

interface AskDto {
  question: string;
}

@Controller('query')
export class QueryController {
  constructor(private readonly queryService: QueryService) {}

  // POST /query/ask
  @Post('ask')
  async ask(@Body() dto: AskDto): Promise<QueryResult> {
    return this.queryService.query(dto.question);
  }
}
