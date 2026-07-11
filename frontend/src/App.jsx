import React, { useState, useCallback, useMemo, useEffect } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';
import ReactMarkdown from 'react-markdown';
import { 
  TrendingUp, Target, BarChart3, Brain, Send,
  DollarSign, ShoppingBag, Users, Database, 
  Upload, Calendar, FileSpreadsheet, X, Loader2,
  AlertCircle, CheckCircle, MessageCircle, ArrowUpRight, ArrowDownRight,
  LayoutDashboard, Megaphone, Settings, Link2
} from 'lucide-react';
import MetricsChart from './components/MetricsChart.jsx';
import Connectors from './components/Connectors.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import './App.css';

// Month parser utility
const parseMonthYear = (filename) => {
  const name = filename.toLowerCase();
  const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  
  let monthIndex = -1;
  let year = new Date().getFullYear();

  for (let i = 0; i < months.length; i++) {
    if (name.includes(months[i])) { monthIndex = i; break; }
  }
  if (monthIndex === -1) {
    for (let i = 0; i < shortMonths.length; i++) {
      if (name.includes(shortMonths[i])) { monthIndex = i; break; }
    }
  }

  const yearMatch = name.match(/20\d{2}/);
  if (yearMatch) year = parseInt(yearMatch[0]);

  if (monthIndex === -1) return { label: name, date: new Date(year, 0, 1) };
  
  const date = new Date(year, monthIndex, 1);
  return {
    label: date.toLocaleString('default', { month: 'long', year: 'numeric' }),
    date
  };
};

function App() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [groqStatus, setGroqStatus] = useState(null);
  const [isThinking, setIsThinking] = useState(false);
  const [parsedExecSummary, setParsedExecSummary] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [showUploadModal, setShowUploadModal] = useState(false);

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map(file => {
      const parsed = parseMonthYear(file.name);
      return { file, label: parsed.label, date: parsed.date, status: 'pending' };
    });
    setFiles(prev => {
      const combined = [...prev, ...newFiles];
      return combined.sort((a, b) => a.date - b.date);
    });
    setShowUploadModal(true);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxFiles: 12,
    noClick: analysis !== null // Disable clicking on root if analysis is loaded, use button instead
  });

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const testGroqConnection = async () => {
    setGroqStatus('testing');
    try {
      const response = await axios.get('/api/analysis/test-groq');
      if (response.data.success) {
        setGroqStatus('success');
        setTimeout(() => setGroqStatus(null), 3000);
      } else {
        setGroqStatus('failed');
      }
    } catch (error) {
      setGroqStatus('failed');
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setFiles(files.map(f => ({ ...f, status: 'parsing' })));
    setLoading(true);

    const formData = new FormData();
    files.forEach(f => formData.append('files', f.file));
    if (sessionId) {
      formData.append('sessionId', sessionId);
    }

    try {
      const response = await axios.post('/api/analysis/upload-multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const data = response.data;
      
      let execSummaryObj = null;
      try {
        let cleanJson = data.executiveSummary;
        if(cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/```json/g, '').replace(/```/g, '');
        execSummaryObj = JSON.parse(cleanJson);
      } catch (e) {
        console.warn("Failed to parse executive summary JSON", e);
        execSummaryObj = { assessment: data.executiveSummary, wins: [], concerns: [], recommendations: [] };
      }
      setParsedExecSummary(execSummaryObj);

      data.monthlySummaries = data.monthlySummaries.map(m => {
        const p = parseMonthYear(m.month);
        return { ...m, label: p.label, date: p.date };
      }).sort((a, b) => a.date - b.date);

      setFiles(files.map(f => ({ ...f, status: 'indexed' })));
      setAnalysis(data);
      setSessionId(data.sessionId);
      
      // Handle incremental toasts
      if (data.fileResults && data.fileResults.length > 0) {
        data.fileResults.forEach(r => {
          if (r.action === 'replaced') {
            addToast(`↻ ${r.month} data updated (${r.rows} rows)`, 'success');
          } else {
            addToast(`✅ ${r.month} added (${r.rows} rows)`, 'success');
          }
        });
      }

      if (!sessionId) {
        setChatHistory([{
          role: 'assistant',
          content: `✅ I've analyzed your campaign data. Ask me anything about your performance.`
        }]);
      }
      
      setTimeout(() => {
        setShowUploadModal(false);
        setFiles([]);
      }, 1000);
    } catch (error) {
      setFiles(files.map(f => ({ ...f, status: 'error' })));
      addToast('Upload failed: ' + (error.response?.data?.error || error.message), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAskQuestion = async (prefill) => {
    const q = prefill || chatQuestion;
    if (!q.trim()) return;
    if (!sessionId) return;

    setChatHistory(prev => [...prev, { role: 'user', content: q }]);
    if(!prefill) setChatQuestion('');
    setIsThinking(true);

    try {
      if (q === "I'm starting a new campaign — how much should I spend?") {
        const response = await axios.post('/api/analysis/advise-new-campaign', {
          sessionId: sessionId
        });
        setChatHistory(prev => [...prev, { 
          role: 'assistant', 
          type: 'advisor-card',
          content: response.data
        }]);
      } else {
        const response = await axios.post('/api/analysis/ask', {
          question: q,
          sessionId: sessionId
        });
        
        setChatHistory(prev => [...prev, { 
          role: 'assistant', 
          content: response.data.answer 
        }]);
      }
    } catch (error) {
      setChatHistory(prev => [...prev, { 
        role: 'assistant', 
        content: 'Error: ' + (error.response?.data?.error || error.message) 
      }]);
    } finally {
      setIsThinking(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(value);
  };

  const suggestedQuestions = [
    "I'm starting a new campaign — how much should I spend?",
    "Which campaign had the highest CPA?",
    "Compare the first month vs the last month",
    "Show me month-over-month spend trends"
  ];

  return (
    <div className="app-layout" {...getRootProps()}>
      <input {...getInputProps()} />
      
      {/* Toast Container */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {t.message}
          </div>
        ))}
      </div>

      {analysis && (
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="logo-icon"><BarChart3 size={24} /></div>
            <h2>MarketingOS</h2>
          </div>
          <nav className="sidebar-nav">
            <button className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
              <LayoutDashboard size={18} /> Overview
            </button>
            <button className={`nav-item ${activeTab === 'campaigns' ? 'active' : ''}`} onClick={() => setActiveTab('campaigns')}>
              <Megaphone size={18} /> Campaigns
            </button>
            <button className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
              <Brain size={18} /> AI Analyst
            </button>
            <button className={`nav-item ${activeTab === 'connectors' ? 'active' : ''}`} onClick={() => setActiveTab('connectors')}>
              <Link2 size={18} /> Connectors
            </button>
          </nav>
          <div className="sidebar-footer">
            <div className="connection-status">
              <div className="status-dot success"></div>
              <span>1 source connected</span>
            </div>
            <button className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
              <Settings size={18} /> Settings
            </button>
          </div>
        </aside>
      )}

      <main className={`main-content ${!analysis ? 'empty-state' : ''}`}>
        {/* Top Bar */}
        {analysis && (
          <header className="top-bar">
            <h2>
              {activeTab === 'overview' && 'Overview'}
              {activeTab === 'campaigns' && 'Campaigns'}
              {activeTab === 'chat' && 'AI Analyst'}
              {activeTab === 'connectors' && 'Connectors'}
              {activeTab === 'settings' && 'Settings'}
            </h2>
            <div className="top-bar-actions">
              <span className="months-badge">{analysis.monthsAnalyzed} months analyzed</span>
              <button className="btn-outline" onClick={testGroqConnection} title="Test Connection">
                <div className={`status-dot ${groqStatus || 'idle'}`}></div>
                {groqStatus === 'testing' ? 'Testing...' : groqStatus === 'success' ? 'Groq Active' : groqStatus === 'failed' ? 'Fell back to local' : 'System Status'}
              </button>
              <button className="btn-primary" onClick={() => setShowUploadModal(true)}>
                <Upload size={16} /> Upload Data
              </button>
            </div>
          </header>
        )}

        <div className="page-content">
          {!analysis ? (
            <div className="upload-container">
              <div className="upload-header">
                <div className="logo-icon hero-icon"><BarChart3 size={48} /></div>
                <h2>Marketing Intelligence</h2>
                <p>Upload your CSV or Excel files to generate an AI-powered dashboard.</p>
              </div>
              
              <div className={`dropzone ${isDragActive ? 'active' : ''}`}>
                <div className="dropzone-inner">
                  <Upload size={32} />
                  <h3>{isDragActive ? 'Drop files here' : 'Click or drag files here'}</h3>
                  <p>Support for CSV, XLS, XLSX</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="dashboard-view animate-fade-in">
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-label">TOTAL SPEND</div>
                      <div className="stat-value">{formatCurrency(analysis.combinedTotals.totalSpend)}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">CONVERSIONS</div>
                      <div className="stat-value">{analysis.combinedTotals.totalConversions.toLocaleString()}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">AVG CPA</div>
                      <div className="stat-value">{formatCurrency(analysis.combinedTotals.avgCPA)}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-label">AVG CPC</div>
                      <div className="stat-value">{formatCurrency(analysis.combinedTotals.avgCPC)}</div>
                    </div>
                  </div>

                  <div className="dashboard-row">
                    <div className="dashboard-col flex-2">
                      <div className="card metrics-card">
                        <div className="card-header">
                          <h3>Performance Trends</h3>
                        </div>
                        <div className="card-body">
                          <MetricsChart data={analysis.monthlySummaries} fullData={analysis.fullData} />
                        </div>
                      </div>
                    </div>
                    
                    <div className="dashboard-col flex-1">
                      {parsedExecSummary && (
                        <div className="card exec-card h-full">
                          <div className="card-header">
                            <h3>Executive Summary</h3>
                          </div>
                          <div className="card-body">
                            <div className="assessment markdown-content">
                              <ReactMarkdown>{parsedExecSummary.assessment}</ReactMarkdown>
                            </div>
                            
                            {parsedExecSummary.wins?.length > 0 && (
                              <div className="summary-section wins">
                                <h4>Key Wins</h4>
                                <ul>
                                  {parsedExecSummary.wins.map((w, i) => <li key={i}><CheckCircle size={14}/> <span>{w}</span></li>)}
                                </ul>
                              </div>
                            )}

                            {parsedExecSummary.concerns?.length > 0 && (
                              <div className="summary-section concerns">
                                <h4>Concerns</h4>
                                <ul>
                                  {parsedExecSummary.concerns.map((c, i) => <li key={i}><AlertCircle size={14}/> <span>{c}</span></li>)}
                                </ul>
                              </div>
                            )}

                            {parsedExecSummary.recommendations?.length > 0 && (
                              <div className="summary-section recommendations">
                                <h4>Recommendations</h4>
                                <ol>
                                  {parsedExecSummary.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                                </ol>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'campaigns' && (
                <div className="dashboard-view animate-fade-in">
                  <Leaderboard fullData={analysis.fullData} />
                  
                  <div className="card mt-24">
                    <div className="card-header">
                      <h3>Monthly Breakdown</h3>
                    </div>
                    <div className="table-responsive">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Month</th>
                            <th className="align-right">Spend</th>
                            <th className="align-right">Conversions</th>
                            <th className="align-right">CPA</th>
                            <th className="align-right">CPC</th>
                            <th className="align-right">CTR</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analysis.monthlySummaries.map((m, i) => (
                            <tr key={i}>
                              <td className="font-medium">{m.label}</td>
                              <td className="align-right">{formatCurrency(m.summary.totalSpend)}</td>
                              <td className="align-right">{m.summary.totalConversions.toLocaleString()}</td>
                              <td className="align-right">{formatCurrency(m.summary.avgCPA)}</td>
                              <td className="align-right">{formatCurrency(m.summary.avgCPC)}</td>
                              <td className="align-right">{m.summary.avgCTR.toFixed(2)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'connectors' && (
                <div className="animate-fade-in">
                  <Connectors />
                </div>
              )}
              
              {activeTab === 'settings' && (
                <div className="animate-fade-in">
                  <div className="card">
                    <div className="card-header"><h3>Platform Settings</h3></div>
                    <div className="card-body">
                      <p className="text-muted">Settings and configuration options will appear here.</p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'chat' && (
                <div className="chat-view animate-fade-in">
                  <div className="chat-messages">
                    {chatHistory.length === 1 && (
                      <div className="chat-suggestions">
                        {suggestedQuestions.map((q, i) => (
                          <button key={i} className="suggestion-chip" onClick={() => handleAskQuestion(q)}>
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                    {chatHistory.map((msg, idx) => {
                      if (msg.type === 'advisor-card') {
                        return (
                          <div key={idx} className={`chat-bubble-wrapper ${msg.role}`}>
                            <div className="chat-avatar">AI</div>
                            <div className="advisor-card">
                              <div className="advisor-section warning">
                                <div className="advisor-header"><AlertCircle size={16}/> <span>Past mistake to avoid</span></div>
                                <p><strong>{msg.content.analysis.worstCampaignName}</strong> burned an estimated ${msg.content.analysis.worstWastedSpend.toLocaleString()} in wasted spend.</p>
                                <p className="advisor-text">{msg.content.advice.worstMistake}</p>
                              </div>
                              <div className="advisor-section success">
                                <div className="advisor-header"><CheckCircle size={16}/> <span>What worked</span></div>
                                <p><strong>{msg.content.analysis.bestCampaignName}</strong> had the best performance.</p>
                                <p className="advisor-text">{msg.content.advice.bestPractice}</p>
                              </div>
                              <div className="advisor-section primary">
                                <div className="advisor-header"><DollarSign size={16}/> <span>Recommended starting budget</span></div>
                                <div className="advisor-budget">${msg.content.analysis.recommendedBudget.toLocaleString()}</div>
                                <p className="advisor-text">{msg.content.advice.budgetReasoning}</p>
                              </div>
                              <div className="advisor-section watch">
                                <div className="advisor-header"><MessageCircle size={16}/> <span>Watch for (Week 1)</span></div>
                                <p className="advisor-text">{msg.content.advice.warningSign}</p>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={idx} className={`chat-bubble-wrapper ${msg.role}`}>
                          <div className="chat-avatar">{msg.role === 'user' ? 'U' : 'AI'}</div>
                          <div className="chat-bubble markdown-content">
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        </div>
                      );
                    })}
                    {isThinking && (
                      <div className="chat-bubble-wrapper assistant">
                        <div className="chat-avatar">AI</div>
                        <div className="chat-bubble thinking">
                          <div className="dot"></div>
                          <div className="dot"></div>
                          <div className="dot"></div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="chat-input">
                    <input
                      type="text"
                      value={chatQuestion}
                      onChange={(e) => setChatQuestion(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAskQuestion()}
                      placeholder="Ask a question about your data..."
                      disabled={isThinking}
                    />
                    <button onClick={() => handleAskQuestion()} disabled={isThinking || !chatQuestion.trim()}>
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Upload Modal for Incremental Appends */}
      {(showUploadModal || (!analysis && files.length > 0)) && (
        <div className="modal-overlay">
          <div className="modal upload-modal">
            <div className="modal-header">
              <h3>Upload Data</h3>
              {analysis && (
                <button className="close-btn" onClick={() => { setShowUploadModal(false); setFiles([]); }}>
                  <X size={20} />
                </button>
              )}
            </div>
            <div className="modal-body">
              {!isDragActive && files.length === 0 && (
                <div className="upload-placeholder">
                  <p>Drag and drop files onto the screen to add them.</p>
                </div>
              )}
              {files.length > 0 && (
                <div className="file-list-card" style={{ marginTop: 0, border: 'none', background: 'transparent', padding: 0 }}>
                  <div className="file-list">
                    {files.map((f, index) => (
                      <div key={index} className="file-item">
                        <div className="file-item-left">
                          <FileSpreadsheet size={18} />
                          <span className="file-label">{f.label}</span>
                          <span className="file-name">({f.file.name})</span>
                        </div>
                        <div className="file-item-right">
                          {f.status === 'pending' && <span className="file-status">Ready</span>}
                          {f.status === 'parsing' && <Loader2 size={16} className="spinning text-accent" />}
                          {f.status === 'indexed' && <CheckCircle size={16} className="text-success" />}
                          {f.status === 'error' && <AlertCircle size={16} className="text-danger" />}
                          <button onClick={() => removeFile(index)} className="remove-btn"><X size={16} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={handleUpload} disabled={loading || files.length === 0} className="btn-primary">
                {loading ? <><Loader2 size={18} className="spinning" /> Processing...</> : 'Upload & Analyze'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
