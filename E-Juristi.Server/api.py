import os
import sys
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv
import uvicorn

# Force unbuffered streaming outputs for instant console logs in Docker
sys.stdout.reconfigure(line_buffering=True)
sys.stderr.reconfigure(line_buffering=True)
os.environ["PYTHONUNBUFFERED"] = "1"
os.environ["ANONYMOUS_TELEMETRY"] = "False"

# RAG Imports
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from langchain_community.retrievers.bm25 import BM25Retriever
from langchain.retrievers.ensemble import EnsembleRetriever
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableLambda  # <-- Added to wrap retrievers
from langchain_core.runnables.history import RunnableWithMessageHistory
from langchain_community.chat_message_histories import ChatMessageHistory
from langchain_core.documents import Document

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("E-Juristi-RAG")

load_dotenv()

# -- RAG Setup --
rag_chain_with_history = None
session_store: dict = {}

def get_session_history(session_id: str) -> ChatMessageHistory:
    if session_id not in session_store:
        session_store[session_id] = ChatMessageHistory()
    return session_store[session_id]

# --- New Multi-Stage Deep Logging Handlers ---

def log_chroma_results(docs):
    print("\n" + "┈"*40 + "\n📥 [STAGE 1] RAW CHROMA VECTOR RETRIEVAL", flush=True)
    print(f"Chroma returned {len(docs)} conceptual chunks.", flush=True)
    for i, d in enumerate(docs, 1):
        source = d.metadata.get("source", "Unknown")
        print(f"  -> Chroma Match #{i} | Origin: {source} | Snippet: {d.page_content[:70].strip()}...", flush=True)
    print("┈"*40, flush=True)
    return docs

def log_bm25_results(docs):
    print("\n" + "┈"*40 + "\n📥 [STAGE 1] RAW BM25 KEYWORD RETRIEVAL", flush=True)
    print(f"BM25 found {len(docs)} exact keyword chunks.", flush=True)
    for i, d in enumerate(docs, 1):
        source = d.metadata.get("source", "Unknown")
        print(f"  -> BM25 Match #{i} | Origin: {source} | Snippet: {d.page_content[:70].strip()}...", flush=True)
    print("┈"*40, flush=True)
    return docs

def log_and_format_final_ensemble(docs):
    print("\n" + "═"*80, flush=True)
    print("⚡ [STAGE 2] FINAL HYBRID ENSEMBLE BLEND (RRF RERANKED)", flush=True)
    
    if not docs:
        print("⚠️ CRITICAL: 0 documents survived blending! Prompt context will be empty.", flush=True)
        print("═"*80 + "\n", flush=True)
        return ""
        
    print(f"Total unified chunks passed to LLM: {len(docs)}", flush=True)
    for i, doc in enumerate(docs, 1):
        # EnsembleRetriever tags the winner source implicitly
        source_type = doc.metadata.get("retriever", "merged/shared")
        source_file = doc.metadata.get("source", "Unknown Source")
        print(f"\n[{i}] Source Winner: {source_type.upper()} | Doc: {source_file}", flush=True)
        print(f"    Text Preview: {doc.page_content[:120].strip()}...", flush=True)
        
    final_context = "\n\n".join(doc.page_content for doc in docs)
    print("\n📝 --- FINAL CONTEXT BLOCKED TO LLM PROMPT ---", flush=True)
    print(final_context[:400] + ("..." if len(final_context) > 400 else ""), flush=True)
    print("═"*80 + "\n", flush=True)
    return final_context


@asynccontextmanager
async def lifespan(app: FastAPI):
    global rag_chain_with_history
    logger.info("Initializing Hybrid (Chroma + BM25) RAG system...")
    try:
        # 1. Semantic Embeddings Setup
        embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
        )

        vector_store = Chroma(
            collection_name="AlbanianLegalDocs",
            embedding_function=embeddings,
            persist_directory="/app/chroma_db"
        )
        
        raw_chroma_retriever = vector_store.as_retriever(search_kwargs={"k": 5})

        # 2. Keyword/BM25 Setup
        logger.info("Fetching documents from ChromaDB to initialize BM25 corpus...")
        all_docs = vector_store.get(include=["documents", "metadatas"])
        
        documents = [
            Document(page_content=text, metadata=meta if meta else {}) 
            for text, meta in zip(all_docs.get("documents", []), all_docs.get("metadatas", []))
        ]
        
        if not documents:
            logger.warning("⚠️ ChromaDB is empty! Using temporary setup placeholder document.")
            documents = [Document(page_content="Baza e të dhënave është aktualisht bosh.", metadata={"source": "System"})]

        raw_bm25_retriever = BM25Retriever.from_documents(documents)
        raw_bm25_retriever.k = 5

        # --- Intercepting & Wiring Individual Retrievers for Diagnostic Logs ---
        chroma_logged_pipeline = raw_chroma_retriever | RunnableLambda(log_chroma_results)
        bm25_logged_pipeline = raw_bm25_retriever | RunnableLambda(log_bm25_results)

        # 3. Hybrid Ensemble Retriever using our custom tracking pipelines
        ensemble_retriever = EnsembleRetriever(
            retrievers=[chroma_logged_pipeline, bm25_logged_pipeline],
            weights=[0.5, 0.5]
        )

        # Initialize LLM
        llm = ChatGroq(
            model="llama-3.3-70b-versatile",
            temperature=0,
        )

        prompt = ChatPromptTemplate.from_messages([
            ("system", """Ti je 'E-Juristi', një asistent inteligjent ligjor për Ligjet e Republikës së Shqipërisë.
            Përdor kontekstin e mëposhtëm për t'iu përgjigjur pyetjes së përdoruesit në gjuhën shqipe, në mënyrë profesionale, të qartë dhe koncize.
            Nëse nuk e di përgjigjen ose nuk gjendet në kontekstin e dhënë, thuaj thjesht që nuk ke informacione për këtë në bazën tënde të të dhënave, mos shpik informacione.

            Konteksti: {context}"""),
            MessagesPlaceholder(variable_name="chat_history"),
            ("human", "{query}"),
        ])

        # Execution chain pipeline sequence
        rag_chain = (
            {
                "context": (lambda x: x["query"]) | ensemble_retriever | log_and_format_final_ensemble,
                "query": lambda x: x["query"],
                "chat_history": lambda x: x.get("chat_history", []),
            }
            | prompt
            | llm
            | StrOutputParser()
        )

        rag_chain_with_history = RunnableWithMessageHistory(
            rag_chain,
            get_session_history,
            input_messages_key="query",
            history_messages_key="chat_history",
        )
        logger.info("Hybrid RAG system initialized successfully!")
    except Exception as e:
        logger.error(f"Failed to initialize RAG system: {e}")

    yield

app = FastAPI(title="E-Juristi API", lifespan=lifespan)
app.mount("/static", StaticFiles(directory="static"), name="static")


# -- API Endpoints --

class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"

class ChatResponse(BaseModel):
    reply: str

@app.get("/", response_class=HTMLResponse)
async def get_index():
    with open("static/index.html", "r", encoding="utf-8") as f:
        return f.read()

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    if not rag_chain_with_history:
        return ChatResponse(reply="Gabim: Sistemi RAG nuk është i gatshëm.")
    try:
        response = rag_chain_with_history.invoke(
            {"query": req.message},
            config={"configurable": {"session_id": req.session_id}}
        )
        return ChatResponse(reply=response)
    except Exception as e:
        logger.error(f"Error during RAG generation: {e}")
        return ChatResponse(reply="Ndodhi një gabim gjatë procesimit të kërkesës tuaj. Ju lutem provoni përsëri.")

@app.delete("/api/chat/{session_id}")
async def clear_history(session_id: str):
    if session_id in session_store:
        del session_store[session_id]
    return {"status": "cleared"}

if __name__ == "__main__":
    uvicorn.run("chatbot_api_chroma:app", host="0.0.0.0", port=8000, reload=True)