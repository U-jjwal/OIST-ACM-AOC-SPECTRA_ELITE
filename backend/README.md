# Google Ads AI Agent — Backend

Express.js API server that processes Google Ads campaign data (CSV/Excel), runs rule-based analysis, and provides AI-powered insights via OpenAI GPT-4.

## Features

- **File Upload & Parsing** — Accepts CSV and Excel files up to 50 MB
- **Rule-Based Analysis** — Campaign scoring, benchmarking, underperformer detection
- **AI-Powered Insights** — GPT-4 executive summaries, action plans, and deep analysis
- **Interactive Chat** — Ask follow-up questions about your campaign data
- **Recommendation Engine** — Budget, CPA, CTR, conversion, and attribution recommendations

## Tech Stack

| Package | Purpose |
|---------|---------|
| Express | HTTP server & routing |
| Multer | File upload handling |
| csv-parser | CSV file parsing |
| xlsx | Excel file parsing |
| OpenAI SDK | GPT-4 integration |
| dotenv | Environment config |
| cors | Cross-origin support |

## Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Add your OpenAI API key to .env

# Run in development (with hot reload)
npm run dev

# Run in production
npm start
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `OPENAI_API_KEY` | OpenAI API key for GPT-4 | *required* |

> Get your API key at [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/analysis/upload` | Upload CSV/Excel for analysis |
| `POST` | `/api/analysis/ask` | Ask a question about campaign data |
| `GET` | `/api/analysis/template` | Get sample data template |
| `GET` | `/api/analysis/chat-history` | Get chat history by session |
| `GET` | `/health` | Health check |

## Project Structure

```
backend/
├── src/
│   ├── agents/              # AI agent classes
│   │   ├── baseAgent.js     # Abstract base agent
│   │   ├── performanceAgent.js
│   │   ├── opportunityAgent.js
│   │   ├── strategyAgent.js
│   │   └── llmAgent.js
│   ├── controllers/
│   │   └── analysisController.js
│   ├── routes/
│   │   └── analysisRoutes.js
│   ├── services/
│   │   ├── dataParser.js         # CSV/Excel parsing
│   │   ├── insightsGenerator.js  # Orchestrates analysis
│   │   ├── campaignAnalyzer.js   # Performance scoring
│   │   ├── recommendationEngine.js
│   │   └── llmService.js        # OpenAI integration
│   ├── utils/
│   │   ├── validators.js
│   │   └── formatters.js
│   └── index.js
├── uploads/
├── package.json
└── .env
```

## Expected CSV Columns

```
campaign, campaign_state, campaign_type, clicks, impressions,
ctr, avg_cpc, cost, conversions, viewthrough_conv,
cost_per_conv, conv_rate, date
```

## Notes

- The app works without an OpenAI API key — rule-based analysis will still run; LLM features will return fallback messages.
- Uploaded files are deleted after processing.
- Chat sessions are stored in-memory (use a database for production).
