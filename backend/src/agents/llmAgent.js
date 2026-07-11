import { GeminiService } from '../services/geminiService.js';

/**
 * LLMAgent - Wrapper agent that orchestrates Gemini-powered analysis
 * Combines traditional rule-based analysis with AI insights
 */
export class LLMAgent {
  constructor() {
    this.geminiService = new GeminiService();
    this.name = 'LLMAgent';
  }

  async analyze(data) {
    try {
      const [insights, summary, actionPlan] = await Promise.all([
        this.geminiService.analyzeCampaignData(data),
        this.geminiService.generateExecutiveSummary(data),
        this.geminiService.generateActionPlan(data)
      ]);

      return {
        agent: this.name,
        insights,
        executiveSummary: summary,
        actionPlan,
        status: 'success'
      };
    } catch (error) {
      console.error('LLMAgent analysis error:', error);
      return {
        agent: this.name,
        insights: null,
        executiveSummary: 'AI analysis unavailable. Check your Gemini API key.',
        actionPlan: 'Unable to generate action plan.',
        status: 'error',
        error: error.message
      };
    }
  }

  async chat(question, data, history = []) {
    try {
      return await this.geminiService.answerQuestion(question, data, history);
    } catch (error) {
      return 'Unable to process your question. Please check your Gemini API configuration.';
    }
  }
}
