# StockSense AI — Intelligent Stock Market Analysis & Financial News Sentiment Intelligence Platform

Built for **25CS2207E — Generative AI and AI Platform Engineering (GAAPE)**.

## Windows 11 Startup Commands

### 1. Start Backend (FastAPI)
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Start Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
Open `http://127.0.0.1:5173` in your browser.

## Testing
```powershell
# Backend unit & API tests
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend typecheck & production build
cd frontend
npm run build
```

## Architecture & GAAPE Mapping
- **Module I (Tokenization & Economics)**: Interactive English/Hindi/Telugu BPE token & cost lab (`/gaape-lab`).
- **Module II (Transformers & Attention)**: Scaled dot-product Softmax attention matrix demo (`/gaape-lab`).
- **Module III (Embeddings & RAG)**: Hybrid TF-IDF + BM25 Annual Report PDF RAG with page citations & refusal (`/rag`).
- **Module IV (Prompting & Guardrails)**: Pydantic-validated AI Financial Chat with allow-listed tools & prompt-injection guardrails (`/chat`).
- **Module V (Fine-Tuning & Alignment)**: Documented PEFT/LoRA/QLoRA/DPO tradeoffs (`/gaape-lab`).
- **Module VI (AI Platform Engineering)**: FastAPI + React + Docker Compose + GitHub Actions CI + Terraform AWS IaC.
