import { Injectable } from '@nestjs/common';
import { readdir, readFile } from 'fs/promises';
import { join, extname, basename } from 'path';
import OpenAI from 'openai';
import { DatabaseService } from '../database/database.service';

// Why chunk? Because embedding a 10,000 word doc and comparing it to
// a short question produces poor similarity. Smaller chunks = better matches.
const CHUNK_SIZE = 500; // characters per chunk
const CHUNK_OVERLAP = 50; // overlap between chunks to avoid cutting context mid-sentence

@Injectable()
export class IngestionService {
  private openai: OpenAI;

  constructor(private readonly db: DatabaseService) {
    this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  // Splits text into overlapping chunks
  private chunkText(text: string): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = start + CHUNK_SIZE;
      chunks.push(text.slice(start, end).trim());
      start += CHUNK_SIZE - CHUNK_OVERLAP;
    }

    return chunks.filter((c) => c.length > 50); // drop tiny tail chunks
  }

  // Calls OpenAI and returns an array of numbers (the vector)
  private async embed(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    return response.data[0].embedding;
  }

  async ingestFile(filePath: string): Promise<{ chunks: number }> {
    const content = await readFile(filePath, 'utf-8');
    const source = basename(filePath);
    const chunks = this.chunkText(content);

    // Clear existing chunks for this file so re-ingesting doesn't duplicate
    await this.db.deleteBySource(source);

    for (let i = 0; i < chunks.length; i++) {
      const embedding = await this.embed(chunks[i]);
      await this.db.insertChunk(chunks[i], source, i, embedding);
    }

    return { chunks: chunks.length };
  }

  async ingestDirectory(
    dirPath: string,
  ): Promise<{ files: number; chunks: number }> {
    const entries = await readdir(dirPath);
    const textFiles = entries.filter((f) =>
      ['.md', '.txt'].includes(extname(f).toLowerCase()),
    );

    let totalChunks = 0;

    for (const file of textFiles) {
      const result = await this.ingestFile(join(dirPath, file));
      totalChunks += result.chunks;
      console.log(`Ingested ${file} → ${result.chunks} chunks`);
    }

    return { files: textFiles.length, chunks: totalChunks };
  }
}
