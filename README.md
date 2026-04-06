# Personal Knowledge Agent

A RAG (Retrieval-Augmented Generation) system that ingests your markdown notes, stores them as vectors in Postgres, and answers questions with citations from your own documents.

Built as **Stage 2** of learning AI agentic systems from scratch. Introduces embeddings, vector search, and the RAG pattern — the foundation of long-term memory in AI agents.

---

## How It Works

```
INGESTION FLOW (run once, or when you add new notes)
──────────────────────────────────────────────────────
Your .md files
     ↓
Split into 500-char overlapping chunks
     ↓
OpenAI text-embedding-3-small → 1536-dimension vector per chunk
     ↓
Stored in pgvector (Postgres) with source filename + chunk index

QUERY FLOW (every question)
──────────────────────────────────────────────────────
User question (React UI)
     ↓
Embed question → same model, same vector space
     ↓
pgvector cosine similarity search → 5 most relevant chunks
     ↓
GPT-4o-mini answers using only those chunks as context
     ↓
Answer + source citations returned to React UI
```

---

## Project Structure

```
personal-knowledge-agent/
├── backend/                        # NestJS API
│   ├── src/
│   │   ├── database/
│   │   │   ├── database.module.ts  # @Global() module
│   │   │   └── database.service.ts # pg pool, schema init, vector search
│   │   ├── ingestion/
│   │   │   ├── ingestion.module.ts
│   │   │   ├── ingestion.service.ts  # chunking, embedding, storing
│   │   │   └── ingestion.controller.ts
│   │   ├── query/
│   │   │   ├── query.module.ts
│   │   │   ├── query.service.ts    # RAG core — embed, search, synthesize
│   │   │   └── query.controller.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── notes/                      # drop your .md files here
│   └── .env
│
├── frontend/                       # Vite + React
│   ├── src/
│   │   ├── components/
│   │   │   └── SourceCard.tsx
│   │   ├── types.ts
│   │   ├── api.ts
│   │   └── App.tsx
│   └── .env
│
└── docker-compose.yml              # Postgres + pgvector
```

---

## Prerequisites

- Node.js 18+
- Docker + Docker Compose
- An [OpenAI API key](https://platform.openai.com/api-keys)

---

## Setup

**1. Clone and start the database**

```bash
git clone https://github.com/your-username/personal-knowledge-agent.git
cd personal-knowledge-agent

docker-compose up -d
```

**2. Backend**

```bash
cd backend
npm install
```

Create `backend/.env`:

```
OPENAI_API_KEY=your_openai_key_here
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/knowledge_agent
```

```bash
npm run start:dev
```

The database schema and pgvector extension are created automatically on first boot.

**3. Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Usage

**1. Add your notes**

Drop any `.md` or `.txt` files into `backend/notes/`.

**2. Ingest**

Click **⚡ Ingest Notes** in the UI — or call the API directly:

```bash
curl -X POST http://localhost:3000/ingestion/ingest-all
```

Backend logs will show:
```
Ingested your-note.md → 12 chunks
```

**3. Ask questions**

Type any question in the chat. The agent answers using only your notes and cites which files it used, with similarity scores.

**Check what's been ingested:**

```bash
curl http://localhost:3000/ingestion/sources
```

---

## API Reference

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/ingestion/ingest-all` | — | Ingests all files in `backend/notes/` |
| `GET` | `/ingestion/sources` | — | Lists all ingested source files |
| `POST` | `/query/ask` | `{ "question": "..." }` | Returns answer + sources |

**Example response from `/query/ask`:**

```json
{
  "answer": "The ReAct pattern stands for Reason + Act...\n\n[Source: ai-agents-concepts.md]",
  "sources": [
    {
      "filename": "ai-agents-concepts.md",
      "excerpt": "ReAct stands for Reason + Act. It is the backbone of most production agents...",
      "similarity": 91
    }
  ]
}
```

---

## Key Concepts

| Concept | Where it lives |
|---|---|
| Text → vector | `embed()` in `ingestion.service.ts` and `query.service.ts` |
| Chunking strategy | `chunkText()` in `ingestion.service.ts` |
| Vector storage | `document_chunks` table with `vector(1536)` column |
| Cosine similarity | `<=>` operator in `database.service.ts` |
| RAG pattern | `query()` in `query.service.ts` |
| IVFFlat index | `initSchema()` in `database.service.ts` |

---

## Stack

| Layer | Technology |
|---|---|
| Backend | NestJS, TypeScript (strict) |
| Database | Postgres 16 + pgvector |
| Embeddings | OpenAI text-embedding-3-small (1536 dims) |
| LLM | OpenAI gpt-4o-mini |
| Frontend | Vite, React 18, TypeScript, Tailwind CSS, Axios |
| Infrastructure | Docker Compose |

---

## Part of a Learning Series

This project is **Stage 2** of a hands-on AI agentic systems roadmap:

| Stage | Topic | Status |
|---|---|---|
| 01 | Foundations — raw tool use loop | ✅ Done |
| 02 | Memory & State — embeddings + pgvector + RAG | ✅ This project |
| 03 | Planning & Reasoning — task decomposition | 🔜 |
| 04 | Frameworks — LangChain.js, LangGraph.js | 🔜 |
| 05 | Multi-Agent Systems — orchestration | 🔜 |
| 06 | Production — observability, evals, RAG advanced | 🔜 |

---

## License

MIT
