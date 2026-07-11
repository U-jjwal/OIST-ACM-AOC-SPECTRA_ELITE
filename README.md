# AdPulse AI

**Multi-Agent Marketing Intelligence — from raw ad data to funded decisions**

Built for **Agents of Change 2026** — Open Innovation with Google Antigravity

AdPulse AI turns scattered campaign exports into a single intelligence layer: specialist AI agents debate what happened in your past campaigns, a coordinator agent arbitrates their disagreements, and the platform delivers a cited, trust-scored recommendation — including a concrete starting budget — for your next campaign.

---

## Table of Contents

- [Problem](#problem)
- [Solution](#solution)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Usage](#usage)
- [Roadmap](#roadmap)
- [Team](#team)
- [License](#license)

---

## Problem

Marketers — especially small teams without a dedicated analyst — manage ad spend across scattered CSV exports and disconnected dashboards. Underperforming campaigns quietly burn budget for months before anyone notices, and existing tools only describe what already happened. Almost none tell you what to do differently for the next campaign.

## Solution

AdPulse AI is a multi-agent marketing intelligence platform that:

1. **Ingests** campaign performance data (CSV/Excel today, live CRM & Ads Platform connectors on the roadmap)
2. **Reasons** — specialist agents independently analyze performance and opportunity signals, and can disagree with each other
3. **Decides** — a coordinator agent arbitrates that disagreement, cites its sources, and produces one clear, trusted recommendation, including a data-backed starting budget for your next campaign

## Features

| Feature | Description |
|---|---|
| **Multi-Agent Debate** | Performance, Opportunity, and Strategy agents reason independently; a coordinator agent arbitrates disagreements between them |
| **AI Executive Summary** | Automatic CMO-level summary of spend, conversions, wins, and concerns across all uploaded months |
| **Conversational Analyst** | RAG-grounded chat — ask natural-language questions about your campaigns and get answers sourced from your actual data |
| **New Campaign Advisor** | Deterministically calculates which past campaigns underperformed and by how much, then recommends a starting budget for your next campaign |
| **Proactive Anomaly Alerts** | Surfaces spend spikes and CPA drift automatically, without requiring the user to know what to ask |
| **Resilient AI Core** | LLM calls fall back across providers (primary → secondary → local) so insight generation degrades gracefully instead of failing |
| **Local Vector Search** | Campaign data is embedded and indexed locally via LanceDB — no external vector database dependency |

## Screenshots

| Upload | Dashboard | AI Analyst |
|---|---|---|
| ![Upload screen](frontend/public/upload-screen.png) | ![Dashboard overview](frontend/public/dashboard-overview.png) | ![AI Analyst chat](frontend/public/ai-analyst-chat.png) |

## Architecture

```
                         ┌───────────────────────────┐
                         │   Campaign Data Source     │
                         │  (CSV upload today; CRM /  │
                         │   Ads API connectors next) │
                         └──────────────┬─────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
          ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
          │ Performance Agent │ │ Opportunity Agent │ │  Strategy Agent   │
          │ Flags CPA / spend │ │ Flags growth &     │ │ Recommends budget │
          │ inefficiency      │ │ scaling signals    │ │ shifts            │
          └─────────┬─────────┘ └─────────┬─────────┘ └─────────┬─────────┘
                    │                     │                     │
                    └───────────────────┬─┴─────────────────────┘
                                        ▼
                          ┌─────────────────────────┐
                          │    Coordinator Agent      │
                          │  Arbitrates disagreement, │
                          │  assigns trust score       │
                          └─────────────┬─────────────┘
                                        ▼
                 Cited recommendation → Dashboard, Chat & Campaign Advisor
```

**Data flow:** Upload → Parse & structure (Spend, Conversions, CPA, CPC, CTR) → Local embedding & indexing (LanceDB) → Multi-agent analysis → Insight delivery.

## Tech Stack

**Frontend**
- React + Vite
- Tailwind CSS
- Chart.js (spend/CPA trend, conversions, distribution charts)

**Backend**
- Node.js + Express REST API
- Multer for file ingestion
- Deterministic campaign scoring logic (waste/underperformance calculation runs in code, not the LLM)

**AI / Agent Layer**
- Groq — Llama 3.3 70B (primary reasoning model)
- Secondary cloud LLM fallback
- Ollama (local) — offline last-resort fallback
- Query rewriting for multi-turn chat context

**Data & Retrieval**
- LanceDB — local embedded vector database
- `@xenova/transformers` — local embedding generation
- RAG pipeline grounding chat answers in the user's own uploaded data

**Development Platform**
- Built using **Google Antigravity** — multi-agent orchestration and UI iteration were developed inside Antigravity's agent-first workflow, using its Manager view to run and verify tasks across editor, terminal, and browser.

## Getting Started

### Prerequisites

- Node.js 18 or later
- npm (or yarn/pnpm)
- A [Groq API key](https://console.groq.com) (free tier available)
- (Optional) A secondary LLM provider API key for fallback
- (Optional) [Ollama](https://ollama.com) installed locally for offline fallback

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/<your-org>/OIST-ACM-AOC-Spectra-Elite.git
cd OIST-ACM-AOC-Spectra-Elite

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install
```

### Configuration

Create a `.env` file inside `/backend` (see [Environment Variables](#environment-variables) below).

### Running locally

```bash
# Terminal 1 — start the backend
cd backend
npm run dev
# API runs on http://localhost:5000 (adjust to your configured PORT)

# Terminal 2 — start the frontend
cd frontend
npm run dev
# App runs on http://localhost:3000
```

Open `http://localhost:3000` in your browser, upload a CSV/Excel export of your campaign data, and explore the Dashboard and AI Analyst tabs.

### (Optional) Local offline fallback

```bash
ollama pull llama3.1
ollama serve
```

Pre-warm the model with one throwaway query before a live demo so it isn't cold-loading if the fallback chain reaches it.

## Environment Variables

Create `backend/.env` with the following:

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Yes | API key for Groq (primary LLM provider) |
| `GEMINI_API_KEY` | Optional | Secondary/fallback LLM provider key, also used for chat query rewriting |
| `OLLAMA_BASE_URL` | Optional | Local Ollama endpoint, defaults to `http://localhost:11434` |
| `PORT` | Optional | Backend server port, defaults to `5000` |
| `LANCEDB_PATH` | Optional | Local path for the vector database, defaults to `./data/lancedb` |

## Project Structure

```text
google-ads-ai-agent/
├── backend/                  # Node.js + Express backend
│   ├── .env                  # Environment variables
│   ├── src/
│   │   ├── controllers/      # API Request handlers (Analysis & Upload)
│   │   ├── rag/              # RAG Pipeline, LanceDB vector store, and Embeddings
│   │   ├── routes/           # Express API routing
│   │   ├── services/         # LLM service (Groq, Gemini), Data Parsers
│   │   └── index.js          # Backend server entry point
│   └── package.json
└── frontend/                 # React + Vite frontend
    ├── public/               # Static assets
    ├── src/
    │   ├── components/       # UI Components (Charts, Leaderboard, Connectors)
    │   ├── App.jsx           # Main Dashboard application logic
    │   ├── App.css           # Styling and layout
    │   └── index.jsx         # React DOM rendering
    ├── package.json
    └── vite.config.js
```

## Usage

1. **Upload campaign data** — drag and drop monthly CSV/Excel exports (named by month for best results, e.g. `January_2024.csv`)
2. **Review the dashboard** — total spend, conversions, average CPA/CPC/CTR, and a monthly breakdown with trend charts
3. **Ask the AI Analyst** — open the chat tab and ask questions like *"Which campaign had the highest CPA?"* or *"Compare January vs April"*
4. **Plan your next campaign** — ask *"I'm starting a new campaign — how much should I spend?"* to get a budget recommendation grounded in which past campaigns succeeded or failed

## Roadmap

- [ ] Live Google Ads API integration (developer token pending approval)
- [ ] Live Salesforce CRM connector
- [ ] Multi-channel support (Meta Ads, LinkedIn Ads)
- [ ] Forecasting agent — projected spend/CPA with confidence intervals
- [ ] Budget reallocation simulator ("what if I move ₹50,000 from Campaign A to B?")
- [ ] Automated weekly digests via Slack/email
- [ ] Role-based views (executive summary vs. analyst detail)

## Team

**OIST-ACM-AOC-Spectra-Elite**

| Name |
|---|---|
| Ujjwal Tiwari |
| Tushita Vishwakarma |
| Vanshika Rajak |
| Abhishek Mishra |
 
## License

This project was built for the Agents of Change 2026 Buildathon. Add a license of your choice (e.g. MIT) here before making the repository public, if required by the organizers.
