import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
})

// Ajouter JWT automatiquement
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api

// Export utilitaire pour récupérer le token
export const getToken = () => localStorage.getItem('token');
