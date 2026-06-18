import os
import sys
import argparse
import json

print("⏳ Loading LangChain + HuggingFace structure (This may take a while)...", flush=True)
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

def chunk_pdf(file_path):
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    print(f"--- Reading and splitting file: {file_path}...")
    loader = PyPDFLoader(file_path)
    docs = loader.load()

    # --- FIX START: Merge all pages into a single continuous text string ---
    # This allows chunk_overlap to work seamlessly across page boundaries
    full_text = "\n".join([doc.page_content for doc in docs])
    
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1500,
        chunk_overlap=200,
        separators=["\nNeni ", "\nKREU ", "\n\n", "\n", " "],
        length_function=len,
        add_start_index=True,
    )
    
    # Use create_documents instead of split_documents for a raw string
    chunks = text_splitter.create_documents(
        texts=[full_text], 
        metadatas=[{"source": file_path}]
    )
    # --- FIX END ---
    
    # Save a JSON backup
    filename = os.path.basename(file_path)
    output_file = filename.replace(".pdf", "_chunks.json")
    
    chunks_as_dicts = [chunk.dict() for chunk in chunks]
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(chunks_as_dicts, f, ensure_ascii=False, indent=4)

    print(f"✔️ {len(chunks)} chunks saved to JSON: {output_file}")
    return chunks

def embed_and_store_chunks(chunks, db_path="../../chroma_db"):
    print("--- Generating embeddings and saving to ChromaDB...")
    embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")

    # CRITICAL FIX: Added persist_directory so data saves to your hard drive!
    vector_store = Chroma(
        collection_name="AlbanianLegalDocs",
        embedding_function=embeddings,
        persist_directory=db_path  
    )

    vector_store.add_documents(chunks)
    print(f"✔ Changes successfully saved to directory: {db_path}")
    return vector_store

def main():
    # Set up the command line argument parser
    parser = argparse.ArgumentParser(
        description="CLI Tool for processing legal PDFs and saving to ChromaDB."
    )
    
    # Add arguments the user can pass
    parser.add_argument(
        "-f", "--file", 
        required=True, 
        help="Path to the PDF file you want to process."
    )
    parser.add_argument(
        "-d", "--db", 
        default="../../chroma_db", 
        help="Directory where ChromaDB will be saved (Default: ../../chroma_db)"
    )

    # Parse what the user typed in the terminal
    args = parser.parse_args()

    try:
        chunks = chunk_pdf(args.file)
        embed_and_store_chunks(chunks, db_path=args.db)
        print("\n ✔ Process completed successfully!")
    except Exception as e:
        print(f"X Critical error: {e}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()