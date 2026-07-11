import React, { useState } from 'react';
import { Database, Link2, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

const CONNECTORS = [
  { id: 'google-ads', name: 'Google Ads', status: 'not_connected', type: 'oauth' },
  { id: 'salesforce', name: 'Salesforce', status: 'not_connected', type: 'oauth' },
  { id: 'csv', name: 'CSV / Excel Upload', status: 'connected', type: 'local', lastSync: 'Just now' },
];

const Connectors = () => {
  const [connectors, setConnectors] = useState(CONNECTORS);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeConnector, setActiveConnector] = useState(null);
  const [loading, setLoading] = useState(false);

  const openModal = (connector) => {
    setActiveConnector(connector);
    setModalOpen(true);
  };

  const handleAuthorize = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setConnectors(prev => prev.map(c => {
        if (c.id === activeConnector.id) {
          return { ...c, status: 'pending' };
        }
        return c;
      }));
      setModalOpen(false);
    }, 1500);
  };

  return (
    <div className="connectors-view">
      <div className="card">
        <div className="card-header">
          <h3>Data Sources & Integrations</h3>
        </div>
        <div className="card-body">
          <div className="connectors-grid">
            {connectors.map(c => (
              <div key={c.id} className="connector-card">
                <div className="connector-icon">
                  {c.id === 'csv' ? <Database size={24} /> : <Link2 size={24} />}
                </div>
                <div className="connector-info">
                  <h4>{c.name}</h4>
                  {c.status === 'connected' && <span className="badge badge-success">Connected</span>}
                  {c.status === 'pending' && <span className="badge badge-warning">Pending Approval</span>}
                  {c.status === 'not_connected' && <span className="badge badge-default">Not Connected</span>}
                  
                  {c.lastSync && <div className="last-sync">Last sync: {c.lastSync}</div>}
                  {c.status === 'pending' && <div className="last-sync">(sandbox mode)</div>}
                </div>
                <div className="connector-action">
                  {c.status === 'not_connected' && (
                    <button onClick={() => openModal(c)} className="btn-outline">Connect</button>
                  )}
                  {c.status === 'pending' && (
                    <button disabled className="btn-outline disabled">Pending...</button>
                  )}
                  {c.status === 'connected' && (
                    <button disabled className="btn-outline disabled">Active</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Connect {activeConnector?.name}</h3>
            </div>
            <div className="modal-body">
              <p>Grant Marketing Intelligence access to your {activeConnector?.name} account:</p>
              <ul className="permission-list">
                <li><CheckCircle size={16} /> View campaigns and performance metrics</li>
                <li><CheckCircle size={16} /> Read ad group and keyword data</li>
                <li><CheckCircle size={16} /> View budget information</li>
              </ul>
              <div className="warning-box">
                <AlertCircle size={16} />
                <span>This application is in development. Approval from the platform provider is pending.</span>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-text" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleAuthorize} disabled={loading}>
                {loading ? <Loader2 size={16} className="spinning" /> : 'Authorize Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Connectors;
