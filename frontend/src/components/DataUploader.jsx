import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Calendar, Zap, AlertCircle, Brain } from 'lucide-react';
import axios from 'axios';

const DataUploader = ({ onAnalysisComplete, setLoading }) => {
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [companyName, setCompanyName] = useState('');
  const [ragStatus, setRagStatus] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    const monthMap = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12 };
    const sorted = acceptedFiles.sort((a, b) => {
      const getNum = (f) => { const l = f.name.toLowerCase(); for (const [n,v] of Object.entries(monthMap)) if (l.includes(n)) return v; return 0; };
      return getNum(a) - getNum(b);
    });
    setFiles(sorted);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 12
  });

  const handleUpload = async () => {
    if (files.length < 1) return alert('Please upload at least 1 file');
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    formData.append('companyName', companyName);

    setLoading(true);
    setUploadProgress(0);
    setRagStatus('indexing');

    try {
      const response = await axios.post('/api/analysis/upload-multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => setUploadProgress(Math.round((e.loaded * 100) / e.total))
      });
      setRagStatus('success');
      onAnalysisComplete(response.data);
    } catch (error) {
      setRagStatus('error');
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="uploader-container">
      <div className="upload-header">
        <div className="upload-icon-wrap"><Upload size={28} /></div>
        <h2>Upload Your Marketing Data</h2>
        <p>Upload 1–12 months of ad campaign data for AI-powered intelligence</p>
      </div>

      <div className="company-input">
        <label>Company / Brand Name</label>
        <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g., Nike, Starbucks, BOAT" />
      </div>

      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
        <input {...getInputProps()} />
        <Upload size={44} strokeWidth={1.5} />
        {isDragActive ? <p>Drop files here...</p> : (
          <>
            <p>Drag & drop monthly CSV/Excel files</p>
            <p className="subtext">Recommended: 3+ months for trends · Up to 12 months</p>
            <div className="file-info"><Calendar size={14} /><span>Name files by month (e.g., "January.csv")</span></div>
          </>
        )}
      </div>

      {files.length > 0 && (
        <div className="file-list">
          <h3>📁 {files.length} file{files.length > 1 ? 's' : ''} ready</h3>
          <div className="file-grid">
            {files.map((file, i) => (
              <div key={i} className="file-item">
                <span>📅 {file.name}</span>
                <button onClick={() => setFiles(files.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
          </div>
          <button onClick={handleUpload} className="analyze-btn" disabled={files.length < 1}>
            <Zap size={18} />Analyze {files.length} Month{files.length > 1 ? 's' : ''} with AI
          </button>
          {uploadProgress > 0 && (
            <div className="progress-bar"><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /><span>{uploadProgress}%</span></div>
          )}
        </div>
      )}

      <div className="rag-status">
        {ragStatus === 'indexing' && <div className="status indexing"><div className="spinner-small"></div><span>Building AI knowledge base with RAG...</span></div>}
        {ragStatus === 'success' && <div className="status success"><Brain size={16} /><span>Campaign data indexed in vector database</span></div>}
      </div>

      <div className="tips">
        <AlertCircle size={16} />
        <div><strong>How it works:</strong> Our AI uses RAG (Retrieval-Augmented Generation) to remember ALL your historical data. Each upload builds your company's marketing intelligence knowledge base.</div>
      </div>
    </div>
  );
};

export default DataUploader;
