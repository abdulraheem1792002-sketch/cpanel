// API Configuration
// In development, use relative URLs (Vite proxy handles it)
// In production, use the full backend URL from environment variable
const defaultApiUrl = 'http://localhost:5000';
// Remove trailing slash from API URL to prevent double slashes in requests
const rawApiUrl = import.meta.env.VITE_API_URL || defaultApiUrl;
export const API_BASE_URL = typeof rawApiUrl === 'string' ? rawApiUrl.replace(/\/+$/, '') : defaultApiUrl;

// Warn if using localhost in production
if (import.meta.env.PROD && API_BASE_URL === defaultApiUrl) {
  console.error('⚠️ CRITICAL: API_BASE_URL is set to localhost in production!');
  console.error('⚠️ This means VITE_API_URL environment variable was not set during build.');
  console.error('⚠️ Please set VITE_API_URL in Azure Static Web App configuration and redeploy.');
  console.error('⚠️ Current API URL:', API_BASE_URL);
}

// Log API URL in development for debugging
if (import.meta.env.DEV) {
  console.log('🔧 API_BASE_URL:', API_BASE_URL);
  console.log('🔧 VITE_API_URL env:', import.meta.env.VITE_API_URL || 'NOT SET');
}

// Create axios instance with base URL
import axios from 'axios'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add request interceptor to include auth token automatically
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

export default api

