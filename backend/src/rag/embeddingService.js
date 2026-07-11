/**
 * EMBEDDING SERVICE
 * 
 * Converts text into vector embeddings using Google's Gemini API.
 * These embeddings are used for semantic search in the vector database.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";

class EmbeddingService {
  constructor() {
    // Initialize Gemini for embeddings (free tier works)
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // text-embedding-004 is the current working embedding model
    this.model = this.genAI.getGenerativeModel({ model: "text-embedding-004" });
  }

  /**
   * Creates a vector embedding for a text string
   * @param {string} text - The text to embed
   * @returns {Promise<Array>} Array of 768 numbers (the embedding)
   */
  async createEmbedding(text) {
    try {
      const result = await this.model.embedContent(text);
      return result.embedding.values;
    } catch (error) {
      console.error('Embedding error:', error);
      // Return random vector as fallback (prevents crash)
      return new Array(768).fill(0).map(() => Math.random() - 0.5);
    }
  }

  /**
   * Creates a rich text representation of a campaign for embedding
   * This includes ALL fields so the semantic search works well
   * @param {Object} campaign - Campaign data object
   * @param {string} month - Month of the campaign
   * @returns {string} Rich text description
   */
  createCampaignText(campaign, month) {
    return `
CAMPAIGN: ${campaign.campaign}
MONTH: ${month}
CAMPAIGN STATE: ${campaign.campaign_state || 'Enabled'}
CAMPAIGN TYPE: ${campaign.campaign_type || 'Unknown'}

PERFORMANCE METRICS:
- Ad Spend: $${campaign.cost || 0}
- Conversions: ${campaign.conversions || 0}
- Cost Per Conversion (CPA): $${campaign.cost_per_conv || 0}
- Click-Through Rate (CTR): ${campaign.ctr || 0}%
- Clicks: ${campaign.clicks || 0}
- Impressions: ${campaign.impressions || 0}
- Conversion Rate: ${campaign.conv_rate || 0}%
- Cost Per Click (CPC): $${campaign.avg_cpc || 0}
- View-through Conversions: ${campaign.viewthrough_conv || 0}

SUMMARY: In ${month}, the campaign "${campaign.campaign}" spent $${campaign.cost || 0} 
to generate ${campaign.conversions || 0} conversions at $${campaign.cost_per_conv || 0} per conversion.
The ad was shown ${campaign.impressions || 0} times and received ${campaign.clicks || 0} clicks 
(${campaign.ctr || 0}% CTR). Each click cost $${campaign.avg_cpc || 0}.
    `.trim();
  }
}

export default new EmbeddingService();
