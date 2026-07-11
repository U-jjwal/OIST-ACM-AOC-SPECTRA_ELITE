import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadFile } from '../services/api.js';

const FileUploader = ({ onStart, onComplete, onError }) => {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) setFile(acceptedFiles[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'application/vnd.ms-excel': ['.xls'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024
  });

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    onStart();
    try {
      const result = await uploadFile(file, setProgress);
      if (result.success) { onComplete(result); }
      else { onError(result.error || 'Analysis failed'); }
    } catch (err) {
      onError(err.response?.data?.error || err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="uploader-section">
      <div className="uploader-hero">
        <h2>Analyze Your Google Ads</h2>
        <p>Upload your campaign data (CSV or Excel) and get AI-powered insights, recommendations, and an interactive chat assistant.</p>
      </div>

      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`} id="file-dropzone">
        <input {...getInputProps()} id="file-input" />
        <div className="dropzone-icon">📊</div>
        <h3>{isDragActive ? 'Drop your file here...' : 'Drag & drop your file here'}</h3>
        <p>or click to browse — CSV, XLS, XLSX (max 50MB)</p>
      </div>

      {file && (
        <>
          <div className="file-info">
            <span>📄</span>
            <span className="file-info-name">{file.name}</span>
            <span className="file-info-size">{formatSize(file.size)}</span>
            <button className="file-info-remove" onClick={() => setFile(null)}>✕</button>
          </div>
          {uploading && (
            <div className="upload-progress">
              <div className="progress-bar-track"><div className="progress-bar-fill" style={{ width: `${progress}%` }} /></div>
              <p className="upload-status">Uploading... {progress}%</p>
            </div>
          )}
          {!uploading && (
            <button className="btn btn-primary" onClick={handleUpload} id="analyze-btn">🚀 Analyze Campaign Data</button>
          )}
        </>
      )}

      <p className="template-link">Expected columns: campaign, campaign_state, campaign_type, clicks, impressions, ctr, avg_cpc, cost, conversions, cost_per_conv, conv_rate, date</p>
    </div>
  );
};

export default FileUploader;
