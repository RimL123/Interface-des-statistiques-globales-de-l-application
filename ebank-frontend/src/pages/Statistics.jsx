import { useEffect, useState } from 'react';
import statisticsService from '../services/statisticsService';

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await statisticsService.getStatistics();
        setStats(res);
      } catch (err) {
        setError(err.response?.data?.message || 'Erreur récupération statistiques');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Header */}
        <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">Statistiques globales</h1>
              <p className="text-slate-500 mt-1">Vue d’ensemble du système bancaire</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M11 3v18m4-14v14m4-10v10M7 7v10M3 11v6" />
              </svg>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 font-medium">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200 text-slate-500">
            Chargement des statistiques...
          </div>
        )}

        {/* Stats Cards */}
        {stats && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

            {/* Total Clients */}
            <StatCard
              title="Total Clients"
              value={stats.totalClients}
              color="blue"
              iconPath="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7"
            />

            {/* Total Comptes */}
            <StatCard
              title="Total Comptes"
              value={stats.totalComptes}
              color="indigo"
              iconPath="M3 10h18M7 15h1m4 0h1"
            />

            {/* Comptes Ouverts */}
            <StatCard
              title="Comptes ouverts"
              value={stats.comptesOuverts}
              color="green"
              iconPath="M9 12l2 2 4-4"
            />

            {/* Comptes Bloqués */}
            <StatCard
              title="Comptes bloqués"
              value={stats.comptesBloqués}
              color="red"
              iconPath="M18.364 5.636l-12.728 12.728"
            />

            {/* Comptes Clôturés */}
            <StatCard
              title="Comptes clôturés"
              value={stats.comptesClotures}
              color="slate"
              iconPath="M6 18L18 6"
            />

          </div>
        )}
      </div>
    </div>
  );
};

/* ===== Carte réutilisable ===== */
const StatCard = ({ title, value, color, iconPath }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    green: 'bg-emerald-100 text-emerald-600',
    red: 'bg-red-100 text-red-600',
    slate: 'bg-slate-200 text-slate-700'
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-3xl font-bold text-slate-800 mt-2">{value}</p>
        </div>
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={iconPath} />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default Statistics;
