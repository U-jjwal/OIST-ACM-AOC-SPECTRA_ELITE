import localEmbeddingService from './src/rag/localEmbeddingService.js';

async function test() {
  console.log('🧪 Testing Local Embedding Service\n');
  
  const success = await localEmbeddingService.test();
  
  if (success) {
    console.log('\n📝 Testing with campaign text...');
    const testCampaign = {
      campaign: "Test Campaign",
      campaign_type: "Search",
      cost: 1000,
      conversions: 50,
      cost_per_conv: 20,
      ctr: 5.5,
      clicks: 500,
      impressions: 10000,
      avg_cpc: 2
    };
    
    const text = localEmbeddingService.createCampaignText(testCampaign, "January");
    const embedding = await localEmbeddingService.createEmbedding(text);
    
    console.log(`\n✅ Embedding created!`);
    console.log(`   Text length: ${text.length} chars`);
    console.log(`   Vector dimension: ${embedding.length}`);
    console.log(`   First 10 values: [${embedding.slice(0, 10).map(v => v.toFixed(4)).join(', ')}]`);
  }
}

test().catch(console.error);
