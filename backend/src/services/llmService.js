import OpenAI from 'openai';

export class LLMService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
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

Provide specific, actionable insights based on the actual numbers. Be direct and quantitative.
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are an expert PPC marketing analyst. Provide data-driven, actionable insights. Be specific and quantitative."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500
      });
      
      return this.parseInsights(response.choices[0].message.content);
    } catch (error) {
      console.error('OpenAI API error:', error);
      return {
        error: "Unable to generate LLM insights",
        fallback: "Check your OpenAI API key and try again."
      };
    }
  }

  async generateExecutiveSummary(data) {
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
    const avgCPA = data.reduce((sum, c) => sum + (c.cost_per_conv || 0), 0) / data.length;
    const avgCTR = data.reduce((sum, c) => sum + (c.ctr || 0), 0) / data.length;
    
    const topCampaign = data.sort((a, b) => (b.conversions || 0) - (a.conversions || 0))[0];
    const worstCampaign = data.sort((a, b) => (a.cost_per_conv || Infinity) - (b.cost_per_conv || Infinity))[0];
    
    const prompt = `
Write a compelling executive summary (2-3 paragraphs) for a CMO or business owner based on these metrics:

Total Ad Spend: $${totalSpend.toFixed(2)}
Total Conversions: ${totalConversions}
Average CPA: $${avgCPA.toFixed(2)}
Average CTR: ${avgCTR.toFixed(2)}%
Top Campaign: ${topCampaign?.campaign} (${topCampaign?.conversions} conversions at $${topCampaign?.cost_per_conv?.toFixed(2)} CPA)
Worst Campaign: ${worstCampaign?.campaign} (${worstCampaign?.cost_per_conv?.toFixed(2)} CPA)

Highlight:
- Overall performance assessment
- Biggest win
- Biggest concern
- Most critical recommendation (one sentence)

Make it professional, confident, and action-oriented.
`;
    
    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are a senior marketing analyst writing for C-level executives. Be concise, data-driven, and actionable."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.5,
        max_tokens: 800
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      return `Total spend of $${totalSpend.toFixed(2)} generated ${totalConversions} conversions at $${avgCPA.toFixed(2)} CPA. Focus on ${topCampaign?.campaign} which is performing best.`;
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
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are a hands-on PPC manager creating actionable plans. Be specific with budget percentages, campaign names, and concrete steps."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.6,
        max_tokens: 1200
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      return "Focus on optimizing top performers and pausing underperformers. Review search terms weekly and adjust bids based on conversion data.";
    }
  }

  async answerQuestion(question, data, chatHistory = []) {
    const summary = this.prepareDataSummary(data);
    const recentHistory = chatHistory.slice(-5).map(h => 
      `Q: ${h.question}\nA: ${h.answer}`
    ).join('\n\n');
    
    const prompt = `
You are a Google Ads expert answering questions about specific campaign data.

Campaign Data:
${summary}

${recentHistory ? `Previous conversation:\n${recentHistory}\n\n` : ''}

User Question: "${question}"

Provide a detailed, data-driven answer. Reference specific campaigns and numbers from the data. If you don't know something, say so instead of making it up.
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are a Google Ads expert. Answer based ONLY on the provided data. Be specific, reference campaign names and numbers. If data doesn't answer the question, say so clearly."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      return "I'm having trouble accessing the AI service. Please check your API key configuration.";
    }
  }

  prepareDataSummary(data) {
    const totalSpend = data.reduce((sum, c) => sum + (c.cost || 0), 0);
    const totalClicks = data.reduce((sum, c) => sum + (c.clicks || 0), 0);
    const totalImpressions = data.reduce((sum, c) => sum + (c.impressions || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (c.conversions || 0), 0);
    const avgCPA = totalConversions > 0 ? totalSpend / totalConversions : 0;
    const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
    
    // Get top 5 campaigns by spend
    const topCampaigns = data
      .sort((a, b) => (b.cost || 0) - (a.cost || 0))
      .slice(0, 5)
      .map(c => ({
        name: c.campaign,
        spend: c.cost,
        conversions: c.conversions,
        cpa: c.cost_per_conv,
        ctr: c.ctr,
        type: c.campaign_type
      }));
    
    // Get campaigns with issues
    const highCPACampaigns = data
      .filter(c => c.cost_per_conv > avgCPA * 1.5 && c.conversions > 0)
      .map(c => ({ name: c.campaign, cpa: c.cost_per_conv }));
    
    const lowCTRCampaigns = data
      .filter(c => c.ctr < 1 && c.impressions > 1000)
      .map(c => ({ name: c.campaign, ctr: c.ctr }));
    
    return JSON.stringify({
      summary: {
        total_spend: totalSpend,
        total_clicks: totalClicks,
        total_impressions: totalImpressions,
        total_conversions: totalConversions,
        average_cpa: avgCPA,
        average_ctr: avgCTR,
        number_of_campaigns: data.length
      },
      top_campaigns: topCampaigns,
      high_cpa_campaigns: highCPACampaigns.slice(0, 3),
      low_ctr_campaigns: lowCTRCampaigns.slice(0, 3),
      campaign_types: [...new Set(data.map(c => c.campaign_type))]
    }, null, 2);
  }

  parseInsights(llmResponse) {
    // Parse the LLM response into structured sections
    const sections = {
      performance: [],
      issues: [],
      opportunities: [],
      budget: []
    };
    
    // Simple parsing logic - can be enhanced
    const lines = llmResponse.split('\n');
    let currentSection = null;
    
    for (const line of lines) {
      if (line.includes('Performance') || line.includes('working well')) {
        currentSection = 'performance';
      } else if (line.includes('Critical') || line.includes('Issue')) {
        currentSection = 'issues';
      } else if (line.includes('Opportunities') || line.includes('Hidden')) {
        currentSection = 'opportunities';
      } else if (line.includes('Budget') || line.includes('Efficiency')) {
        currentSection = 'budget';
      } else if (line.trim().startsWith('-') || line.trim().startsWith('•') || line.trim().match(/^\d+\./)) {
        if (currentSection && sections[currentSection]) {
          sections[currentSection].push(line.trim());
        }
      }
    }
    
    return {
      rawResponse: llmResponse,
      structured: sections,
      summary: sections.performance.slice(0, 2).join(' ')
    };
  }

  async analyzeTrends(monthlyData, trends, seasonalPatterns) {
    const monthlySummary = monthlyData.map(m => `
    ${m.month}:
    - Spend: $${m.summary.totalSpend.toFixed(2)}
    - Conversions: ${m.summary.totalConversions}
    - CPA: $${m.summary.avgCPA.toFixed(2)}
    - CTR: ${m.summary.avgCTR.toFixed(2)}%
    `).join('\n');
    
    const prompt = `
You are a senior marketing analyst. Analyze these ${monthlyData.length} months of Google Ads data and provide:

**MONTHLY DATA:**
${monthlySummary}

**TRENDS DETECTED:**
- CPA Trend: ${trends.trends.cpa.trend} (${trends.trends.cpa.monthOverMonth.map(c => `${c.percentChange.toFixed(1)}%`).join(' → ')})
- Conversions Trend: ${trends.trends.conversions.trend}
- CTR Trend: ${trends.trends.ctr.trend}

**SEASONAL PATTERNS:**
${JSON.stringify(seasonalPatterns, null, 2)}

**OVERALL DIRECTION:** ${trends.direction}

Please provide:
1. **Executive Summary** (What happened over these months?)
2. **Key Trends** (Most important changes month-to-month)
3. **Seasonal Insights** (Which months perform best/worst?)
4. **Forecast** (What to expect next month based on trends)
5. **Strategic Recommendations** (3-5 specific actions)
`;
    
    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are a senior marketing analyst specializing in multi-month trend analysis."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      return this.generateFallbackTrendAnalysis(trends, seasonalPatterns);
    }
  }

  generateFallbackTrendAnalysis(trends, seasonalPatterns) {
    let analysis = "📊 MULTI-MONTH TREND ANALYSIS\n\n";
    
    if (trends.trends.cpa.trend === 'increasing') {
      analysis += "⚠️ CPA is rising - investigate keyword efficiency and landing pages.\n";
    } else if (trends.trends.cpa.trend === 'decreasing') {
      analysis += "✅ CPA is improving - great job optimizing efficiency!\n";
    }
    
    if (trends.trends.conversions.trend === 'increasing') {
      analysis += "📈 Conversions are growing month over month - scale winning campaigns.\n";
    } else if (trends.trends.conversions.trend === 'decreasing') {
      analysis += "⚠️ Conversions are declining - check tracking and competition.\n";
    }
    
    if (seasonalPatterns) {
      analysis += `\n🎯 BEST MONTH: ${seasonalPatterns.bestMonthForConversions?.month} with ${seasonalPatterns.bestMonthForConversions?.conversions} conversions\n`;
      analysis += `📉 WORST MONTH: ${seasonalPatterns.worstMonthForConversions?.month}\n`;
      analysis += `💡 Recommendation: ${seasonalPatterns.recommendation}\n`;
    }
    
    return analysis;
  }

  async answerTrendQuestion(question, monthlyData, trends, seasonalPatterns) {
    const dataSummary = monthlyData.map(m => `
    ${m.month}: ${m.summary.totalConversions} convs at $${m.summary.avgCPA.toFixed(2)} CPA
    `).join('\n');
    
    const prompt = `
Based on this multi-month Google Ads data:

${dataSummary}

Trends: CPA ${trends.trends.cpa.trend}, Conversions ${trends.trends.conversions.trend}
Best month: ${seasonalPatterns?.bestMonthForConversions?.month || 'N/A'}

Answer this question: "${question}"

Provide specific, data-driven answer with month names and numbers.
`;
    
    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        max_tokens: 1000
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      return `Based on your ${monthlyData.length} months of data: ${trends.trends.conversions.trend} conversion trend with ${trends.trends.cpa.trend} CPA. The best month was ${seasonalPatterns?.bestMonthForConversions?.month || 'N/A'}.`;
    }
  }
}
