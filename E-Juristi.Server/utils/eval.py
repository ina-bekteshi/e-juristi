"""
eval.py — E-Juristi RAG Evaluation (loads goldens from JSON)
================================================================
Run:
    pytest -v eval.py
"""

import os
from langchain_core.documents import Document as LangchainDocument
from langchain_openai import ChatOpenAI
from rdflib import logger

from langchain_community.embeddings import HuggingFaceEmbeddings
import json
import pytest
from dotenv import load_dotenv
from deepeval import assert_test
from deepeval.dataset import EvaluationDataset
from deepeval.metrics import AnswerRelevancyMetric, FaithfulnessMetric, GEval
from deepeval.test_case import LLMTestCase, LLMTestCaseParams
from deepeval.models.base_model import DeepEvalBaseLLM
from langchain_community.retrievers.bm25 import BM25Retriever
from langchain.retrievers.ensemble import EnsembleRetriever

# ─── ENV ──────────────────────────────────────────────────────────────────────

load_dotenv()

OPENROUTER_API_KEY = os.getenv("ORS_API_KEY")
if not OPENROUTER_API_KEY:
    raise EnvironmentError("ORS_API_KEY is not set in your .env file.")

DATASET_PATH = "evaluation_dataset.json"
CHROMA_DIR = "../../chroma_db"
COLLECTION_NAME = "AlbanianLegalDocs"

# ─── OPENROUTER MODEL WRAPPER (THE FINAL VALIDATED FIX) ──────────────────────

import json
from pydantic import BaseModel

# ─── OPENROUTER MODEL WRAPPER (FIXED FOR STRUCTURED METRICS) ──────────────────

class OpenRouterModel(DeepEvalBaseLLM):
    def __init__(self, model_name: str = "google/gemini-2.5-flash"):
        from langchain_openai import ChatOpenAI
        self.model_name = model_name
        self._client = ChatOpenAI(
            model=model_name,
            openai_api_key=OPENROUTER_API_KEY,
            openai_api_base="https://openrouter.ai/api/v1",
            temperature=0,
            max_tokens=2048, # Increased token buffer for long JSON schemas
            default_headers={
                "X-Title": "E-Juristi Evaluation",
            },
        )

    def load_model(self):
        return self._client

    def generate(self, prompt: str, schema = None) -> str:
        if schema is not None:
            # When DeepEval provides a structured framework blueprint, use it to bind the output format
            structured_client = self._client.with_structured_output(schema)
            return structured_client.invoke(prompt)
        # Fallback to standard text string behavior if no schema is provided (like in GEval)
        return self._client.invoke(prompt).content

    async def a_generate(self, prompt: str, schema = None) -> str:
        if schema is not None:
            structured_client = self._client.with_structured_output(schema)
            return await structured_client.ainvoke(prompt)
            
        res = await self._client.ainvoke(prompt)
        return res.content

    def get_model_name(self) -> str:
        return f"OpenRouter/{self.model_name}"

    # Tell DeepEval to handle JSON formatting through our custom schema implementation
    def should_use_json_confinement(self) -> bool:
        return True
    
# ─── LOAD GOLDENS FROM JSON ───────────────────────────────────────────────────

dataset = EvaluationDataset()
dataset.add_goldens_from_json_file(file_path=DATASET_PATH, input_key_name="input", expected_output_key_name="expected_output")
GOLDENS = dataset.goldens

# ─── RAG PIPELINE FIXTURE ─────────────────────────────────────────────────────

@pytest.fixture(scope="session")
def rag_pipeline():
    from langchain_chroma import Chroma
    from langchain_groq import ChatGroq
    from langchain_openai import OpenAIEmbeddings
    from langchain_core.prompts import ChatPromptTemplate
    from langchain_core.output_parsers import StrOutputParser

    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    )

    vector_store = Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=CHROMA_DIR,
    )

    raw_chroma_retriever = vector_store.as_retriever(search_kwargs={"k": 5})

    all_docs = vector_store.get(include=["documents", "metadatas"])
        
    documents = [
        LangchainDocument(page_content=text, metadata=meta if meta else {})
        for text, meta in zip(all_docs.get("documents", []), all_docs.get("metadatas", []))
    ]
    if not documents:
        logger.warning("⚠️ ChromaDB is empty! Using temporary setup placeholder document.")
        documents = [LangchainDocument(page_content="Baza e të dhënave është aktualisht bosh.", metadata={"source": "System"})]

    raw_bm25_retriever = BM25Retriever.from_documents(documents)
    raw_bm25_retriever.k = 5

    # 3. Hybrid Ensemble Retriever using our custom tracking pipelines
    ensemble_retriever = EnsembleRetriever(
        retrievers=[raw_chroma_retriever, raw_bm25_retriever],
        weights=[0.5, 0.5]
    )
    
    llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0)
    # FIX: Use native LangChain ChatOpenAI configured for OpenRouter here 
    # instead of wrapping it in OpenRouterModel().
    # llm = ChatOpenAI(
    #     model="google/gemini-2.5-flash",
    #     openai_api_key=OPENROUTER_API_KEY,
    #     openai_api_base="https://openrouter.ai/api/v1",
    #     temperature=0,
    #     max_tokens=1000,
    #     default_headers={"X-Title": "E-Juristi Evaluation"},
    # )

    prompt = ChatPromptTemplate.from_messages([
        ("system", """Ti je 'E-Juristi', një asistent inteligjent ligjor për Ligjet e Republikës së Shqipërisë.
        Përdor kontekstin e mëposhtëm për t'iu përgjigjur pyetjes së përdoruesit në gjuhën shqipe, në mënyrë profesionale, të qartë dhe koncize.
        Nëse nuk e di përgjigjen ose nuk gjendet në kontekstin e dhënë, thuaj thjesht që nuk ke informacione për këtë në bazën tënde të të dhënave, mos shpik informacione.

        Konteksti: {context}"""),
        ("human", "{query}"),
    ])

    chain = (
        {
            "context": (lambda x: x["query"]) | ensemble_retriever,
            "query": lambda x: x["query"],
        }
        | prompt | llm | StrOutputParser()
    )

    return {"chain": chain, "retriever": ensemble_retriever}

# ─── METRIC ───────────────────────────────────────────────────────────────────

eval_model = OpenRouterModel("deepseek/deepseek-v4-flash")

# ─── METRICS CONFIGURATION ────────────────────────────────────────────────────

correctness_metric = GEval(
    name="Correctness",
    criteria="Determine if the actual output covers the same core logic and factual concepts as the expected output. Ignore differences in phrasing, word choice, length, or extra conversational fluff. Focus only on conceptual alignment.",
    evaluation_params=[LLMTestCaseParams.ACTUAL_OUTPUT, LLMTestCaseParams.EXPECTED_OUTPUT],
    threshold=0.5,
    model=eval_model, # Native object passed here
)

faithfulness_metric = FaithfulnessMetric(
    threshold=0.5, 
    model=eval_model  # Native object passed here
)

relevancy_metric = AnswerRelevancyMetric(
    threshold=0.5, 
    model=eval_model  # Native object passed here
)

ALL_METRICS = [correctness_metric, relevancy_metric, faithfulness_metric]

# ─── TEST LOOP ────────────────────────────────────────────────────────────────

@pytest.mark.parametrize("golden", GOLDENS)
def test_rag_correctness(golden, rag_pipeline):
    # 1. Get the raw text from your RAG pipeline
    raw_output = rag_pipeline["chain"].invoke({"query": golden.input})
    
    # 2. FIXES THE WEIRD CHARACTERS: 
    # This turns the output into a clean list of sentences instead of one big string with '\n'
    actual_output = [
        line.replace("- ", "").strip() 
        for line in raw_output.split("\n") 
        if line.strip()
    ]

    retrieved_docs = rag_pipeline["retriever"].invoke(golden.input)
    retrieval_context = [doc.page_content for doc in retrieved_docs]

    # For DeepEval metrics, they still need a single continuous string to evaluate,
    # so we pass the raw text into LLMTestCase.
    test_case = LLMTestCase(
        input=golden.input,
        actual_output=raw_output,  # DeepEval reads this raw string
        expected_output=golden.expected_output,
        retrieval_context=retrieval_context
    )

    # Measure each metric sequentially
    metric_results = {}
    test_failed = False
    failed_reasons = []

    for metric in ALL_METRICS:
        try:
            metric.measure(test_case)
            
            metric_results[metric.__class__.__name__] = {
                "score": metric.score,
                "success": metric.is_successful(),
                "full_reason": getattr(metric, "reason", "No reason provided")
            }
            
            if not metric.is_successful():
                test_failed = True
                failed_reasons.append(f"{metric.__class__.__name__}: {metric.reason}")
                
        except Exception as e:
            test_failed = True
            metric_results[metric.__class__.__name__] = {
                "score": None,
                "success": False,
                "full_reason": f"Internal Metric Error: {str(e)}"
            }

    # 3. Cleanly bundle everything into one single dictionary
    # Note: "actual_output" below now points to our clean, list format.
    result_data = {
        "input": golden.input,
        "expected_output": golden.expected_output,
        "actual_output": actual_output,  # <-- SAVES AS A CLEAN ARRAY IN JSON
        "retrieval_context": retrieval_context,
        "raw_docs_metadata": [
            {"content": doc.page_content, "metadata": getattr(doc, "metadata", {})} 
            for doc in retrieved_docs
        ],
        "metrics_evaluation": metric_results
    }
    
    # 4. FIXES ARRAY FORMAT: Loads old list, appends new item, overwrites file
    FILE_NAME = "EVALUATIONS.json"
    existing_results = []

    if os.path.exists(FILE_NAME) and os.path.getsize(FILE_NAME) > 0:
        try:
            with open(FILE_NAME, "r", encoding="utf-8") as f:
                existing_results = json.load(f)
        except json.JSONDecodeError:
            existing_results = []

    existing_results.append(result_data)

    with open(FILE_NAME, "w", encoding="utf-8") as f:
        json.dump(existing_results, f, ensure_ascii=False, indent=4)

    # Finally, tell pytest if the test passed or failed overall
    if test_failed:
        raise AssertionError(f"Metrics failed: {'; '.join(failed_reasons)}")