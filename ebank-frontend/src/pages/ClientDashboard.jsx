import { useEffect, useState } from 'react';
import dashboardService from '../services/dashboardService';

const ClientDashboard = () => {
  const [comptes, setComptes] = useState([]);
  const [selectedRib, setSelectedRib] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showAllOperations, setShowAllOperations] = useState(false);
  const [operationsPage, setOperationsPage] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedRib) fetchDashboard(selectedRib);
  }, [selectedRib]);

  /* ===================== API ===================== */

  const fetchInitialData = async () => {
    try {
      const comptesData = await dashboardService.getMesComptes();
      setComptes(comptesData || []);

      if (comptesData?.length > 0) {
        try {
          const dashboardData = await dashboardService.getDashboardDefault();
          if (dashboardData?.rib) {
            setDashboard({
              rib: dashboardData.rib,
              balance: dashboardData.balance,
              operations: await dashboardService.getOperations(dashboardData.rib, 0, 10),
            });
            setSelectedRib(dashboardData.rib);
            return;
          }
        } catch {
          /* fallback */
        }

        const first = comptesData[0];
        setSelectedRib(first.rib);
        const ops = await dashboardService.getOperations(first.rib, 0, 10);
        setDashboard({ rib: first.rib, balance: first.balance, operations: ops });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur chargement comptes');
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboard = async (rib) => {
    setLoading(true);
    setShowAllOperations(false);
    try {
      const base = await dashboardService.getDashboard(rib);
      const ops = await dashboardService.getOperations(rib, 0, 10);
      setDashboard({ ...base, operations: ops });
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur chargement dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadAllOperations = async (page = 0) => {
    try {
      const data = await dashboardService.getOperations(selectedRib, page, 10);
      setOperationsPage(data);
      setCurrentPage(page);
      setShowAllOperations(true);
    } catch {
      setError('Erreur chargement opérations');
    }
  };

  /* ===================== HELPERS ===================== */

  const formatDate = (d) => new Date(d).toLocaleString('fr-MA');
  const getTypeClass = (t) =>
    t === 'CREDIT' ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold';
  const getSymbol = (t) => (t === 'CREDIT' ? '+' : '-');

  /* ===================== RENDER ===================== */

  if (loading && !dashboard)
    return <p className="text-center py-10">Chargement...</p>;

  if (!dashboard)
    return (
      <div className="max-w-6xl mx-auto bg-yellow-100 p-4 rounded">
        Aucun compte bancaire trouvé.
      </div>
    );

  const operationsToShow = showAllOperations
    ? (Array.isArray(operationsPage) ? operationsPage : operationsPage?.content || [])
    : dashboard.operations || [];

  return (
    <div className="max-w-6xl mx-auto mt-6 space-y-6">
      <h1 className="text-2xl font-bold">Dashboard Client</h1>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded">
          {error}
        </div>
      )}

      {/* Sélection compte */}
      {comptes.length > 1 && (
        <div className="bg-white p-4 rounded-lg shadow flex items-center gap-4">
          <label className="text-sm text-gray-600">Compte</label>
          <select
            value={selectedRib}
            onChange={(e) => setSelectedRib(e.target.value)}
            className="border rounded px-3 py-2"
          >
            {comptes.map((c) => (
              <option key={c.rib} value={c.rib}>
                {c.rib} — {(Number(c.balance) || 0).toFixed(2)} DH
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Carte compte */}
      <div className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white p-6 rounded-xl shadow">
        <p className="text-sm opacity-80">RIB</p>
        <p className="text-lg font-mono">{dashboard.rib}</p>

        <p className="mt-4 text-sm opacity-80">Solde actuel</p>
        <p className="text-3xl font-bold">
          {(Number(dashboard.balance) || 0).toFixed(2)} DH
        </p>

        {dashboard.statut && (
          <span className="inline-block mt-4 bg-white/20 px-3 py-1 rounded-full text-sm">
            {dashboard.statut}
          </span>
        )}
      </div>

      {/* Opérations */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">
            {showAllOperations ? 'Historique des opérations' : 'Dernières opérations'}
          </h2>

          {!showAllOperations && (dashboard.operations?.length || 0) >= 10 && (
            <button
              className="text-blue-600 hover:underline"
              onClick={() => loadAllOperations(0)}
            >
              Voir tout
            </button>
          )}
        </div>

        {operationsToShow.length === 0 ? (
          <p className="text-center text-gray-500">Aucune opération</p>
        ) : (
          operationsToShow.map((op) => (
            <div
              key={op.id}
              className="flex justify-between py-3 border-b last:border-none"
            >
              <div>
                <p className="font-medium">{op.title}</p>
                <p className="text-sm text-gray-500">{formatDate(op.date)}</p>
              </div>

              <span className={getTypeClass(op.type)}>
                {getSymbol(op.type)} {(Number(op.amount) || 0).toFixed(2)} DH
              </span>
            </div>
          ))
        )}

        {showAllOperations && Array.isArray(operationsPage) && (
          <div className="flex justify-center items-center gap-4 mt-6">
            <button
              disabled={currentPage === 0}
              onClick={() => loadAllOperations(currentPage - 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Précédent
            </button>

            <span>Page {currentPage + 1}</span>

            <button
              disabled={operationsPage.length < 10}
              onClick={() => loadAllOperations(currentPage + 1)}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Suivant
            </button>
          </div>
        )}

        {showAllOperations && (
          <div className="text-center mt-4">
            <button
              onClick={() => setShowAllOperations(false)}
              className="text-sm text-blue-600 hover:underline"
            >
              Afficher seulement les 10 dernières
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
