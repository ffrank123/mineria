import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('auth_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// API endpoints
export const endpoints = {
  // Health
  health: () => api.get('/health'),
  
  // Articles
  getArticles: (params?: any) => api.get('/articles', { params }),
  getArticle: (id: number) => api.get(`/articles/${id}`),
  
  // Sources
  getSources: () => api.get('/sources'),
  
  // Categories
  getCategories: () => api.get('/categories'),
  
  // Scraping
  startScraping: (sources: string[]) => api.post('/scraping/start', { sources }),
  getScrapingStatus: () => api.get('/scraping/status'),
  
  // Analytics
  getTrends: (days?: number) => api.get('/analytics/trends', { params: { days } }),
  getSentimentAnalysis: (days?: number) => api.get('/analytics/sentiment', { params: { days } }),
}

export default api
