import api from '../api/axios';

const virementService = {
  effectuerVirement: async ({ ribSource, ribDestinataire, montant, motif }) => {
    const payload = { ribSource, ribDestinataire, montant, motif };
    const res = await api.post('/virements', payload);
    return res.data;
  },
};

export default virementService;
