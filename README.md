# ReqProof AI

**Every Requirement Needs Evidence.**

ReqProof AI transforms vague client project requests into structured, evidence-based draft project briefs using AI. Every confirmed requirement must be backed by an exact verbatim quotation from the client's original request.

## Live Architecture

- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide React
- **Integrated Runtime Backend (default)**: Node.js + Express (`server.ts`) on port `3000` using `@google/genai` (`ai.interactions.create` with structured JSON `response_format`)
- **Standalone FastAPI Backend (optional local deployment)**: Python + FastAPI + Pydantic (`backend/main.py`) on port `8000`

The frontend defaults to the integrated same-origin `/api` server so it runs immediately with zero extra setup. In **Settings**, you can also point the frontend at a custom standalone FastAPI instance running at `http://localhost:8000`.

## API Endpoints

- `GET /api/health` — Returns backend health status, active model, and whether `GEMINI_API_KEY` is configured.
- `POST /api/analyze` — Validates the client project request, calls Gemini with strict structured JSON output, verifies every confirmed requirement quotation verbatim against the original text, and returns:
  - Confirmed requirements (with verbatim evidence quotes)
  - Ambiguous wording
  - Missing decisions
  - Assumptions and suggestions (strictly separated)
  - Contextual client clarification questions
  - Deliverables checklist (`Confirmed basis`, `Pending confirmation`, `Suggestion only`)
  - Developer notes
  - Editable 10-section draft project brief

## Setup Instructions

### 1. Environment Variables

Copy `.env.example` to `.env` and configure:

```env
GEMINI_API_KEY="your_gemini_api_key"
```

Never expose API keys in frontend code or commit `.env` to source control.

### 2. Run the Integrated Full-Stack App (Port 3000)

```bash
npm install
npm run dev
```

For production builds:

```bash
npm run build
npm start
```

### 3. Run the Standalone FastAPI Backend (Optional, Port 8000)

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

Then open **Settings** in ReqProof AI, switch to **Custom FastAPI URL**, and save `http://localhost:8000`.

## Sample Test Case

```
I want an online shopping website where users can view clothes and order them. It should be attractive and easy to use.
```

## Planned for Round 3 (Not Yet Implemented)

- Iterative client clarification engine and in-app client Q&A
- Automatic re-analysis using client answers
- Advanced requirement history and approval/rejection traceability
- PDF project brief export
- Jira and Trello integrations
