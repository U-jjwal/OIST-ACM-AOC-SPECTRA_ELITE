import React, { useState } from 'react';
import { Mail, Lock, Building2, ArrowRight, Sparkles } from 'lucide-react';

const Login = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('demo@marketing.ai');
  const [password, setPassword] = useState('demo123');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // Demo mode - skip actual auth
    onLogin();
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="login-orb login-orb-1"></div>
        <div className="login-orb login-orb-2"></div>
        <div className="login-orb login-orb-3"></div>
      </div>
      <div className="login-card">
        <div className="login-logo">
          <svg width="48" height="48" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="url(#lg2)"/><path d="M8 22V14l4-4 4 6 4-8 4 12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="lg2" x1="0" y1="0" x2="32" y2="32"><stop stopColor="#667eea"/><stop offset="1" stopColor="#764ba2"/></linearGradient></defs></svg>
          <h2>Marketing Intelligence</h2>
          <p>AI-Powered Analytics Platform</p>
        </div>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="input-group">
              <Building2 size={18} />
              <input type="text" placeholder="Company Name" value={companyName} onChange={e => setCompanyName(e.target.value)} required />
            </div>
          )}
          <div className="input-group">
            <Mail size={18} />
            <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="input-group">
            <Lock size={18} />
            <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <p className="login-error">{error}</p>}
          <button type="submit" className="login-btn">
            <Sparkles size={18} />{isRegister ? 'Create Account' : 'Sign In'}<ArrowRight size={18} />
          </button>
        </form>

        <p className="login-toggle">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}
          <button onClick={() => setIsRegister(!isRegister)}>{isRegister ? 'Sign In' : 'Register'}</button>
        </p>
        <p className="demo-hint">Demo: demo@marketing.ai / demo123</p>
      </div>
    </div>
  );
};

export default Login;
