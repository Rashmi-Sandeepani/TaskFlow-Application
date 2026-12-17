import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Attach JWT token automatically to every outgoing API request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('taskflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
