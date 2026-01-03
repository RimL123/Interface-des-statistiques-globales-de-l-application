import api from '../api/axios';

const clientService = {
  getAll: async () => {
    const res = await api.get('/clients');
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/clients/${id}`);
    return res.data;
  },
  getByNumeroIdentite: async (numero) => {
    const res = await api.get(`/clients/numero-identite/${encodeURIComponent(numero)}`);
    return res.data;
  },
  create: async (client) => {
    const res = await api.post('/clients', client);
    return res.data;
  },
};

export default clientService;
