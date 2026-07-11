/**
 * RETRIEVAL SERVICE - FIXED
 * 
 * BUG FIXED: Was using embeddingService (768-dim)
 * Now uses localEmbeddingService (384-dim) to match vectorStore
 */

import vectorStore from './vectorStore.js';
import localEmbeddingService from './localEmbeddingService.js'; // ← FIXED!

class RetrievalService {
  constructor() {
    this.initialized = false;
  }

  async initialize() {
    await vectorStore.initialize();
    this.initialized = true;
  }

  async retrieveContext(question, companyId, options = {}) {
    if (!this.initialized) await this.initialize();

    const { topK = 10, minScore = 0, filterByMonth = null, filterByCampaignType = null } = options;

    try {
      // Uses localEmbeddingService (384-dim) - matches vectorStore!
      const queryVector = await localEmbeddingService.createEmbedding(question);
      let results = await vectorStore.searchSimilar(queryVector, companyId, topK);

      if (filterByMonth) results = results.filter(r => r.month === filterByMonth);
      if (filterByCampaignType) results = results.filter(r => r.metadata?.campaignType === filterByCampaignType);
      results = results.filter(r => r.score >= minScore);

      const context = results.map((result, idx) => {
        const monthEmoji = this.getMonthEmoji(result.month);
        return `[${idx + 1}] ${monthEmoji} ${result.month} — ${result.campaignName}:\n${result.text}\n`;
      }).join('\n---\n\n');

      return { context, sources: results.map(r => ({ month: r.month, campaign: r.campaignName, score: r.score })), count: results.length };
    } catch (error) {
      console.error('[RetrievalService] error:', error);
      return { context: '', sources: [], count: 0, error: error.message };
    }
  }

  getMonthEmoji(month) {
    const emojis = { January: '📅', February: '💕', March: '🍀', April: '🌸', May: '🌻', June: '☀️', July: '🏖️', August: '🍉', September: '🍂', October: '🎃', November: '🦃', December: '🎄' };
    return emojis[month] || '📆';
  }
}

export default new RetrievalService();
