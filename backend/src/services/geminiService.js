import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    this.model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  async generate(prompt) {
    const response = await this.ai.models.generateContent({
      model: this.model,
      contents: prompt,
      config: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      }
    });
    return response.text;
  }

  async testAPIKey() {
    try {
      const startTime = Date.now();
      const text = await this.generate("Say 'API key works!' in exactly 10 words");
      const responseTime = Date.now() - startTime;
      return {
        working: true,
        message: "✅ Gemini API key is valid!",
        responseTime: `${responseTime}ms`,
        model: this.model,
        testResponse: text
      };
    } catch (error) {
      let errorMessage = "";
      if (error.message?.includes('API key')) {
        errorMessage = "❌ Invalid Gemini API key. Check your GEMINI_API_KEY in .env file";
      } else if (error.message?.includes('quota')) {
        errorMessage = "❌ Quota exceeded. Gemini free tier gives 60 requests/minute";
      } else if (error.message?.includes('permission')) {
        errorMessage = "❌ API key doesn't have access to this model";
      } else {
        errorMessage = `❌ Error: ${error.message}`;
      }
      return { working: false, message: errorMessage, error: error.message };
    }
  }

  async analyzeCampaignData(data) {
    const summary = this.prepareDataSummary(data);
    const prompt = `
You are a senior Google Ads marketing analyst with 10+ years of experience. Analyze this campaign data and provide:

1. **Top 3 Performance Insights** (What's working well?)
2. **Top 3 Critical Issues** (What needs immediate attention?)
3. **Hidden Opportunities** (What's being missed?)
4. **Budget Efficiency Analysis** (Where is money being wasted or well-spent?)

Campaign Data Summary:
${summary}

Provide specific, actionable insights based on the actual numbers. Be direct and quantitative. Use bullet points for each section.
`;
    try {
      const text = await this.generate(prompt);
      return this.parseInsights(text);
    } catch (error) {
      console.error('Gemini API error:', error);
      return { error: "Unable to generate insights", fallback: this.generateFallbackInsights(data) };
    }
  }

  async generateExecutiveSummary(data) {
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
    const avgCPA = data.reduce((sum, c) => sum + (c.cost_per_conv || 0), 0) / data.length;
    const avgCTR = data.reduce((sum, c) => sum + (c.ctr || 0), 0) / data.length;
    const topCampaign = [...data].sort((a, b) => (b.conversions || 0) - (a.conversions || 0))[0];
    const worstCampaign = [...data].sort((a, b) => (a.cost_per_conv || Infinity) - (b.cost_per_conv || Infinity))[0];

    const prompt = `
Write a compelling executive summary (2-3 paragraphs) for a CMO based on these metrics:

Total Ad Spend: $${totalSpend.toFixed(2)}
Total Conversions: ${totalConversions}
Average CPA: $${avgCPA.toFixed(2)}
Average CTR: ${avgCTR.toFixed(2)}%
Top Campaign: ${topCampaign?.campaign} (${topCampaign?.conversions} conversions at $${topCampaign?.cost_per_conv?.toFixed(2)} CPA)
Worst Campaign: ${worstCampaign?.campaign} ($${worstCampaign?.cost_per_conv?.toFixed(2)} CPA)

Highlight: Overall performance, biggest win, biggest concern, most critical recommendation.
Be professional, confident, and action-oriented.
`;
    try {
      return await this.generate(prompt);
    } catch (error) {
      return this.generateFallbackExecutiveSummary(totalSpend, totalConversions, avgCPA, topCampaign);
    }
  }

  async generateActionPlan(data) {
    const prompt = `
Based on this Google Ads campaign data, create a specific 30-day action plan:

${this.prepareDataSummary(data)}

Provide:
1. **Week 1 Actions** (3-4 specific tasks)
2. **Week 2 Actions** (3-4 specific tasks)  
3. **Week 3-4 Actions** (3-4 strategic initiatives)
4. **Success Metrics** (How to measure progress)

Each action should be specific, actionable, and tied to the data.
`;
    try {
      return await this.generate(prompt);
    } catch (error) {
      return this.generateFallbackActionPlan(data);
    }
  }

  async analyzeTrends(monthlyData, trends, seasonalPatterns) {
    const monthlySummary = monthlyData.map(m =>
      `${m.month}: Spend $${m.summary.totalSpend.toFixed(2)}, ${m.summary.totalConversions} conversions, CPA $${m.summary.avgCPA.toFixed(2)}, CTR ${m.summary.avgCTR.toFixed(2)}%`
    ).join('\n');

    const prompt = `
You are a senior marketing analyst. Analyze this ${monthlyData.length} months of Google Ads data:

${monthlySummary}

Trends: CPA ${trends.trends.cpa.trend}, Conversions ${trends.trends.conversions.trend}, CTR ${trends.trends.ctr.trend}
Overall Direction: ${trends.direction}
${seasonalPatterns ? `Best month: ${seasonalPatterns.bestMonthForConversions?.month} (${seasonalPatterns.bestMonthForConversions?.conversions} conversions)` : ''}

Provide:
1. Executive Summary (What happened?)
2. Key Trends (Most important month-to-month changes)
3. Seasonal Insights (Best/worst months)
4. Strategic Recommendations (3-5 specific actions)

Be specific with month names and numbers.
`;
    try {
      return await this.generate(prompt);
    } catch (error) {
      return this.generateFallbackTrendAnalysis(trends, seasonalPatterns);
    }
  }

  async answerQuestion(question, data, chatHistory = []) {
    const summary = this.prepareDataSummary(data);
    const recentHistory = chatHistory.slice(-5).map(h => `Q: ${h.question}\nA: ${h.answer}`).join('\n\n');

    const prompt = `
You are a Google Ads expert answering questions about campaign data.

Campaign Data:
${summary}

${recentHistory ? `Previous conversation:\n${recentHistory}\n\n` : ''}

User Question: "${question}"

Provide a detailed, data-driven answer. Reference specific campaigns and numbers. If you don't know something, say so.
`;
    try {
      return await this.generate(prompt);
    } catch (error) {
      return "I'm having trouble accessing the Gemini API. Please check your API key configuration.";
    }
  }

  async answerTrendQuestion(question, monthlyData, trends, seasonalPatterns, monthlyCPCData = null) {
    // Build detailed per-month summary with ALL metrics
    const dataSummary = monthlyData.map(m => `
${m.month}: 
  Spend: $${m.summary.totalSpend?.toFixed(2) || 0}
  Conversions: ${m.summary.totalConversions || 0}
  CPA: $${m.summary.avgCPA?.toFixed(2) || 0}
  Clicks: ${m.summary.totalClicks?.toLocaleString() || 0}
  Impressions: ${m.summary.totalImpressions?.toLocaleString() || 0}
  CTR: ${m.summary.avgCTR?.toFixed(2) || 0}%
  CPC: $${m.summary.totalClicks > 0 ? (m.summary.totalSpend / m.summary.totalClicks).toFixed(2) : '0'}
  Campaigns: ${m.summary.campaignCount || 0}`).join('\n');

    // Build CPC summary if available
    let cpcSummary = '';
    if (monthlyCPCData && monthlyCPCData.length > 0) {
      const totalSpend = monthlyCPCData.reduce((s, m) => s + m.totalSpend, 0);
      const totalClicks = monthlyCPCData.reduce((s, m) => s + m.totalClicks, 0);
      const overallCPC = totalClicks > 0 ? totalSpend / totalClicks : 0;
      cpcSummary = `\nOVERALL (${monthlyCPCData.length} months): Total Spend=$${totalSpend.toFixed(2)}, Total Clicks=${totalClicks.toLocaleString()}, Overall Avg CPC=$${overallCPC.toFixed(2)}`;
    }

    const prompt = `
You are a Google Ads expert with access to complete campaign data.

CAMPAIGN DATA FOR ALL MONTHS:
${dataSummary}
${cpcSummary}

TRENDS:
- CPA: ${trends.trends?.cpa?.trend || 'stable'} (${trends.trends?.cpa?.totalPercentChange?.toFixed(1) || 0}% change)
- Conversions: ${trends.trends?.conversions?.trend || 'stable'} (${trends.trends?.conversions?.totalPercentChange?.toFixed(1) || 0}% change)
- CTR: ${trends.trends?.ctr?.trend || 'stable'}
- Overall: ${trends.direction || 'N/A'}

Best month: ${seasonalPatterns?.bestMonthForConversions?.month || 'N/A'}

USER QUESTION: "${question}"

IMPORTANT: You have ALL the data including Spend, Clicks, CPC (Spend/Clicks), CPA (Spend/Conversions), CTR, and Impressions per month. Answer directly using the numbers. Be specific with month names and dollar amounts.
`;
    try {
      return await this.generate(prompt);
    } catch (error) {
      // Fallback for CPC questions
      if (question.toLowerCase().includes('cpc') && monthlyCPCData?.length > 0) {
        let response = '**CPC Data by Month:**\n\n';
        for (const m of monthlyCPCData) {
          response += `📅 ${m.month}: Avg CPC = $${m.avgCPC.toFixed(2)} (Spend: $${m.totalSpend.toFixed(2)}, Clicks: ${m.totalClicks.toLocaleString()})\n`;
        }
        return response;
      }
      return `Based on your ${monthlyData.length} months of data: ${trends.trends?.conversions?.trend || 'stable'} conversion trend with ${trends.trends?.cpa?.trend || 'stable'} CPA. Best month: ${seasonalPatterns?.bestMonthForConversions?.month || 'N/A'}.`;
    }
  }

  prepareDataSummary(data) {
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
    const totalClicks = data.reduce((sum, c) => sum + (c.clicks || 0), 0);
    const totalImpressions = data.reduce((sum, c) => sum + (c.impressions || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
    const avgCPA = totalConversions > 0 ? totalSpend / totalConversions : 0;

    const topCampaigns = [...data]
      .sort((a, b) => (b.cost || 0) - (a.cost || 0))
      .slice(0, 5)
      .map(c => ({ name: c.campaign, spend: c.cost, conversions: c.conversions, cpa: c.cost_per_conv, ctr: c.ctr }));

    return JSON.stringify({ total_spend: totalSpend, total_clicks: totalClicks, total_impressions: totalImpressions, total_conversions: totalConversions, average_cpa: avgCPA, campaigns: topCampaigns }, null, 2);
  }

  parseInsights(response) {
    return { rawResponse: response, summary: response.split('\n').slice(0, 5).join(' ') };
  }

  generateFallbackInsights(data) {
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
    const avgCPA = totalConversions > 0 ? totalSpend / totalConversions : 0;
    return {
      error: null, fallback: true,
      summary: `Total spend of $${totalSpend.toFixed(2)} generated ${totalConversions} conversions at $${avgCPA.toFixed(2)} CPA.`,
      rawResponse: `Performance Summary:\n- Total Spend: $${totalSpend.toFixed(2)}\n- Total Conversions: ${totalConversions}\n- Average CPA: $${avgCPA.toFixed(2)}`
    };
  }

  generateFallbackExecutiveSummary(totalSpend, totalConversions, avgCPA, topCampaign) {
    return `📊 Executive Summary\n\nTotal ad spend of $${totalSpend.toFixed(2)} generated ${totalConversions} conversions at an average CPA of $${avgCPA.toFixed(2)}.\n\n${topCampaign?.campaign || 'Your top campaign'} is the best performer with ${topCampaign?.conversions || 0} conversions.\n\nRecommendation: Focus budget on top-performing campaigns and optimize or pause underperformers.`;
  }

  generateFallbackActionPlan() {
    return `30-Day Action Plan:\n\nWeek 1: Review and optimize top 3 campaigns by spend\nWeek 2: Pause or reduce budget on campaigns with CPA > average\nWeek 3: Test new ad creatives on underperforming campaigns\nWeek 4: Analyze results and adjust budgets accordingly\n\nSuccess Metrics: Monitor CPA, conversion rate, and ROAS weekly.`;
  }

  generateFallbackTrendAnalysis(trends, seasonalPatterns) {
    let analysis = "📊 MULTI-MONTH TREND ANALYSIS\n\n";
    if (trends.trends.cpa.trend === 'increasing') analysis += "⚠️ CPA is rising - investigate keyword efficiency.\n";
    else if (trends.trends.cpa.trend === 'decreasing') analysis += "✅ CPA is improving!\n";
    if (trends.trends.conversions.trend === 'increasing') analysis += "📈 Conversions growing month over month.\n";
    else if (trends.trends.conversions.trend === 'decreasing') analysis += "⚠️ Conversions declining.\n";
    if (seasonalPatterns) {
      analysis += `\n🎯 BEST: ${seasonalPatterns.bestMonthForConversions?.month} (${seasonalPatterns.bestMonthForConversions?.conversions} conversions)\n`;
      analysis += `💡 ${seasonalPatterns.recommendation}\n`;
    }
    return analysis;
  }
}
