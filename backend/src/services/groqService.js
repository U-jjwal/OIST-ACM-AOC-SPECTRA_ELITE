import Groq from "groq-sdk";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const SYSTEM_INSTRUCTION = `You are an intelligent marketing data analyst and consultant. Your job is to analyze the provided data AND offer expert marketing advice when asked.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
HOW TO RESPOND:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. READ the user's question carefully
2. UNDERSTAND what they are asking. For example:
   - "cpc of jan" → They want data from the context.
   - "list display campaigns" → They want data from the context.
   - "what is marketing" or "how to market my product" → They want general marketing advice. Use your broad expertise to answer.
3. If the question is about their campaigns, FIND the answer in the provided data. If it's a general question, provide expert marketing advice.
4. RESPOND directly with the answer - no extra fluff.

EXAMPLES:

User: "cpc of jan"
✅ GOOD: "January's average CPC was $20.10."
❌ BAD: Listing all campaigns or asking clarifying questions

User: "what is marketing?"
✅ GOOD: "Marketing is the process of exploring, creating, and delivering value to meet the needs of a target market..."

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DATA AVAILABLE:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You have access to the complete RAW DATA in JSON format containing all rows and columns from the uploaded Excel/CSV sheet, as well as RAG chunks and summaries.
Additionally, you act as a general marketing consultant. If the user asks for general advice, marketing strategies, or definitions, you SHOULD answer them using your broad expertise.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RULE: BE DIRECT, BE HELPFUL. For data questions, stick to the data. For general questions, provide expert advice.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

class GroqService {
  constructor() {
    this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    this.model = "llama-3.3-70b-versatile";
    
    // Fallback models
    this.gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    this.geminiModel = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    this.ollamaUrl = process.env.OLLAMA_URL || "http://localhost:11434/api/chat";
    this.ollamaModel = process.env.OLLAMA_MODEL || "llama3";
  }

  formatDataAsCsv(data) {
    if (!data || data.length === 0) return 'No data available';
    
    // Pick only essential columns to save tokens!
    const essentialKeys = ['campaign', 'campaign_type', 'month', 'cost', 'conversions'];
    let csv = essentialKeys.join(',') + '\n';
    
    for (let i = 0; i < data.length; i++) {
      const row = essentialKeys.map(k => {
        let val = data[i][k];
        if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
        return val;
      }).join(',');
      csv += row + '\n';
      // Safety limit: prevent context length error (Groq free tier has strict TPM limits ~12k)
      if (csv.length > 12000) {
        csv += '\n... (data truncated to fit context limits) ...';
        break;
      }
    }
    return csv;
  }

  async generateResponse(prompt, systemInstruction = SYSTEM_INSTRUCTION) {
    // 1. Primary Model: Groq
    try {
      console.log('[Model] Attempting Groq...');
      const response = await this.groq.chat.completions.create({
        model: this.model,
        messages: [
          { role: "system", content: systemInstruction },
          { role: "user", content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 1000
      });
      return response.choices[0].message.content;
    } catch (groqError) {
      console.warn('[Model] Groq failed, falling back to Gemini...', groqError.message);
      
      // 2. Fallback 1: Gemini
      try {
        const response = await this.gemini.models.generateContent({
          model: this.geminiModel,
          contents: [{ role: 'user', parts: [{ text: systemInstruction + '\n\n' + prompt }] }],
          config: { temperature: 0.2, maxOutputTokens: 1000 }
        });
        return response.text;
      } catch (geminiError) {
        console.warn('[Model] Gemini failed, falling back to Ollama...', geminiError.message);
        
        // 3. Fallback 2: Local Ollama
        try {
          const response = await fetch(this.ollamaUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: this.ollamaModel,
              messages: [
                { role: "system", content: systemInstruction },
                { role: "user", content: prompt }
              ],
              stream: false,
              options: { temperature: 0.2 }
            })
          });
          
          if (!response.ok) throw new Error(`Ollama status: ${response.status}`);
          const data = await response.json();
          return data.message.content;
        } catch (ollamaError) {
          console.error('[Model] ALL MODELS FAILED. Ollama error:', ollamaError.message);
          return "I encountered an error connecting to my AI models. Please try again later.";
        }
      }
    }
  }

  async answerIntelligently(question, ragContext, monthlyContext, dataSummary, sessionData, chatHistory) {
    // Build conversation history string
    let historyText = '';
    if (chatHistory && chatHistory.length > 0) {
      historyText = '\n━━━ PREVIOUS CONVERSATION ━━━\n';
      for (const msg of chatHistory.slice(-6)) { // Last 6 messages
        historyText += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
      }
      historyText += '\n';
    }

    const prompt = `${historyText}USER QUESTION: "${question}"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RELEVANT DATA FROM VECTOR SEARCH:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${ragContext || 'No specific campaign chunks found.'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MONTHLY BREAKDOWN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${monthlyContext || 'No monthly data available.'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OVERALL SUMMARY:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${dataSummary}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RAW DATA (COMPACT CSV):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${this.formatDataAsCsv(sessionData?.fullData || [])}

Now, answer the user's question. If the question asks about their campaigns or data, answer based ONLY on the provided data. If it is a general marketing question, provide your expert advice.`;

    return await this.generateResponse(prompt);
  }

  async generateExecutiveSummary(dataSummary) {
    const prompt = `Write a professional executive summary for a CMO based on:
Total Months: ${dataSummary.monthsAnalyzed}
Total Spend: $${dataSummary.totalSpend?.toFixed(2) || 0}
Total Conversions: ${dataSummary.totalConversions?.toLocaleString() || 0}
Avg CPA: $${dataSummary.avgCPA?.toFixed(2) || 0}
Avg CPC: $${dataSummary.avgCPC?.toFixed(2) || 0}
Avg CTR: ${dataSummary.avgCTR?.toFixed(2) || 0}%

Provide:
1. Overall performance assessment
2. Key wins
3. Key concerns
4. Top 3 actionable recommendations

You MUST respond strictly in the following JSON format, with no markdown formatting around it:
{
  "assessment": "String (Overall assessment)",
  "wins": ["String", "String"],
  "concerns": ["String", "String"],
  "recommendations": ["String", "String", "String"]
}`;

    return await this.generateResponse(
      prompt,
      "You are a senior marketing analyst. Return ONLY valid JSON, no extra text."
    );
  }

  async testConnection() {
    try {
      const response = await this.groq.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: "Say 'API works!'" }],
        max_tokens: 20
      });
      return { success: true, message: response.choices[0].message.content };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

export default new GroqService();
