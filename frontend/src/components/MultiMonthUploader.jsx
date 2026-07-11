import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { Upload, Calendar, TrendingUp, AlertCircle } from 'lucide-react';

const MultiMonthUploader = ({ onAnalysisComplete, setLoading }) => {
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [geminiStatus, setGeminiStatus] = useState(null);

  const testGeminiKey = async () => {
    setGeminiStatus('testing');
    try {
      const response = await axios.get('/api/analysis/test-gemini');
      if (response.data.working) {
        setGeminiStatus('working');
      } else {
        setGeminiStatus('failed');
      }
    } catch (error) {
      setGeminiStatus('error');
    }
  };

  const onDrop = useCallback((acceptedFiles) => {
    const sortedFiles = acceptedFiles.sort((a, b) => {
      const getMonthNumber = (filename) => {
        const monthMap = {
          'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
          'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12
        };
        const lower = filename.toLowerCase();
        for (const [name, num] of Object.entries(monthMap)) {
          if (lower.includes(name)) return num;
        }
        return 0;
      };
      return getMonthNumber(a.name) - getMonthNumber(b.name);
    });
    setFiles(sortedFiles);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxFiles: 12
  });

  const handleUpload = async () => {
    if (files.length < 2) {
      alert('Please upload at least 2 months of data for trend analysis');
      return;
    }

    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    setLoading(true);
    setUploadProgress(0);

    try {
      const response = await axios.post('/api/analysis/upload-multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percent);
        },
        timeout: 120000
      });
      
      onAnalysisComplete(response.data);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Error analyzing files: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  return (
    <div className="multi-month-uploader">
      <div className="uploader-hero">
        <h2>📊 Multi-Month Campaign Analysis</h2>
        <p>Upload 2-12 months of data to see trends, seasonality, and forecasts</p>
      </div>

      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`} id="multi-dropzone">
        <input {...getInputProps()} />
        <Upload size={48} style={{ opacity: 0.6, marginBottom: 12 }} />
        {isDragActive ? (
          <h3>Drop your monthly files here...</h3>
        ) : (
          <>
            <h3>Drag & drop monthly CSV/Excel files</h3>
            <p>Upload 2-12 months of data (recommended: 6+ months for trends)</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, color: 'var(--text-muted)', fontSize: '.82rem' }}>
              <Calendar size={16} />
              <span>Name files by month (e.g., "Jan_2024.csv", "Feb_2024.csv")</span>
            </div>
          </>
        )}
      </div>

      {files.length > 0 && (
        <div className="multi-file-list">
          <h3 style={{ marginBottom: 14, fontSize: '1rem' }}>📁 Files to analyze ({files.length} months)</h3>
          <div className="multi-file-grid">
            {files.map((file, index) => (
              <div key={index} className="multi-file-item">
                <span className="multi-file-name">📄 {file.name}</span>
                <button className="multi-file-remove" onClick={() => removeFile(index)}>✕</button>
              </div>
            ))}
          </div>
          
          <button 
            onClick={handleUpload}
            className="btn btn-primary"
            disabled={files.length < 2}
            style={{ marginTop: 20, width: '100%', justifyContent: 'center', padding: '14px 28px', fontSize: '.95rem' }}
            id="multi-analyze-btn"
          >
            <TrendingUp size={18} />
            Analyze {files.length} Months of Trends
          </button>
          
          {uploadProgress > 0 && (
            <div className="upload-progress" style={{ marginTop: 14 }}>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }} />
              </div>
              <p className="upload-status">Uploading & analyzing... {uploadProgress}%</p>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 600 }}>
        <button className="btn btn-sm" onClick={testGeminiKey} style={{ whiteSpace: 'nowrap' }} id="test-gemini-btn">
          🔑 Test Gemini API
        </button>
        {geminiStatus === 'testing' && <span style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>Testing...</span>}
        {geminiStatus === 'working' && <span style={{ fontSize: '.85rem', color: 'var(--success)' }}>✅ Gemini API Working!</span>}
        {geminiStatus === 'failed' && <span style={{ fontSize: '.85rem', color: 'var(--error)' }}>❌ Invalid Key</span>}
        {geminiStatus === 'error' && <span style={{ fontSize: '.85rem', color: 'var(--error)' }}>❌ Connection Error</span>}
      </div>

      <div className="multi-tip">
        <AlertCircle size={16} />
        <div>
          <strong>Pro Tip:</strong> For best results, upload 6-12 consecutive months. 
          Name files like "January_2024.csv", "February_2024.csv" for automatic ordering.
        </div>
      </div>
    </div>
  );
};

export default MultiMonthUploader;
