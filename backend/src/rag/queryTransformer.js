import { GoogleGenAI } from "@google/genai";

class QueryTransformer {
  constructor() {
    this.ai = null;
    this.history = [];
  }

  _getAI() {
    if (!this.ai) {
      this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return this.ai;
  }

  async transformQuery(question, chatHistory = []) {
    const recentHistory = chatHistory.slice(-5);
    
    const contextPrompt = `
      You are a query rewriting expert for a marketing analytics platform.
      
      ${recentHistory.length > 0 ? `
      PREVIOUS CONVERSATION:
      ${recentHistory.map(h => `${h.role}: ${h.content}`).join('\n')}
      ` : ''}
      
      CURRENT QUESTION: "${question}"
      
      INSTRUCTIONS:
      Rewrite the question to be a complete, standalone question that contains all necessary context.
      If it's a follow-up, include references to previous topics.
      Only output the rewritten question, nothing else.
    `;

    try {
      const response = await this._getAI().models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
        contents: [{ role: 'user', parts: [{ text: contextPrompt }] }],
        config: { temperature: 0.1, maxOutputTokens: 100 }
      });
      return response.text.trim();
    } catch (error) {
      console.error('Query transformation error:', error);
      return question;
    }
  }

  detectQuestionType(question) {
    const q = question.toLowerCase();
    if (q.includes('cpa') || q.includes('cost per acquisition')) return 'cpa';
    if (q.includes('ctr') || q.includes('click through')) return 'ctr';
    if (q.includes('cpc') || q.includes('cost per click')) return 'cpc';
    if (q.includes('product') || q.includes('launch') || q.includes('should')) return 'strategic';
    if (q.includes('compare') || q.includes('vs') || q.includes('versus')) return 'comparison';
    if (q.includes('trend') || q.includes('over time')) return 'trend';
    if (q.includes('budget') || q.includes('spend')) return 'budget';
    if (q.includes('best') || q.includes('top') || q.includes('winner')) return 'best_performer';
    if (q.includes('worst') || q.includes('waste')) return 'underperformer';
    return 'general';
  }
}

export default new QueryTransformer();
