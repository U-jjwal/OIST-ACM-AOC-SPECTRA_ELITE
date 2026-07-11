/**
 * MARKETING INTELLIGENCE PLATFORM - BACKEND ENTRY POINT
 * 
 * This is the main server file that initializes Express,
 * sets up middleware, and registers API routes.
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import analysisRoutes from './routes/analysisRoutes.js';

// Load environment variables from .env file
dotenv.config();

// Get current directory (ES modules don't have __dirname)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// ============================================================
// MIDDLEWARE SETUP
// ============================================================

// CORS - Allows frontend (port 3000) to call backend (port 5000)
app.use(cors());

// JSON Parser - Automatically parses JSON request bodies
app.use(express.json());

// Static files - Serve uploaded files (for debugging)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ============================================================
// ROUTES
// ============================================================

// Analysis routes - Upload data, ask questions
app.use('/api/analysis', analysisRoutes);

// ============================================================
// HEALTH CHECK ENDPOINT
// ============================================================

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Marketing Intelligence Platform is running',
    version: '3.0.0',
    features: ['Groq Llama 3.3 70B', 'LanceDB Vector Store', 'RAG Pipeline']
  });
});

// ============================================================
// START SERVER
// ============================================================

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║     MARKETING INTELLIGENCE PLATFORM - BACKEND                ║
╠══════════════════════════════════════════════════════════════╣
║  🚀 Server running on: http://localhost:${PORT}              ║
║  📊 Health check: http://localhost:${PORT}/health            ║
║  🤖 LLM: Groq Llama 3.3 70B                                  ║
║  💾 Vector DB: LanceDB (local)                               ║
╚══════════════════════════════════════════════════════════════╝
  `);
});
