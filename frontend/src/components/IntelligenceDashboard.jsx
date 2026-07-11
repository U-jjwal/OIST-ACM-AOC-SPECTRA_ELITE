import React, { useState } from 'react';
import { TrendingUp, Calendar, Target, Download, DollarSign, ShoppingBag, Brain, Database, Award, Zap, BarChart3 } from 'lucide-react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';

const IntelligenceDashboard = ({ analysis, onReset }) => {
  const [activeTab, setActiveTab] = useState('executive');
  const [chatQuestion, setChatQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  if (!analysis) return null;

  const { monthlySummaries, combinedTotals, executiveSummary, sessionId, monthsAnalyzed, companyStats, trends, llmTrendAnalysis } = analysis;

  const fmt = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
  const fmtNum = (v) => new Intl.NumberFormat('en-US').format(v);

  const handleAsk = async () => {
    if (!chatQuestion.trim()) return;
    setIsLoading(true);
    setChatHistory(prev => [...prev, { role: 'user', content: chatQuestion }]);
    try {
      const res = await axios.post('/api/analysis/ask', { question: chatQuestion, sessionId });
      setChatHistory(prev => [...prev, { role: 'assistant', content: res.data.answer, sources: res.data.sources }]);
      setChatQuestion('');
    } catch { setChatHistory(prev => [...prev, { role: 'assistant', content: 'Error. Please try again.' }]); }
    finally { setIsLoading(false); }
  };

  const exportReport = () => {
    const txt = `MARKETING INTELLIGENCE REPORT\n${'='.repeat(40)}\nGenerated: ${new Date().toLocaleString()}\nPeriod: ${monthsAnalyzed} months\n\nTOTALS:\n- Spend: ${fmt(combinedTotals.totalSpend)}\n- Conversions: ${fmtNum(combinedTotals.totalConversions)}\n- Avg CPA: ${fmt(combinedTotals.avgCPA)}\n- CTR: ${combinedTotals.avgCTR.toFixed(2)}%\n\nMONTHLY:\n${monthlySummaries.map(m=>`${m.month}: ${fmtNum(m.summary.totalConversions)} conv @ ${fmt(m.summary.avgCPA)} CPA`).join('\n')}\n\nEXECUTIVE SUMMARY:\n${executiveSummary}\n\n---\nMarketing Intelligence Platform`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    a.download = `marketing_report_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
  };

  const maxConv = Math.max(...monthlySummaries.map(m => m.summary.totalConversions), 1);

  return (
    <div className="intelligence-dashboard">
      <div className="dashboard-header">
        <div>
          <h2>📊 Marketing Intelligence Dashboard</h2>
          <div className="header-badges">
            <span className="badge"><Calendar size={14} /> {monthsAnalyzed} months</span>
            <span className="badge"><Database size={14} /> {companyStats?.totalVectors || 0} vectors</span>
            <span className="badge rag-badge"><Brain size={14} /> RAG Active</span>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={exportReport} className="btn-outline"><Download size={16} /> Export</button>
          <button onClick={onReset} className="btn-primary">+ New Analysis</button>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="executive-card">
        <div className="executive-header"><Award size={22} color="#10b981" /><h3>AI Executive Summary</h3></div>
        <div className="executive-content"><ReactMarkdown>{executiveSummary || 'Analysis complete.'}</ReactMarkdown></div>
      </div>

      {/* Metrics */}
      <div className="metrics-grid">
        {[
          { icon: <DollarSign size={20}/>, value: fmt(combinedTotals.totalSpend), label: 'Total Ad Spend', sub: 'All time' },
          { icon: <ShoppingBag size={20}/>, value: fmtNum(combinedTotals.totalConversions), label: 'Total Conversions', sub: `${monthsAnalyzed} months` },
          { icon: <Target size={20}/>, value: fmt(combinedTotals.avgCPA), label: 'Average CPA', sub: 'Cost per acquisition' },
          { icon: <TrendingUp size={20}/>, value: `${combinedTotals.avgCTR.toFixed(2)}%`, label: 'Average CTR', sub: 'Click-through rate' },
        ].map((m, i) => (
          <div key={i} className="metric-card">
            <div className="metric-icon">{m.icon}</div>
            <div className="metric-value">{m.value}</div>
            <div className="metric-label">{m.label}</div>
            <div className="metric-trend">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="chart-card">
        <h3>Monthly Conversions</h3>
        <div className="chart-bars">
          {monthlySummaries.map((m, i) => (
            <div key={i} className="chart-bar-container">
              <div className="chart-value">{fmtNum(m.summary.totalConversions)}</div>
              <div className="chart-bar" style={{ height: `${(m.summary.totalConversions / maxConv) * 100}%` }} />
              <div className="chart-label">{m.month.substring(0, 3)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {[['executive','Executive',<BarChart3 size={16}/>],['insights','Insights',<TrendingUp size={16}/>],['ai','AI Advisor',<Brain size={16}/>]].map(([k,l,ic])=>(
          <button key={k} className={`tab ${activeTab===k?'active':''}`} onClick={()=>setActiveTab(k)}>{ic} {l}</button>
        ))}
      </div>

      <div className="tab-content">
        {activeTab === 'executive' && (
          <div className="insight-grid">
            <div className="insight-card success">
              <h4>🏆 Top Period</h4>
              <p className="large">{monthlySummaries.reduce((b,m)=>m.summary.totalConversions>(b?.summary?.totalConversions||0)?m:b,null)?.month}</p>
              <small>{fmtNum(monthlySummaries.reduce((b,m)=>m.summary.totalConversions>(b?.summary?.totalConversions||0)?m:b,null)?.summary?.totalConversions||0)} conversions</small>
            </div>
            <div className="insight-card warning"><h4>📉 Attention</h4><p>Review campaigns with high CPA</p><small>Optimize underperformers</small></div>
            <div className="insight-card info"><h4>💡 Opportunity</h4><p>Scale best-performing campaigns</p><small>Potential ROI increase</small></div>
          </div>
        )}

        {activeTab === 'insights' && (
          <div className="insights-list">
            {llmTrendAnalysis && <div className="llm-analysis"><ReactMarkdown>{llmTrendAnalysis}</ReactMarkdown></div>}
            {trends?.summary?.map((s, i) => <div key={i} className="insight-item"><Zap color="#8b5cf6" /><p>{s}</p></div>)}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="chat-container">
            <div className="chat-messages">
              <div className="message assistant">
                <div className="message-avatar">🤖</div>
                <div className="message-content">
                  <strong>AI Marketing Analyst</strong>
                  <p>I've analyzed your {monthsAnalyzed} months of data. What would you like to know?</p>
                  <div className="suggestions">
                    {['🏆 Best product?','💰 Reduce waste?','📊 Budget advice?','📈 Compare months'].map((s,i)=>(
                      <button key={i} onClick={()=>setChatQuestion(s.slice(2).trim())}>{s}</button>
                    ))}
                  </div>
                </div>
              </div>
              {chatHistory.map((msg, i) => (
                <div key={i} className={`message ${msg.role}`}>
                  <div className="message-avatar">{msg.role === 'user' ? '👤' : '🤖'}</div>
                  <div className="message-content">
                    <strong>{msg.role === 'user' ? 'You' : 'AI Analyst'}</strong>
                    {msg.role === 'user' ? <p>{msg.content}</p> : <ReactMarkdown>{msg.content}</ReactMarkdown>}
                  </div>
                </div>
              ))}
              {isLoading && <div className="message assistant"><div className="message-avatar">🤖</div><div className="message-content"><div className="typing">Analyzing<span>.</span><span>.</span><span>.</span></div></div></div>}
            </div>
            <div className="chat-input-area">
              <input value={chatQuestion} onChange={e=>setChatQuestion(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleAsk()} placeholder="Ask anything about your data..." disabled={isLoading} />
              <button onClick={handleAsk} disabled={isLoading||!chatQuestion.trim()}>{isLoading?'...':'Send'}</button>
            </div>
          </div>
        )}
      </div>

      <div className="rag-footer"><Brain size={14} /><span>Powered by RAG — Your data is indexed for intelligent retrieval</span></div>
    </div>
  );
};

export default IntelligenceDashboard;
