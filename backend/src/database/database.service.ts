import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';

export interface DocumentChunk {
  id: number;
  content: string;
  source: string;
  chunkIndex: number;
  similarity?: number;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool!: Pool;

  async onModuleInit(): Promise<void> {
    this.pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await this.initSchema();
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  // Runs on startup — creates the extension and table if they don't exist
  private async initSchema(): Promise<void> {
    await this.pool.query(`CREATE EXTENSION IF NOT EXISTS vector`);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS document_chunks (
        id          SERIAL PRIMARY KEY,
        content     TEXT NOT NULL,
        source      TEXT NOT NULL,        -- filename, e.g. "notes/react-hooks.md"
        chunk_index INTEGER NOT NULL,     -- position of this chunk in the source file
        embedding   vector(1536)          -- text-embedding-3-small outputs 1536 dimensions
      )
    `);

    // IVFFlat index — speeds up similarity search on large datasets
    // lists=100 is a good default for up to ~1M rows
    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx
      ON document_chunks
      USING ivfflat (embedding vector_cosine_ops)
      WITH (lists = 100)
    `);
  }

  async insertChunk(
    content: string,
    source: string,
    chunkIndex: number,
    embedding: number[],
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO document_chunks (content, source, chunk_index, embedding)
       VALUES ($1, $2, $3, $4)`,
      [content, source, chunkIndex, JSON.stringify(embedding)],
    );
  }

  // Cosine similarity search — returns the N most similar chunks to the query vector
  async similaritySearch(
    queryEmbedding: number[],
    limit: number = 5,
  ): Promise<DocumentChunk[]> {
    const result = await this.pool.query(
      `SELECT
         id,
         content,
         source,
         chunk_index AS "chunkIndex",
         1 - (embedding <=> $1::vector) AS similarity
       FROM document_chunks
       ORDER BY embedding <=> $1::vector
       LIMIT $2`,
      [JSON.stringify(queryEmbedding), limit],
    );

    return result.rows as DocumentChunk[];
  }
  async deleteBySource(source: string): Promise<void> {
    await this.pool.query(`DELETE FROM document_chunks WHERE source = $1`, [
      source,
    ]);
  }

  async getAllSources(): Promise<string[]> {
    const result = await this.pool.query(
      `SELECT DISTINCT source FROM document_chunks ORDER BY source`,
    );
    return result.rows.map((r: { source: string }) => r.source);
  }
}
