import api from '../api/axios';

// Helper to map backend DTOs to frontend-friendly shape
const mapCompte = (c) => ({
  id: c.id,
  rib: c.rib,
  balance: c.solde,
  statut: c.statut,
  dateDerniereOperation: c.dateDerniereOperation,
});

const mapOperation = (op) => ({
  id: op.id,
  type: op.type,
  amount: op.montant,
  title: op.intitule,
  motif: op.motif,
  date: op.dateOperation,
});

const dashboardService = {
  // Récupérer tous les comptes du client authentifié
  getMesComptes: async () => {
    const res = await api.get('/dashboard/mes-comptes');
    return (res.data || []).map(mapCompte);
  },

  getDashboardDefault: async () => {
    const res = await api.get('/dashboard');
    const d = res.data || {};
    return {
      rib: d.rib,
      balance: d.solde,
      statut: d.statut,
      operations: (d.dernieres10Operations || []).map(mapOperation),
      totalOperations: d.totalOperations || 0,
    };
  },

  getDashboard: async (rib) => {
    const res = await api.get(`/dashboard/${encodeURIComponent(rib)}`);
    const d = res.data || {};
    return {
      rib: d.rib,
      balance: d.solde,
      statut: d.statut,
      operations: (d.dernieres10Operations || []).map(mapOperation),
      totalOperations: d.totalOperations || 0,
    };
  },

  getOperations: async (rib, page = 0, size = 10) => {
    const res = await api.get(`/dashboard/${encodeURIComponent(rib)}/operations`, {
      params: { page, size },
    });
    // Response is a PageResponse with .content
    const data = res.data || {};
    const content = data.content || data;
    return Array.isArray(content) ? content.map(mapOperation) : content;
  },
};

export default dashboardService;
