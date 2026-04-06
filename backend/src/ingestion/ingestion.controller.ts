import { Controller, Post, Get, Body } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { DatabaseService } from '../database/database.service';
import { join } from 'path';

@Controller('ingestion')
export class IngestionController {
  constructor(
    private readonly ingestionService: IngestionService,
    private readonly db: DatabaseService,
  ) {}

  // POST /ingestion/ingest-all
  // Ingests everything in the backend/notes/ folder
  @Post('ingest-all')
  async ingestAll(): Promise<{ files: number; chunks: number }> {
    const notesDir = join(process.cwd(), 'notes');
    return this.ingestionService.ingestDirectory(notesDir);
  }

  // GET /ingestion/sources
  // Lists all ingested source files
  @Get('sources')
  async getSources(): Promise<{ sources: string[] }> {
    const sources = await this.db.getAllSources();
    return { sources };
  }
}
