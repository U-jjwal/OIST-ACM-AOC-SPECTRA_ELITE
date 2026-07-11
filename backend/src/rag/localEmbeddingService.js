import { pipeline } from '@xenova/transformers';

class LocalEmbeddingService {
  constructor() {
    this.extractor = null;
    this.initialized = false;
  }

  async initialize() {
    if (!this.initialized) {
      console.log('📦 Loading local embedding model...');
      this.extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      this.initialized = true;
      console.log('✅ Local embedding model ready!');
    }
  }

  async createEmbedding(text) {
    await this.initialize();
    const result = await this.extractor(text, { pooling: 'mean', normalize: true });
    return Array.from(result.data);
  }

  createCampaignText(campaign, month) {
    // Make the text more searchable for specific queries
    return `
Month: ${month}
Campaign Name: ${campaign.campaign}
Campaign Type: ${campaign.campaign_type}

${month} Performance for ${campaign.campaign}:
- Total Ad Spend in ${month}: $${campaign.cost}
- Total Conversions in ${month}: ${campaign.conversions}
- Cost Per Acquisition (CPA) in ${month}: $${campaign.cost_per_conv}
- Click Through Rate (CTR) in ${month}: ${campaign.ctr}%
- Total Clicks in ${month}: ${campaign.clicks}
- Total Impressions in ${month}: ${campaign.impressions}
- Cost Per Click (CPC) in ${month}: $${campaign.avg_cpc}
- Conversion Rate in ${month}: ${campaign.conv_rate}%

Key metrics for ${campaign.campaign} in ${month}: CPA=$${campaign.cost_per_conv}, CPC=$${campaign.avg_cpc}, Spend=$${campaign.cost}, Conversions=${campaign.conversions}
    `.trim();
  }
}

export default new LocalEmbeddingService();
