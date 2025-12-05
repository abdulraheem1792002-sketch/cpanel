// API Configuration
// In development, use relative URLs (Vite proxy handles it)
// In production, use the full backend URL from environment variable
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// Create axios instance with base URL
import axios from 'axios'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export default api

