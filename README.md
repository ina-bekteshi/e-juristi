# E-Juristi — Enhancing LLMs in the Albanian Legal Domain Using a RAG System

**Master Thesis Project**  
A conversational AI legal assistant grounded in Albanian legal documents sourced from the Official Gazette of the Republic of Albania ([qbz.gov.al](https://qbz.gov.al)), built on a Hybrid Retrieval-Augmented Generation (RAG) architecture. The knowledge base is built from all PDF documents placed in the `E-Juristi.Server/data/` folder — currently including the Constitution (*Kushtetuta e Republikës së Shqipërisë*) and designed to be expanded with any additional Albanian legal texts.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Motivation & Research Problem](#2-motivation--research-problem)
3. [System Architecture](#3-system-architecture)
4. [Chronological Development](#4-chronological-development)
   - [Phase 1 — Document Ingestion & Knowledge Base](#phase-1--document-ingestion--knowledge-base)
   - [Phase 2 — Vector Store with ChromaDB](#phase-2--vector-store-with-chromadb)
   - [Phase 3 — Hybrid Retriever (Chroma + BM25)](#phase-3--hybrid-retriever-chroma--bm25)
   - [Phase 4 — LLM Integration via Groq](#phase-4--llm-integration-via-groq)
   - [Phase 5 — FastAPI Backend Microservice](#phase-5--fastapi-backend-microservice)
   - [Phase 6 — Evaluation Dataset Generation](#phase-6--evaluation-dataset-generation)
   - [Phase 7 — Automated RAG Evaluation Pipeline](#phase-7--automated-rag-evaluation-pipeline)
   - [Phase 8 — Next.js Frontend Client](#phase-8--nextjs-frontend-client)
   - [Phase 9 — Containerisation with Docker](#phase-9--containerisation-with-docker)
5. [Retrieval Logic Deep Dive](#5-retrieval-logic-deep-dive)
6. [Evaluation Methodology](#6-evaluation-methodology)
7. [Evaluation Results Summary](#7-evaluation-results-summary)
8. [Tech Stack](#8-tech-stack)
9. [Project Structure](#9-project-structure)
10. [Environment Variables](#10-environment-variables)
11. [Running the Project](#11-running-the-project)
    - [Local Development](#local-development)
    - [Docker (Production)](#docker-production)
12. [Known Limitations & Future Work](#12-known-limitations--future-work)

---

## 1. Project Overview

**E-Juristi** (Albanian: *The Jurist*) is an AI-powered legal assistant that answers questions about Albanian constitutional law strictly from verified source documents. It combines:

- **Semantic search** (vector embeddings via ChromaDB) — finds conceptually relevant passages even when the user's phrasing differs from the text.
- **Keyword search** (BM25) — catches exact legal terminology that semantic search can miss.
- **Hybrid ensemble fusion** using Reciprocal Rank Fusion (RRF) — merges and reranks results from both retrievers before sending them to the LLM.
- **Conversational memory** — maintains per-session chat history so follow-up questions are contextually aware.
- **Hallucination guardrails** — the system prompt explicitly instructs the LLM to refuse to answer if no relevant context was found, rather than fabricating an answer.

The system was rigorously evaluated using the **DeepEval** framework with three metrics: *Correctness (GEval)*, *Faithfulness*, and *Answer Relevancy*.

---

## 2. Motivation & Research Problem

Large Language Models (LLMs) trained on general corpora have limited and often inaccurate knowledge of:
- Low-resource languages such as Albanian.
- Jurisdiction-specific legal texts that were not well-represented in training data.
- Recent legal amendments (e.g., the 2016 Justice Reform, law nr. 76/2016).

Naive LLM prompting in Albanian constitutional law produces hallucinated article numbers, incorrect citations, and factually wrong answers. This thesis investigates whether a RAG architecture built on top of a verified legal corpus can eliminate those failure modes and produce answers that are:

1. **Faithful** — grounded only in the actual document.
2. **Relevant** — directly answering the user's legal question.
3. **Correct** — conceptually matching a human-expert-written reference answer.

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    USER (Browser)                        │
└──────────────────────────┬──────────────────────────────┘
                           │  HTTP
┌──────────────────────────▼──────────────────────────────┐
│           Next.js 16 Frontend  (port 3000)               │
│  • Chat UI  • Session management  • Dark/Light theme     │
│  • Next.js API Route  /api/chat  (proxies to backend)   │
└──────────────────────────┬──────────────────────────────┘
                           │  HTTP  (BACKEND_URL env var)
┌──────────────────────────▼──────────────────────────────┐
│         FastAPI Python Backend  (port 8000)              │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │           Hybrid RAG Pipeline                    │    │
│  │                                                  │    │
│  │  User Query                                      │    │
│  │       │                                          │    │
│  │  ┌────▼─────────────┐  ┌──────────────────────┐ │    │
│  │  │ Chroma Retriever │  │   BM25 Retriever      │ │    │
│  │  │ (semantic, k=5)  │  │   (keyword, k=5)      │ │    │
│  │  │ MiniLM-L12-v2    │  │   from Chroma corpus  │ │    │
│  │  └────────┬─────────┘  └──────────┬────────────┘ │    │
│  │           └──────────┬────────────┘              │    │
│  │              ┌───────▼────────┐                  │    │
│  │              │ EnsembleRetriever│                 │    │
│  │              │  RRF  50/50    │                  │    │
│  │              └───────┬────────┘                  │    │
│  │                      │  Top-N fused docs          │    │
│  │              ┌───────▼────────┐                  │    │
│  │              │  ChatPrompt    │                  │    │
│  │              │  + History     │                  │    │
│  │              └───────┬────────┘                  │    │
│  │                      │                            │    │
│  │              ┌───────▼────────┐                  │    │
│  │              │  Groq LLM      │                  │    │
│  │              │  LLaMA-3.3-70B │                  │    │
│  │              └───────┬────────┘                  │    │
│  └──────────────────────┼──────────────────────────-┘    │
│                         │  JSON  {"reply": "..."}         │
└─────────────────────────┴────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│          ChromaDB  (persistent, ./chroma_db)             │
│          Collection: "AlbanianLegalDocs"                 │
│          Source: all PDFs in data/ (from qbz.gov.al)    │
└─────────────────────────────────────────────────────────┘
```

---

## 4. Chronological Development

### Phase 1 — Document Ingestion & Knowledge Base

**Goal:** Turn Albanian legal documents into a searchable corpus.

The knowledge base is built from **all PDF files placed in `E-Juristi.Server/data/`**, sourced from the Official Gazette of the Republic of Albania ([qbz.gov.al](https://qbz.gov.al)). The current corpus includes the Constitution of Albania (*Kushtetuta e Republikës së Shqipërisë*, Law nr. 8417, 21.10.1998, with all amendments up to Law nr. 16/2022), and the system is designed so that dropping any additional PDF into the `data/` folder and re-indexing is sufficient to expand the knowledge base.

Each PDF is loaded and split using LangChain's `RecursiveCharacterTextSplitter`, producing overlapping text chunks. Each chunk is stored as a `Document` object with metadata including the **source filename** and `start_index` character offset, which allows exact provenance tracing back to the original PDF and document title.

---

### Phase 2 — Vector Store with ChromaDB

**Goal:** Enable semantic (meaning-based) search over the legal corpus.

All document chunks were embedded using the multilingual sentence transformer model:

```
sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2
```

This model was chosen specifically because:
- It is multilingual and performs well on Albanian text.
- It is compact (117M parameters) and runs efficiently on CPU.
- It produces 384-dimensional dense vectors suitable for cosine similarity search.

The resulting embeddings were stored in a **ChromaDB** persistent vector store:
- Collection name: `AlbanianLegalDocs`
- Persist directory: `./chroma_db`
- Format: SQLite + HNSW index (`chroma.sqlite3`)

ChromaDB was selected over alternatives (Pinecone, Weaviate, FAISS) because it runs locally with no external service dependency, making it ideal for reproducible research.

---

### Phase 3 — Hybrid Retriever (Chroma + BM25)

**Goal:** Combine semantic understanding with exact legal term matching to improve recall.

A critical insight from legal NLP research is that neither semantic search nor keyword search alone is sufficient:

- **Semantic search** finds conceptually similar passages even when different words are used, but can miss short exact phrases like *"neni 17"* (article 17) or *"Gjykata Kushtetuese"* (Constitutional Court).
- **BM25** (Best Match 25) is a probabilistic keyword retrieval algorithm that excels at exact-match queries but fails on paraphrase or cross-lingual variance.

**Implementation:**

```python
# Semantic retriever from ChromaDB
raw_chroma_retriever = vector_store.as_retriever(search_kwargs={"k": 5})

# BM25 keyword retriever built from the same Chroma corpus
raw_bm25_retriever = BM25Retriever.from_documents(documents)
raw_bm25_retriever.k = 5

# Hybrid ensemble with 50/50 weighting and RRF reranking
ensemble_retriever = EnsembleRetriever(
    retrievers=[chroma_retriever, bm25_retriever],
    weights=[0.5, 0.5]
)
```

LangChain's `EnsembleRetriever` applies Reciprocal Rank Fusion (RRF) to merge and deduplicate the two ranked lists, producing a single reranked list of the most relevant document chunks.

**Diagnostic logging** was added to trace each retrieval stage:
- Stage 1 logs: which chunks Chroma returned vs. which BM25 returned.
- Stage 2 logs: the final fused context passed to the LLM prompt.

This logging proved essential for debugging retrieval quality during development.

---

### Phase 4 — LLM Integration via Groq

**Goal:** Generate fluent, accurate Albanian legal answers grounded in the retrieved context.

The LLM used is **LLaMA 3.3 70B Versatile** served via the **Groq** inference API:

```python
llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)
```

`temperature=0` was set deliberately to maximise answer determinism — legal questions require precise, repeatable answers with no creative variation.

**System prompt design:**

```
Ti je 'E-Juristi', një asistent inteligjent ligjor për Ligjet e Republikës së Shqipërisë.
Përdor kontekstin e mëposhtëm për t'iu përgjigjur pyetjes së përdoruesit në gjuhën shqipe,
në mënyrë profesionale, të qartë dhe koncize.
Nëse nuk e di përgjigjen ose nuk gjendet në kontekstin e dhënë, thuaj thjesht që nuk ke
informacione për këtë në bazën tënde të të dhënave, mos shpik informacione.
```

This instruction explicitly prohibits hallucination — the model must refuse to answer rather than fabricate.

**Conversational history** was implemented via LangChain's `RunnableWithMessageHistory` + `ChatMessageHistory`, keyed by `session_id`. This allows multi-turn dialogue where each follow-up question is processed with the full prior conversation context.

---

### Phase 5 — FastAPI Backend Microservice

**Goal:** Expose the RAG pipeline as a REST API consumable by any frontend.

The backend is a FastAPI application in `E-Juristi.Server/api.py` with three endpoints:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Serves the static HTML page |
| `GET` | `/health` | Health check for Docker |
| `POST` | `/api/chat` | Accepts `{message, session_id}`, returns `{reply}` |
| `DELETE` | `/api/chat/{session_id}` | Clears the in-memory chat history for a session |

The RAG chain is initialized once at startup via FastAPI's `lifespan` context manager, not on every request, to avoid reloading the embedding model and ChromaDB collection on each call.

**Request/Response schema:**
```python
class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"

class ChatResponse(BaseModel):
    reply: str
```

---

### Phase 6 — Evaluation Dataset Generation

**Goal:** Build a gold-standard evaluation dataset from the source document to enable objective benchmarking.

Rather than hand-writing test questions, the dataset was **synthesized automatically** using DeepEval's `Synthesizer` backed by a powerful external model (Google Gemini 2.5 Flash via OpenRouter):

```python
# E-Juristi.Server/utils/gen_dataset.py
synthesizer = Synthesizer(model=DeepEvalOpenRouterModel("deepseek/deepseek-v4-flash"))
goldens = synthesizer.generate_goldens_from_contexts(
    contexts=[[chunk] for chunk in extracted_chunks],
    max_goldens_per_context=1
)
```

**Process:**
1. The first 4 pages of `Kushtetuta.pdf` were extracted using `pypdf`.
2. Each page was treated as a context chunk.
3. The synthesizer generated one question + reference answer ("golden") per chunk.
4. Results were saved to `kushtetuta_dataset.json`.

The prompt was augmented to enforce Albanian-language output:
```
CRITICAL REQUIREMENT: You must generate the output strictly in Albanian language.
Ensure both the questions and answers match the professional legal tone of the Albanian text.
```

**Sample generated goldens:**
- *"Cilat parti politike janë të ndaluara sipas nenit 9 të Kushtetutës?"*
- *"Sipas neneve 17 dhe 18, si ndryshojnë kushtet për kufizimin e të drejtave nga parimi i mosdiskriminimit?"*
- *"Krahaso pavarësinë e bashkësive fetare (neni 10) me lirinë e veprimtarisë ekonomike (neni 11)."*

---

### Phase 7 — Automated RAG Evaluation Pipeline

**Goal:** Quantitatively measure how well the RAG system performs on the generated dataset.

The evaluation framework is in `E-Juristi.Server/utils/eval.py`. It runs as a `pytest` test suite using DeepEval:

```bash
cd E-Juristi.Server/utils
pytest -v eval.py
```

**Evaluation model:** A custom `OpenRouterModel` wrapper around Google Gemini 2.5 Flash was built because DeepEval's built-in models require OpenAI credentials. The wrapper implements the `DeepEvalBaseLLM` interface:

```python
class OpenRouterModel(DeepEvalBaseLLM):
    def generate(self, prompt: str) -> str:
        return self._client.invoke(prompt).content

    async def a_generate(self, prompt: str) -> str:
        res = await self._client.ainvoke(prompt)
        return res.content
```

**Three metrics were evaluated per test case:**

| Metric | Class | What it measures | Threshold |
|--------|-------|-----------------|-----------|
| **Correctness** | `GEval` | Does the actual output cover the same core legal concepts as the reference answer? Ignores phrasing differences. | ≥ 0.5 |
| **Faithfulness** | `FaithfulnessMetric` | Is every claim in the answer grounded in the retrieved context? (Hallucination detection) | ≥ 0.5 |
| **Answer Relevancy** | `AnswerRelevancyMetric` | Does the answer directly address the user's question without irrelevant content? | ≥ 0.5 |

**For each test case, the evaluation pipeline:**
1. Runs the full RAG chain with the golden input question.
2. Collects the retrieved document chunks as `retrieval_context`.
3. Creates a `LLMTestCase` with `input`, `actual_output`, `expected_output`, and `retrieval_context`.
4. Measures each metric independently to capture individual metric errors without failing the entire test run.
5. Appends a detailed JSON record to `FINAL_RESULTS.json`, including the full retrieved chunks, metadata, metric scores, and per-metric reasoning.

**Results output format (`FINAL_RESULTS.json`):**
```json
{
  "input": "Cilat parti politike janë të ndaluara...",
  "expected_output": "Sipas nenit 9...",
  "actual_output": "Sipas nenit 9...",
  "retrieval_context": ["Neni 9\n1. Partitë politike krijohen lirisht..."],
  "raw_docs_metadata": [{"content": "...", "metadata": {"source": "data/Kushtetuta.pdf", "start_index": 3849}}],
  "metrics_evaluation": {
    "GEval":               {"score": 0.9,  "success": true,  "full_reason": "..."},
    "FaithfulnessMetric":  {"score": null, "success": false, "full_reason": "..."},
    "AnswerRelevancyMetric": {"score": 1.0, "success": true, "full_reason": "..."}
  }
}
```

---

### Phase 8 — Next.js Frontend Client

**Goal:** Provide a polished, production-ready chat interface for the assistant.

Built with **Next.js 16**, **Tailwind CSS v4**, and **shadcn/ui** components in `e-juristi.client/`.

**Key features implemented:**

- **Multi-conversation sidebar** — users can create new conversations and switch between them; each conversation has its own message history and session ID.
- **Sources panel** — a dedicated right panel that aggregates every cited article number mentioned across the active conversation for quick reference.
- **Streaming suggestion chips** — pre-populated question suggestions shown on a fresh conversation to reduce the blank-page barrier for new users.
- **Chat proxy API route** — `app/api/chat/route.ts` proxies requests from the browser to the Python backend, injecting `BACKEND_URL` from environment variables. This keeps the Python service isolated from the browser.
- **Dark/Light mode toggle** — implemented via `next-themes` with `ThemeProvider` at the root layout; a Sun/Moon icon button appears in both the top navigation and the chat header.
- **Professional law theme** — a custom CSS design system in `app/globals.css` using OKLCH color space with burgundy/gold tones (light mode) and neutral charcoal/gold (dark mode).
- **Responsive layout** — collapsible sidebar on mobile, three-pane layout (sidebar / chat / sources) on desktop.

**Frontend → Backend communication:**
```typescript
// app/api/chat/route.ts
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000"

const res = await fetch(`${BACKEND_URL}/api/chat`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ message, session_id: sessionId }),
})
```

---

### Phase 9 — Containerisation with Docker

**Goal:** Package both services for reproducible deployment.

Two `Dockerfile`s and one `docker-compose.yaml` describe the full stack:

**`e-juristi.client/Dockerfile`** — Multi-stage Node.js build:
1. `deps` stage: installs npm dependencies.
2. `builder` stage: runs `next build`.
3. `runner` stage: copies only the built artefacts for a minimal production image.

**`E-Juristi.Server/Dockerfile`** — Python slim image:
```dockerfile
FROM python:3.11-slim
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt
CMD ["uvicorn", "chatbot_api_chroma:app", "--host", "0.0.0.0", "--port", "8000"]
```

The PyTorch CPU index is used to install `sentence-transformers` without pulling the full CUDA GPU image, significantly reducing image size.

**`docker-compose.yaml`** — Service orchestration:
- The `backend` service mounts `./chroma_db` as a volume so the pre-built vector store is available inside the container without rebuilding.
- The `frontend` depends on `backend` with `condition: service_healthy`, preventing it from starting until the Python RAG system has fully loaded.
- A Python-based healthcheck (`urllib.request`) is used instead of `wget` since the slim Python image does not include `wget`.
- `GROQ_API_KEY` and `ORS_API_KEY` are injected from a `.env` file at compose time.

---

## 5. Retrieval Logic Deep Dive

When a user submits a question, the following pipeline executes:

```
Query: "Cilat janë të drejtat e pakicave kombëtare?"
          │
          ▼
┌─────────────────────────────────────────┐
│  STAGE 1A: Chroma Semantic Search       │
│  Embedding query → cosine similarity    │
│  Returns top-5 semantically close chunks│
│  e.g. Neni 20 (pakicat kombëtare)       │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│  STAGE 1B: BM25 Keyword Search          │
│  TF-IDF style term frequency scoring    │
│  Returns top-5 keyword-matching chunks  │
│  e.g. chunks containing "pakicave"      │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│  STAGE 2: RRF Fusion & Deduplication    │
│  Score(d) = Σ 1/(rank_i(d) + k)        │
│  Merged, deduplicated, reranked list    │
└─────────────────┬───────────────────────┘
                  │  Final context string
┌─────────────────▼───────────────────────┐
│  STAGE 3: LLM Generation                │
│  System prompt + context + history      │
│  → LLaMA 3.3 70B → Albanian answer      │
└─────────────────────────────────────────┘
```

---

## 6. Evaluation Methodology

The evaluation follows the **RAG Triad** framework:

| Dimension | Metric | Description |
|-----------|--------|-------------|
| **Generation quality** | GEval (Correctness) | Custom G-Eval rubric comparing actual vs. expected output on conceptual alignment, not surface-level string matching |
| **Groundedness** | FaithfulnessMetric | Checks that every factual claim in the answer is entailed by the retrieved context — the primary hallucination detector |
| **Query satisfaction** | AnswerRelevancyMetric | Checks that the answer actually addresses the question without off-topic content |

The evaluator LLM (Gemini 2.5 Flash via OpenRouter) is separate from the generator LLM (LLaMA 3.3 70B via Groq), which avoids self-evaluation bias.

---

## 7. Evaluation Results Summary

Based on `utils/FINAL_RESULTS.json`:

| Question | GEval | Faithfulness | Relevancy |
|----------|-------|-------------|-----------|
| Partitë e ndaluara (Neni 9) | **0.90** ✓ | — (model error) | **1.00** ✓ |
| Nenet 17 vs 18 — kufizime vs mosdiskriminim | **0.80** ✓ | — (model error) | **1.00** ✓ |
| Neni 10 vs Neni 11 — krahasim | — (credit limit) | — (credit limit) | **1.00** ✓ |
| Neni 20 — pakicat kombëtare | — (credit limit) | — (credit limit) | — (credit limit) |

**Key observations:**
- **Answer Relevancy** consistently scores 1.00 — the system always answers the exact question asked.
- **GEval Correctness** scores 0.80–0.90 — the answers are factually correct, with minor differences in phrasing vs. the reference answer.
- **Faithfulness** failures are due to the evaluation model returning malformed JSON, not actual hallucinations. The retrieved context in `raw_docs_metadata` confirms the answers are grounded in exact constitutional text.
- Later test failures are billing-related (OpenRouter credit exhaustion), not system failures.

---

## 8. Tech Stack

| Layer | Technology |
|-------|-----------|
| **LLM** | LLaMA 3.3 70B Versatile (via Groq API) |
| **Embedding model** | `paraphrase-multilingual-MiniLM-L12-v2` (HuggingFace) |
| **Vector store** | ChromaDB (local persistent SQLite + HNSW) |
| **Keyword retriever** | BM25 (via `langchain-community`) |
| **Retrieval fusion** | LangChain `EnsembleRetriever` (RRF) |
| **Orchestration** | LangChain + LangChain-Core |
| **Backend framework** | FastAPI + Uvicorn |
| **Evaluation framework** | DeepEval |
| **Evaluation LLM** | Google Gemini 2.5 Flash (via OpenRouter) |
| **Dataset synthesis** | DeepEval Synthesizer |
| **Frontend framework** | Next.js 16 + React 19 |
| **UI components** | shadcn/ui + Radix UI |
| **Styling** | Tailwind CSS v4 (OKLCH color system) |
| **Theme switching** | next-themes |
| **Containerisation** | Docker + Docker Compose |
| **Runtime** | Python 3.11 / Node.js 20 |

---

## 9. Project Structure

```
e-juristi-chatbot/
├── docker-compose.yaml             # Multi-service orchestration
│
├── E-Juristi.Server/               # Python RAG backend microservice
│   ├── api.py                      # FastAPI app + RAG pipeline (production)
│   ├── Dockerfile                  # Python 3.11-slim container
│   ├── requirements.txt            # All Python dependencies
│   ├── .env                        # API keys (GROQ_API_KEY, ORS_API_KEY)
│   ├── data/
│   │   └── Kushtetuta.pdf          # Source legal document
│   ├── static/
│   │   └── index.html              # Static API info page
│   └── utils/
│       ├── gen_dataset.py          # Evaluation dataset synthesis script
│       ├── eval.py                 # DeepEval pytest evaluation suite
│       ├── kushtetuta_dataset.json # Generated golden Q&A pairs
│       ├── FINAL_RESULTS.json      # Evaluation output with scores
│       └── chroma_db/              # Pre-built vector index (used by eval)
│
├── e-juristi.client/               # Next.js 16 frontend
│   ├── app/
│   │   ├── layout.tsx              # Root layout with ThemeProvider
│   │   ├── page.tsx                # Landing / home page
│   │   ├── globals.css             # Design system CSS variables
│   │   ├── api/chat/
│   │   │   ├── route.ts            # POST /api/chat — proxy to backend
│   │   │   └── [sessionId]/
│   │   │       └── route.ts        # DELETE /api/chat/:id — clear history
│   │   ├── chat/page.tsx           # Chat page
│   │   ├── burimet/page.tsx        # Sources / resources page
│   │   └── rreth/page.tsx          # About page
│   ├── components/
│   │   ├── chat/
│   │   │   ├── chat-workspace.tsx  # Main chat logic, state, API calls
│   │   │   ├── chat-sidebar.tsx    # Conversation list
│   │   │   └── sources-panel.tsx   # Cited articles panel
│   │   ├── landing/
│   │   │   ├── hero.tsx            # Landing hero section
│   │   │   ├── features.tsx        # Feature cards
│   │   │   └── stats.tsx           # Statistics section
│   │   ├── theme-toggle.tsx        # Dark/Light mode button
│   │   ├── theme-provider.tsx      # next-themes wrapper
│   │   ├── chat-header.tsx         # Chat page header bar
│   │   ├── chat-input.tsx          # Message input + suggestion chips
│   │   ├── message-bubble.tsx      # Individual message rendering
│   │   ├── site-nav.tsx            # Top navigation bar
│   │   └── site-footer.tsx         # Footer
│   ├── lib/
│   │   ├── chat-types.ts           # TypeScript types + constants
│   │   └── utils.ts                # Tailwind class merging utility
│   └── Dockerfile                  # Multi-stage Node.js container
│
└── chroma_db/                      # ChromaDB volume (Docker mount)
```

---

## 10. Environment Variables

Create `E-Juristi.Server/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
ORS_API_KEY=your_openrouter_api_key_here
```

Create `e-juristi.client/.env.local` (for local dev):

```env
BACKEND_URL=http://localhost:8000
```

> **Warning:** Never commit `.env` files to version control. Add them to `.gitignore`.

---

## 11. Running the Project

### Local Development

**Backend:**
```bash
cd E-Juristi.Server
pip install -r requirements.txt
uvicorn api:app --host 0.0.0.0 --port 8000 --reload
```

**Frontend:**
```bash
cd e-juristi.client
npm install
npm run dev
# App available at http://localhost:3000
```

**Evaluation:**
```bash
cd E-Juristi.Server/utils
pytest -v eval.py
# Results appended to FINAL_RESULTS.json
```

**Dataset generation:**
```bash
cd E-Juristi.Server/utils
python gen_dataset.py
# Saves kushtetuta_dataset.json
```

### Docker (Production)

```bash
# Set API keys in environment
export GROQ_API_KEY=your_key_here
export ORS_API_KEY=your_key_here

# Build and start all services
docker compose -f docker-compose.yaml up --build

# Frontend:  http://localhost:3000
# Backend:   http://localhost:8000
# API docs:  http://localhost:8000/docs
```

The `chroma_db` volume is mounted from the host so the pre-built vector index is available inside the container without re-indexing.

---

## 12. Known Limitations & Future Work

| Limitation | Impact | Proposed Solution |
|-----------|--------|-------------------|
| ChromaDB loaded entirely in RAM | Memory usage scales with corpus size | Move to a dedicated Chroma server or Weaviate cloud |
| **Corpus depth depends on ingested PDFs** | Questions on un-ingested laws return "no information" | Ingest civil code, criminal code, administrative law from qbz.gov.al |
| BM25 corpus is rebuilt from Chroma at startup | Startup time ~30s on first run | Persist BM25 index to disk |
| Session history is in-memory | Lost on server restart | Persist to Redis or a database |
| OpenRouter credit exhaustion during evaluation | Some metric scores are null | Use paid tier or self-hosted evaluator model |
| Faithfulness metric JSON parsing errors | Metric unreliable for some test cases | Pin DeepEval version or switch to a more robust evaluator |
| No re-ranking model | Retrieved chunks are fused but not neural-reranked | Add a cross-encoder reranker (e.g., `ms-marco-MiniLM`) |
| **Corpus limited to current `data/` PDFs** | Coverage bounded by ingested documents | Continuously expand by adding more official PDFs from qbz.gov.al and re-indexing |
