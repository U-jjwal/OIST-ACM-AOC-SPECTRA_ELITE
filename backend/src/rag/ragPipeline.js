/**
 * RAG PIPELINE - Let LLM understand and answer everything
 * No hardcoded paths for CPC, CPA, lists, etc.
 * One unified approach: Give LLM the data + question, let it answer
 */

import localEmbeddingService from './localEmbeddingService.js';
import vectorStore from './vectorStore.js';
import groqService from '../services/groqService.js';
import queryTransformer from './queryTransformer.js';

class RAGPipeline {
  
  async indexCampaignData(campaigns, month, companyId = 'default') {
    console.log(`[RAG] Indexing ${campaigns.length} campaigns for ${month}...`);
    if (!campaigns || campaigns.length === 0) return 0;

    const vectors = [];
    let skipped = 0;

    for (const campaign of campaigns) {
      if (!campaign.campaign) { skipped++; continue; }

      try {
        const text = this.createRichText(campaign, month);
        const vector = await localEmbeddingService.createEmbedding(text);

        vectors.push({
          vector,
          text: text.substring(0, 600),
          metadata: {
            month,
            campaignName: campaign.campaign,
            campaignType: campaign.campaign_type || 'Unknown',
            spend: campaign.cost || 0,
            conversions: campaign.conversions || 0,
            cpa: campaign.cost_per_conv || 0,
            ctr: campaign.ctr || 0,
            clicks: campaign.clicks || 0,
            impressions: campaign.impressions || 0,
            cpc: campaign.avg_cpc || 0,
            convRate: campaign.conv_rate || 0
          },
          companyId,
          month,
          campaignName: campaign.campaign
        });
      } catch (err) {
        console.error(`[RAG] Failed to embed ${campaign.campaign}:`, err.message);
        skipped++;
      }
    }

    if (vectors.length === 0) return 0;
    const added = await vectorStore.addVectors(vectors);
    console.log(`[RAG] ✅ Indexed ${added} for ${month} (skipped ${skipped})`);
    return added;
  }

  // Create rich, searchable text for each campaign
  createRichText(campaign, month) {
    return `MONTH: ${month}
CAMPAIGN: ${campaign.campaign}
TYPE: ${campaign.campaign_type || 'Unknown'}
STATE: ${campaign.campaign_state || 'Enabled'}

METRICS FOR ${month}:
- Spend: $${campaign.cost || 0}
- Conversions: ${campaign.conversions || 0}
- CPA (Cost Per Acquisition): $${campaign.cost_per_conv || 0}
- CPC (Cost Per Click): $${campaign.avg_cpc || 0}
- CTR (Click Through Rate): ${campaign.ctr || 0}%
- Clicks: ${campaign.clicks || 0}
- Impressions: ${campaign.impressions || 0}
- Conversion Rate: ${campaign.conv_rate || 0}%

SUMMARY: In ${month}, ${campaign.campaign} spent $${campaign.cost || 0} to get ${campaign.conversions || 0} conversions at $${campaign.cost_per_conv || 0} per conversion.`;
  }

  // Build complete monthly summary for context
  buildMonthlyContext(monthlyData) {
    if (!monthlyData || monthlyData.length === 0) return '';
    
    let context = '\n📊 COMPLETE MONTHLY DATA:\n';
    context += '═'.repeat(70) + '\n';
    
    for (const month of monthlyData) {
      const s = month.summary;
      if (!s) continue;
      context += `\n📅 ${month.month.toUpperCase()}:\n`;
      context += `   Spend: $${s.totalSpend?.toFixed(2) || 0}\n`;
      context += `   Conversions: ${s.totalConversions?.toLocaleString() || 0}\n`;
      context += `   Clicks: ${s.totalClicks?.toLocaleString() || 0}\n`;
      context += `   Avg CPA: $${s.avgCPA?.toFixed(2) || 0}\n`;
      context += `   Avg CPC: $${s.avgCPC?.toFixed(2) || 0}\n`;
      context += `   Avg CTR: ${s.avgCTR?.toFixed(2) || 0}%\n`;
      context += `   Campaigns: ${s.campaignCount || 0}\n`;
      
      if (s.campaignTypes) {
        context += `   Campaign Types:\n`;
        for (const [type, count] of Object.entries(s.campaignTypes)) {
          context += `      - ${type}: ${count}\n`;
        }
      }
    }
    context += '\n' + '═'.repeat(70);
    return context;
  }

  // ONE UNIFIED METHOD - Let LLM understand and answer everything
  async answerQuestion(question, companyId = 'default', sessionData = {}, chatHistory = []) {
    try {
      console.log(`\n[RAG] Question: "${question}"`);
      
      // Get relevant chunks via vector search
      let ragChunks = [];
      try {
        const queryVector = await localEmbeddingService.createEmbedding(question);
        ragChunks = await vectorStore.searchSimilar(queryVector, companyId, 20);
        console.log(`[RAG] Retrieved ${ragChunks.length} relevant chunks`);
      } catch (err) {
        console.warn('[RAG] Vector search failed:', err.message);
      }
      
      // Build complete context
      const monthlyContext = this.buildMonthlyContext(sessionData.monthlyData || []);
      const ragContext = this.buildRAGContext(ragChunks);
      
      // Get ALL data for comprehensive answers
      const allData = sessionData.fullData || [];
      const dataSummary = this.buildDataSummary(allData, sessionData);
      
      // Let the LLM understand and answer - NO hardcoded paths!
      const answer = await groqService.answerIntelligently(
        question,
        ragContext,
        monthlyContext,
        dataSummary,
        sessionData,
        chatHistory
      );
      
      return {
        answer: answer,
        sources: ragChunks.slice(0, 5).map(r => ({
          month: r.month,
          campaign: r.campaignName,
          relevance: (r.score * 100).toFixed(1)
        })),
        confidence: ragChunks.length > 5 ? 'high' : 'medium'
      };
      
    } catch (error) {
      console.error('[RAG] Pipeline error:', error);
      return {
        answer: `I encountered an error: ${error.message}. Please try again.`,
        sources: [],
        confidence: 'low'
      };
    }
  }
  
  buildRAGContext(results) {
    if (!results || results.length === 0) return '';
    return results.map((r, i) => 
      `[Result ${i+1}] ${r.month} - ${r.campaignName}\n${r.text}\n`
    ).join('\n---\n\n');
  }
  
  buildDataSummary(allData, sessionData) {
    if (!allData || allData.length === 0) return 'No data available';
    
    // Calculate totals
    const totalSpend = allData.reduce((s, c) => s + (c.cost || 0), 0);
    const totalConversions = allData.reduce((s, c) => s + (c.conversions || 0), 0);
    const totalClicks = allData.reduce((s, c) => s + (c.clicks || 0), 0);
    
    // Get unique months
    const months = [...new Set(allData.map(c => c.month))];
    
    return `TOTAL ACROSS ${months.length} MONTHS (${months.join(', ')}):
- Total Spend: $${totalSpend.toFixed(2)}
- Total Conversions: ${totalConversions.toLocaleString()}
- Total Clicks: ${totalClicks.toLocaleString()}
- Overall CPA: $${totalConversions > 0 ? (totalSpend / totalConversions).toFixed(2) : 0}
- Overall CPC: $${totalClicks > 0 ? (totalSpend / totalClicks).toFixed(2) : 0}`;
  }
  
  async getStats() {
    const count = await vectorStore.getCount();
    return { totalVectors: count };
  }
}

export default new RAGPipeline();
