import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { DatabaseService, DocumentChunk } from '../database/database.service';

export interface QueryResult {
  answer: string;
  sources: Array<{
    filename: string;
    excerpt: string;
    similarity: number;
  }>;
}

@Injectable()
export class QueryService {
  private openai: OpenAI;

  constructor(private readonly db: DatabaseService) {
    this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  private async embed(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    return response.data[0].embedding;
  }

  async query(question: string): Promise<QueryResult> {
    // Step 1 — embed the question using the same model used for ingestion
    const questionEmbedding = await this.embed(question);

    // Step 2 — find the 5 most similar chunks in pgvector
    const relevantChunks: DocumentChunk[] = await this.db.similaritySearch(
      questionEmbedding,
      5,
    );

    if (relevantChunks.length === 0) {
      return {
        answer: 'No relevant documents found. Try ingesting some notes first.',
        sources: [],
      };
    }

    // Step 3 — build a context block from the retrieved chunks
    const context = relevantChunks
      .map((chunk, i) => `[${i + 1}] Source: ${chunk.source}\n${chunk.content}`)
      .join('\n\n---\n\n');

    // Step 4 — ask GPT to answer using ONLY the provided context
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 1024,
      messages: [
        {
          role: 'system',
          content: `You are a knowledge assistant. Answer questions using ONLY the context provided below.
If the answer isn't in the context, say "I don't have information about that in your notes."
Always cite which source(s) you used at the end, using the format: [Source: filename]
Be concise and direct.`,
        },
        {
          role: 'user',
          content: `Context from your notes:\n\n${context}\n\nQuestion: ${question}`,
        },
      ],
    });

    const answer =
      response.choices[0].message.content ?? 'No answer generated.';

    // Step 5 — return answer + source metadata for the UI to display
    return {
      answer,
      sources: relevantChunks.map((chunk) => ({
        filename: chunk.source,
        excerpt: chunk.content.slice(0, 150) + '...',
        similarity: Math.round((chunk.similarity ?? 0) * 100),
      })),
    };
  }
}
