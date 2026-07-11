/**
 * ANALYSIS ROUTES
 * 
 * Defines all API endpoints for the platform
 */

import express from 'express';
import multer from 'multer';
import { 
  uploadMultipleFiles, 
  askQuestion, 
  getSessions,
  testGroq,
  adviseNewCampaign
} from '../controllers/analysisController.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB max per file
});

// ============================================================
// API ENDPOINTS
// ============================================================

// POST /api/analysis/upload-multiple - Upload campaign data files
router.post('/upload-multiple', upload.array('files', 12), uploadMultipleFiles);

// POST /api/analysis/ask - Ask questions about the data
router.post('/ask', askQuestion);

// GET /api/analysis/sessions - Get active sessions (debugging)
router.get('/sessions', getSessions);

// GET /api/analysis/test-groq - Test Groq API connection
router.get('/test-groq', testGroq);

// POST /api/analysis/advise-new-campaign - Get deterministic new campaign advice
router.post('/advise-new-campaign', adviseNewCampaign);

export default router;
