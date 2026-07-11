import axios from 'axios';

const API_BASE = '/api/analysis';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000 // 2 minute timeout for LLM calls
});

/**
 * Upload a CSV/Excel file for analysis
 */
export const uploadFile = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    }
  });

  return response.data;
};

/**
 * Ask a question about the uploaded campaign data
 */
export const askQuestion = async (question, sessionId) => {
  const response = await api.post('/ask', { question, sessionId });
  return response.data;
};

/**
 * Get the sample data template
 */
export const getSampleTemplate = async () => {
  const response = await api.get('/template');
  return response.data;
};

/**
 * Get chat history for a session
 */
export const getChatHistory = async (sessionId) => {
  const response = await api.get('/chat-history', { params: { sessionId } });
  return response.data;
};

export default api;
