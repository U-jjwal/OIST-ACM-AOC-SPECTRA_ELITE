import groqService from './groqService.js';

class CampaignAdvisor {
  
  analyzeCampaignHistory(campaigns) {
    if (!campaigns || campaigns.length === 0) return null;

    const average = (arr) => arr.reduce((a,b) => a + b, 0) / (arr.length || 1);
    const sum = (arr) => arr.reduce((a,b) => a + b, 0);

    const avgCPA = average(campaigns.map(c => c.cost_per_conv || 0));
    const avgCTR = average(campaigns.map(c => c.ctr || 0));
    const totalSpend = sum(campaigns.map(c => c.cost || 0));
    const totalConversions = sum(campaigns.map(c => c.conversions || 0));

    const scored = campaigns.map(c => {
      const cpa = c.cost_per_conv || 0;
      const cpaDeviation = avgCPA > 0 ? (cpa - avgCPA) / avgCPA : 0;
      const wastedSpendEstimate = cpa > avgCPA
        ? Math.round((c.cost || 0) * (cpaDeviation / (1 + cpaDeviation)))
        : 0;
      return {
        ...c,
        cpaDeviationPct: Math.round(cpaDeviation * 100),
        wastedSpendEstimate,
        verdict: cpaDeviation > 0.15 ? "underperformer"
               : cpaDeviation < -0.15 ? "top_performer"
               : "average",
      };
    });

    const worst = [...scored].sort((a, b) => b.wastedSpendEstimate - a.wastedSpendEstimate)[0] || scored[0];
    const best = [...scored].sort((a, b) => (a.cost_per_conv || 0) - (b.cost_per_conv || 0))[0] || scored[0];

    const topPerformers = scored.filter(c => c.verdict === "top_performer");
    const avgSpend = average(campaigns.map(c => c.cost || 0));
    const recommendedStartBudget = topPerformers.length
      ? Math.round(average(topPerformers.map(c => c.cost || 0)) * 0.6)
      : Math.round(avgSpend * 0.5);

    return { avgCPA, avgCTR, totalSpend, totalConversions, scored, worst, best, recommendedStartBudget };
  }

  buildCampaignAdvisorPrompt(analysis) {
    return `You are a marketing budget advisor. Below are PRE-CALCULATED facts from ${analysis.scored.length} months of real campaign data. Do not invent or recalculate any numbers — only use the ones provided.
The user is about to launch a NEW campaign and wants a data-backed recommendation.

FACTS:
- Average CPA across all past campaigns: $${analysis.avgCPA.toFixed(2)}
- Average CTR: ${analysis.avgCTR.toFixed(2)}%
- Worst-performing campaign: "${analysis.worst.campaign}" (${analysis.worst.month}) —
  CPA was ${analysis.worst.cpaDeviationPct}% above average, an estimated $${analysis.worst.wastedSpendEstimate} was likely wasted spend.
- Best-performing campaign: "${analysis.best.campaign}" (${analysis.best.month}) —
  CPA of $${(analysis.best.cost_per_conv || 0).toFixed(2)}, the strongest return in the dataset.
- Recommended conservative starting budget for a new campaign: $${analysis.recommendedStartBudget}

TASK: Write a short, direct recommendation covering:
1. What went wrong in the worst campaign, in plain language (one likely cause)
2. What the best campaign did right
3. A specific starting budget for the new campaign and why that number, referencing the facts above
4. One concrete warning sign to watch for in week 1 that would indicate the new campaign is repeating the worst campaign's mistake

You MUST output your response strictly as JSON with this exact structure, with no markdown formatting around it:
{
  "worstMistake": "String",
  "bestPractice": "String",
  "recommendedBudget": "Number (just the integer, e.g. 500)",
  "budgetReasoning": "String",
  "warningSign": "String"
}`;
  }

  async getAdvice(campaigns) {
    const analysis = this.analyzeCampaignHistory(campaigns);
    if (!analysis) return null;
    
    const prompt = this.buildCampaignAdvisorPrompt(analysis);
    const responseText = await groqService.generateResponse(prompt, "You are a senior marketing analyst. Return ONLY valid JSON, no extra text.");
    
    try {
      let cleanJson = responseText;
      if(cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/```json/g, '').replace(/```/g, '');
      const adviceJson = JSON.parse(cleanJson);
      return {
        analysis,
        advice: adviceJson
      };
    } catch (e) {
      console.error("Failed to parse advisor JSON", e);
      return null;
    }
  }
}

export default new CampaignAdvisor();
