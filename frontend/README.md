# Google Ads AI Agent — Frontend

React + Vite dashboard for visualizing Google Ads campaign analysis with interactive charts, AI insights, and a chat assistant.

## Features

- **Drag & Drop Upload** — Upload CSV/Excel files with progress tracking
- **Interactive Dashboard** — Tabbed views for overview, insights, campaigns, recommendations
- **Chart Visualizations** — Bar, doughnut, and line charts via Chart.js
- **AI Chat Assistant** — Ask follow-up questions about your data
- **Executive Summary** — AI-generated summary for stakeholders
- **Responsive Design** — Works on desktop, tablet, and mobile

## Tech Stack

| Package | Purpose |
|---------|---------|
| React 18 | UI framework |
| Vite 5 | Build tool & dev server |
| Chart.js + react-chartjs-2 | Data visualization |
| react-dropzone | File upload UX |
| react-markdown | Markdown rendering |
| react-icons | Icon library |
| Axios | HTTP client |

## Quick Start

```bash
# Install dependencies
npm install

# Run dev server (port 3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Configuration

The Vite dev server proxies `/api` requests to `http://localhost:5000` (backend). Make sure the backend is running first.

## Project Structure

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── FileUploader.jsx    # Drag-and-drop file upload
│   │   ├── ReportDashboard.jsx # Main tabbed dashboard
│   │   ├── InsightsCard.jsx    # Recommendation cards
│   │   ├── LoadingSpinner.jsx  # Animated loading screen
│   │   ├── ChatInterface.jsx   # AI chat assistant
│   │   └── MetricsChart.jsx    # Chart.js visualizations
│   ├── services/
│   │   └── api.js              # Axios API client
│   ├── App.jsx
│   ├── App.css                 # Complete design system
│   └── index.js
├── package.json
└── vite.config.js
```

## Dashboard Tabs

| Tab | Description |
|-----|-------------|
| **Overview** | KPI cards, executive summary, charts |
| **AI Insights** | GPT-4 analysis, action plan, top/bottom performers |
| **Campaigns** | Detailed table with performance scores |
| **Recommendations** | Prioritized actionable recommendations |
| **Chat** | Interactive AI assistant for data Q&A |

## Design

- Dark theme with glassmorphism
- Inter font family
- Gradient accents and micro-animations
- Fully responsive layout
