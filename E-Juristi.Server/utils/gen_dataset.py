# 1. Gjenero dataset-in nga PDF-ja
from deepeval.models import DeepEvalBaseLLM
from deepeval.synthesizer import Synthesizer
from deepeval.dataset import EvaluationDataset
from dotenv import load_dotenv
import pytest
import os


load_dotenv()

os.environ["OPENROUTER_API_KEY"] = os.getenv("ORS_API_KEY", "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")

class DeepEvalOpenRouterModel(DeepEvalBaseLLM):
    def __init__(self, model_name="google/gemini-2.5-flash"):
        from langchain_openai import ChatOpenAI
        self.model = ChatOpenAI(
            model=model_name,
            openai_api_key=os.environ["OPENROUTER_API_KEY"],
            openai_api_base="https://openrouter.ai/api/v1",
            temperature=0,
            max_tokens=4000, 
            default_headers={
                "HTTP-Referer": "http://localhost:3000",
                "X-Title": "E-Juristi Evaluation"
            }
        )
        self.model_name = model_name

    def load_model(self):
        return self.model

    def generate(self, prompt: str) -> str:
        # FIX: Detyrojmë modelin të qëndrojë në gjuhën shqipe gjatë sintezës dhe vlerësimit
        if "generate" in prompt.lower() or "context" in prompt.lower():
            prompt += "\n\nCRITICAL REQUIREMENT: You must generate the output strictly in Albanian language (Gjuha Shqipe). Ensure both the questions and answers match the professional legal tone of the Albanian text."
        return self.model.invoke(prompt).content

    async def a_generate(self, prompt: str) -> str:
        if "generate" in prompt.lower() or "context" in prompt.lower():
            prompt += "\n\nCRITICAL REQUIREMENT: You must generate the output strictly in Albanian language (Gjuha Shqipe). Ensure both the questions and answers match the professional legal tone of the Albanian text."
        res = await self.model.ainvoke(prompt)
        return res.content

    def get_model_name(self) -> str:
        return f"OpenRouter {self.model_name}"

def generate_dataset_from_pdf_safely():
    pdf_path = 'E-Juristi.Server/data/Kodi_familjes.pdf'
    if not os.path.exists(pdf_path):
        pytest.fail(f"[GABIM] Dokumenti PDF '{pdf_path}' nuk u gjet!")

    print(f"\n[INFO] Duke nxjerrë tekstin në mënyrë të sigurt nga PDF: {pdf_path}...")
    from pypdf import PdfReader
    reader = PdfReader(pdf_path)
    extracted_chunks = []
    
    for page in reader.pages[1:5]:
        text = page.extract_text()
        if text and len(text.strip()) > 150:
            extracted_chunks.append(text.strip())

    if not extracted_chunks:
        pytest.fail("[GABIM] Nuk u nxor dot asnjë tekst i vlefshëm!")

    print(f"[INFO] U nxorën {len(extracted_chunks)} pasazhe. Duke thirrur OpenRouter...")
    openrouter_backend = DeepEvalOpenRouterModel(model_name="deepseek/deepseek-v4-flash")
    synthesizer = Synthesizer(model=openrouter_backend)
    
    goldens = synthesizer.generate_goldens_from_contexts(
        contexts=[[chunk] for chunk in extracted_chunks],
        max_goldens_per_context=1
    )
    return goldens

dataset_goldens = generate_dataset_from_pdf_safely()

EvaluationDataset(goldens=dataset_goldens).save_as(file_type="json", directory=".")

print("[OK] Dataset-i u ruajt me sukses si 'kodi_familjes_dataset.json'!")