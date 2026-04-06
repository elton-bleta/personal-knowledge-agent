# Vector Embeddings and pgvector

## What is an Embedding?

An embedding is a list of numbers that represents the meaning of a piece of text. Two texts that mean similar things will have vectors that point in similar directions. This is how semantic search works — you're measuring meaning, not keywords.

Example: "How do I fix a bug?" and "debugging a problem" will have similar vectors even though they share no words.

The OpenAI model text-embedding-3-small outputs 1536 numbers per input. text-embedding-3-large outputs 3072 numbers and is more accurate but costs more.

## Why pgvector?

pgvector is a Postgres extension that lets you store vectors and query them with similarity operators. If you already use Postgres, this means no new infrastructure — just an extension.

Install with: `CREATE EXTENSION IF NOT EXISTS vector`

## Vector Column

```sql
CREATE TABLE document_chunks (
  id        SERIAL PRIMARY KEY,
  content   TEXT NOT NULL,
  source    TEXT NOT NULL,
  embedding vector(1536)
);
```

The number in vector(1536) must match the output dimensions of your embedding model.

## Similarity Operators

pgvector provides three distance operators:

- `<=>` cosine distance (most common for text)
- `<->` L2 / Euclidean distance
- `<#>` inner product

For text embeddings, always use cosine distance `<=>`. It measures the angle between vectors, which corresponds to semantic similarity regardless of vector magnitude.

## Similarity Search Query

```sql
SELECT
  content,
  source,
  1 - (embedding <=> $1::vector) AS similarity
FROM document_chunks
ORDER BY embedding <=> $1::vector
LIMIT 5;
```

`1 - distance` converts cosine distance into cosine similarity. Higher similarity = more relevant.

## IVFFlat Index

Without an index, pgvector scans every row to find similar vectors. This is fine for small datasets but slow at scale.

```sql
CREATE INDEX ON document_chunks
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);
```

IVFFlat divides vectors into clusters (lists). At query time it only searches nearby clusters. This trades a small amount of accuracy for much faster queries. Use lists = 100 for up to 1 million rows.

## Chunking Strategy

Embeddings work best on small, focused chunks of text — not entire documents. A 10,000 word document embedded as one vector loses too much detail.

Recommended approach:
- Chunk size: 500 characters
- Overlap: 50 characters between chunks (prevents cutting context at chunk boundaries)
- Filter out chunks shorter than 50 characters (tail chunks with no useful content)

## RAG — Retrieval Augmented Generation

RAG is the pattern of:
1. Embedding a user question
2. Finding similar chunks from your stored documents
3. Injecting those chunks into the LLM prompt as context
4. The LLM answers using only that context

This is how you give an LLM knowledge of your private documents without fine-tuning. Fine-tuning changes the model's weights. RAG just adds relevant context at query time — cheaper, faster, and updatable without retraining.

## Re-ingestion

When you update a document, delete its old chunks and re-embed. Never append without deleting first or you'll have duplicate/stale chunks polluting your search results.

```sql
DELETE FROM document_chunks WHERE source = 'my-note.md';
```
