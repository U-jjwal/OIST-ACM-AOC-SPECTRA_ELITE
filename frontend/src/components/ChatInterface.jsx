import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { askQuestion } from '../services/api.js';

const ChatInterface = ({ sessionId }) => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your Google Ads AI analyst. Ask me anything about your campaign data — performance, budget allocation, optimization strategies, and more." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const suggestions = [
    "Which campaign has the best ROI?",
    "Where am I wasting budget?",
    "How can I improve my CTR?",
    "What should I optimize first?"
  ];

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = async (text) => {
    const q = text || input.trim();
    if (!q || loading) return;
    setMessages(prev => [...prev, { role: 'user', content: q }]);
    setInput('');
    setLoading(true);
    try {
      const res = await askQuestion(q, sessionId);
      setMessages(prev => [...prev, { role: 'assistant', content: res.answer }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="chat-section" id="chat-section">
      <div className="chat-header">
        <div className="chat-header-dot" />
        <h3>AI Campaign Assistant</h3>
        <span style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>{messages.length - 1} messages</span>
      </div>
      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.role}`}>
            {msg.role === 'assistant' ? <div className="markdown-content"><ReactMarkdown>{msg.content}</ReactMarkdown></div> : msg.content}
          </div>
        ))}
        {loading && <div className="chat-typing"><span /><span /><span /></div>}
        <div ref={messagesEndRef} />
      </div>
      {messages.length === 1 && (
        <div className="chat-suggestions">
          {suggestions.map((s, i) => <button key={i} className="chat-suggestion" onClick={() => handleSend(s)}>{s}</button>)}
        </div>
      )}
      <div className="chat-input-area">
        <input className="chat-input" id="chat-input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} placeholder="Ask about your campaign data..." disabled={loading} />
        <button className="chat-send" onClick={() => handleSend()} disabled={loading || !input.trim()} id="chat-send-btn">{loading ? '...' : 'Send'}</button>
      </div>
    </div>
  );
};

export default ChatInterface;
