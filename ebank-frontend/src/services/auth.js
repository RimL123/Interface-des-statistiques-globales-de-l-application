import api from '../api/axios'

export const login = async (username, password) => {
  const response = await api.post('/auth/login', { username, password })
   localStorage.setItem("token", response.data.token);
  return response.data // doit contenir le token JWT
};
export const getToken = () => localStorage.getItem("token");
