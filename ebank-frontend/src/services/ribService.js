import api from '../api/axios';

const ribService = {
  generate: async () => {
    const res = await api.get('/rib/generate');
    return res.data;
  },
  validate: async (rib) => {
    const res = await api.get(`/rib/validate/${encodeURIComponent(rib)}`);
    return res.data;
  },
};

export default ribService;
