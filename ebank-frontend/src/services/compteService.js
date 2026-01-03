import api from '../api/axios';

const compteService = {
  create: async ({ rib, numeroIdentiteClient }) => {
    const res = await api.post('/comptes', { rib, numeroIdentiteClient });
    return res.data;
  },
  getByClientId: async (clientId) => {
    const res = await api.get(`/comptes/client/${clientId}`);
    return res.data;
  },
  getByRib: async (rib) => {
    const res = await api.get(`/comptes/rib/${encodeURIComponent(rib)}`);
    return res.data;
  },
  getAll: async () => {
    const res = await api.get('/comptes');
    return res.data;
  }
};

export default compteService;
