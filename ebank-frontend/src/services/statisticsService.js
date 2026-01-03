import api from '../api/axios';

const statisticsService = {
  getStatistics: async () => {
    const res = await api.get('/statistics');
    return res.data;
  },
};

export default statisticsService;
