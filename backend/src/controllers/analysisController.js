/**
 * ANALYSIS CONTROLLER
 * 
 * Handles all API requests:
 * - File upload and parsing
 * - Data storage and indexing
 * - Question answering
 */

import fs from 'fs';
import { parseCSV, parseExcel } from '../services/dataParser.js';
import ragPipeline from '../rag/ragPipeline.js';
import groqService from '../services/groqService.js';
import campaignAdvisor from '../services/campaignAdvisor.js';
import vectorStore from '../rag/vectorStore.js';

// Store session data in memory (in production, use Redis or database)
const sessionDataStore = new Map();
const sessionChatHistory = new Map(); // Store chat history per session

/**
 * UPLOAD MULTIPLE FILES
 * Handles uploading and processing of multiple Excel/CSV files incrementally
 */
export const uploadMultipleFiles = async (req, res) => {
  try {
    // Validate files exist
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    let { sessionId } = req.body;
    let isNewSession = false;
    
    if (!sessionId || !sessionDataStore.has(sessionId)) {
      sessionId = Date.now().toString();
      sessionDataStore.set(sessionId, {
        monthlySummaries: [],
        fullData: [],
        totalCampaigns: 0,
        monthsCount: 0
      });
      isNewSession = true;
    }

    const sessionData = sessionDataStore.get(sessionId);
    const companyId = 'default';

    // Sort files by name for chronological order
    const sortedFiles = req.files.sort((a, b) => {
      return a.originalname.localeCompare(b.originalname);
    });

    let totalVectorsIndexed = 0;
    const fileResults = [];

    // Process each file
    for (let i = 0; i < sortedFiles.length; i++) {
      const file = sortedFiles[i];
      const filePath = file.path;
      const fileType = file.originalname.split('.').pop().toLowerCase();
      const monthName = file.originalname.replace(/\.(csv|xlsx|xls)$/i, '');

      console.log(`\n📄 Processing: ${file.originalname}`);

      // Parse file based on type
      let data;
      if (fileType === 'csv') {
        data = await parseCSV(filePath);
      } else {
        data = await parseExcel(filePath);
      }

      if (data.length === 0) {
        console.log(`⚠️ No valid data in ${monthName}`);
        fs.unlinkSync(filePath);
        continue;
      }

      // Add month to each campaign
      const campaignsWithMonth = data.map(campaign => ({
        ...campaign,
        month: monthName
      }));

      // Check for existing data
      const existingMonthIndex = sessionData.monthlySummaries.findIndex(m => m.month === monthName);
      let action = 'appended';
      
      if (existingMonthIndex !== -1) {
        action = 'replaced';
        console.log(`♻️ Replacing existing data for ${monthName}`);
        // Remove from fullData
        sessionData.fullData = sessionData.fullData.filter(c => c.month !== monthName);
        // Remove from monthlySummaries
        sessionData.monthlySummaries.splice(existingMonthIndex, 1);
        // Delete old vectors
        await vectorStore.deleteByMonth(monthName);
      }
      
      fileResults.push({ file: file.originalname, month: monthName, action, rows: data.length });

      sessionData.fullData.push(...campaignsWithMonth);

      // Calculate monthly totals
      const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
      const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
      const totalClicks = data.reduce((sum, c) => sum + (c.clicks || 0), 0);
      const totalImpressions = data.reduce((sum, c) => sum + (c.impressions || 0), 0);

      const avgCPA = totalConversions > 0 ? totalSpend / totalConversions : 0;
      const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      const avgCPC = totalClicks > 0 ? totalSpend / totalClicks : 0;

      const campaignTypes = {};
      data.forEach(c => {
        const type = c.campaign_type || 'Unknown';
        campaignTypes[type] = (campaignTypes[type] || 0) + 1;
      });

      sessionData.monthlySummaries.push({
        month: monthName,
        summary: {
          totalSpend,
          totalConversions,
          totalClicks,
          totalImpressions,
          avgCPA,
          avgCTR,
          avgCPC,
          campaignCount: data.length,
          campaignTypes
        }
      });

      console.log(`📊 ${monthName}: Spend=$${totalSpend.toFixed(2)}, Conv=${totalConversions}, CPA=$${avgCPA.toFixed(2)}, CPC=$${avgCPC.toFixed(2)}`);

      // Index in vector database for semantic search
      const indexed = await ragPipeline.indexCampaignData(data, monthName, companyId);
      totalVectorsIndexed += indexed;

      // Clean up temp file
      fs.unlinkSync(filePath);
    }

    // Calculate combined totals across ALL months
    const monthlySummaries = sessionData.monthlySummaries;
    const combinedTotals = {
      totalSpend: monthlySummaries.reduce((sum, m) => sum + m.summary.totalSpend, 0),
      totalConversions: monthlySummaries.reduce((sum, m) => sum + m.summary.totalConversions, 0),
      totalClicks: monthlySummaries.reduce((sum, m) => sum + m.summary.totalClicks, 0),
      totalImpressions: monthlySummaries.reduce((sum, m) => sum + m.summary.totalImpressions, 0),
      avgCPA: monthlySummaries.reduce((sum, m) => sum + m.summary.totalSpend, 0) /
        (monthlySummaries.reduce((sum, m) => sum + m.summary.totalConversions, 0) || 1),
      avgCTR: (monthlySummaries.reduce((sum, m) => sum + m.summary.totalClicks, 0) /
        (monthlySummaries.reduce((sum, m) => sum + m.summary.totalImpressions, 0) || 1)) * 100,
      avgCPC: monthlySummaries.reduce((sum, m) => sum + m.summary.totalSpend, 0) /
        (monthlySummaries.reduce((sum, m) => sum + m.summary.totalClicks, 0) || 1),
      monthsAnalyzed: monthlySummaries.length
    };

    sessionData.combinedTotals = combinedTotals;
    sessionData.monthsCount = monthlySummaries.length;
    sessionData.totalCampaigns = sessionData.fullData.length;

    // Generate AI executive summary (if Groq fails, this shouldn't crash the whole upload)
    let executiveSummary;
    try {
      executiveSummary = await groqService.generateExecutiveSummary({
        monthsAnalyzed: monthlySummaries.length,
        totalSpend: combinedTotals.totalSpend,
        totalConversions: combinedTotals.totalConversions,
        avgCPA: combinedTotals.avgCPA,
        avgCPC: combinedTotals.avgCPC,
        avgCTR: combinedTotals.avgCTR
      });
    } catch (err) {
      console.warn("Failed to generate executive summary:", err);
      executiveSummary = '{"assessment":"Assessment generated fallback.","wins":[],"concerns":[],"recommendations":[]}';
    }
    
    sessionData.executiveSummary = executiveSummary;

    const stats = await ragPipeline.getStats();
    sessionData.vectorStats = stats;

    console.log(`\n✅ Upload complete!`);
    console.log(`📊 Months: ${monthlySummaries.length}`);
    console.log(`📈 Total Campaigns: ${sessionData.totalCampaigns}`);
    console.log(`💾 Vectors in DB: ${stats.totalVectors}`);

    res.json({
      success: true,
      sessionId,
      monthsAnalyzed: monthlySummaries.length,
      monthlySummaries,
      combinedTotals,
      vectorStats: stats,
      executiveSummary,
      totalCampaigns: sessionData.totalCampaigns,
      fileResults
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const askQuestion = async (req, res) => {
  try {
    const { question, sessionId } = req.body;
    
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }
    
    const sessionData = sessionDataStore.get(sessionId);
    if (!sessionData) {
      return res.status(400).json({ 
        error: 'No data found. Please upload campaign data first.' 
      });
    }
    
    // Get existing chat history for this session
    let chatHistory = sessionChatHistory.get(sessionId) || [];
    
    // ONE UNIFIED PATH - Let the AI understand and answer
    const result = await ragPipeline.answerQuestion(
      question, 
      'default', 
      {
        monthlyData: sessionData.monthlySummaries,
        combinedTotals: sessionData.combinedTotals,
        monthsCount: sessionData.monthsCount,
        totalCampaigns: sessionData.totalCampaigns,
        fullData: sessionData.fullData
      },
      chatHistory  // ← PASS THE CHAT HISTORY!
    );
    
    // Update chat history with this exchange
    chatHistory.push(
      { role: 'user', content: question },
      { role: 'assistant', content: result.answer }
    );
    
    // Keep only last 10 exchanges (to avoid token limits)
    if (chatHistory.length > 20) {
      chatHistory = chatHistory.slice(-20);
    }
    
    sessionChatHistory.set(sessionId, chatHistory);
    
    res.json({
      success: true,
      question,
      answer: result.answer,
      sources: result.sources
    });
    
  } catch (error) {
    console.error('Question error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * GET SESSIONS
 * Returns all active sessions (for debugging)
 */
export const getSessions = async (req, res) => {
  const sessions = [];
  for (const [id, data] of sessionDataStore.entries()) {
    sessions.push({
      sessionId: id,
      monthsCount: data.monthsCount,
      totalCampaigns: data.totalCampaigns,
      totalSpend: data.combinedTotals.totalSpend
    });
  }
  res.json({ sessions });
};

/**
 * TEST GROQ
 * Tests the Groq API connection
 */
export const testGroq = async (req, res) => {
  try {
    const result = await groqService.testConnection();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * ADVISE NEW CAMPAIGN
 * Deterministic analysis + structured LLM advice for starting a new campaign
 */
export const adviseNewCampaign = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const sessionData = sessionDataStore.get(sessionId);
    
    if (!sessionData) {
      return res.status(400).json({ error: 'No data found. Please upload data first.' });
    }
    
    const result = await campaignAdvisor.getAdvice(sessionData.fullData);
    if (!result) {
      return res.status(500).json({ error: 'Failed to generate campaign advice.' });
    }
    
    res.json({
      success: true,
      analysis: {
        worstCampaignName: result.analysis.worst.campaign,
        worstWastedSpend: result.analysis.worst.wastedSpendEstimate,
        bestCampaignName: result.analysis.best.campaign,
        recommendedBudget: result.analysis.recommendedStartBudget
      },
      advice: result.advice
    });
  } catch (error) {
    console.error('Advisor error:', error);
    res.status(500).json({ error: error.message });
  }
};
