import { useEffect, useState } from 'react';
import api from '../api/axios';
import clientService from '../services/clientService';
import compteService from '../services/compteService';
import ribService from '../services/ribService';

const AgentDashboard = () => {
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [accounts, setAccounts] = useState([]);

  const [showAddClient, setShowAddClient] = useState(false);
  const [showAddCompte, setShowAddCompte] = useState(false);

  const [clientForm, setClientForm] = useState({ nom: '', prenom: '', numeroIdentite: '', dateAnniversaire: '', email: '', adressePostale: '' });
  const [compteForm, setCompteForm] = useState({ rib: '' });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Statistiques
  const [stats, setStats] = useState({
    totalClients: 0,
    totalAccounts: 0,
    totalBalance: 0,
    activeToday: 0
  });

  // Rôle courant (utilisé pour déterminer accès aux endpoints agents)
  const role = localStorage.getItem('role') || '';

  // Récupérer les clients (seulement si rôle AGENT_GUICHET)
  useEffect(() => {
    if (role !== 'AGENT_GUICHET') {
      setClients([]);
      setError('Accès restreint : rôle AGENT_GUICHET requis pour voir les clients');
      setStats({ totalClients: 0, totalAccounts: 0, totalBalance: 0, activeToday: 0 });
      return;
    }
    loadClients();
  }, [role]);

  const loadClients = async () => {
    try {
      const res = await clientService.getAll();
      setClients(res || []);
      updateStats(res || []);
    } catch (err) {
      console.error(err.response || err);
      if (err?.response?.status === 403) {
        setError("Accès refusé (403) : vérifiez que vous êtes connecté en tant qu'agent. Essayez de vous déconnecter et reconnecter.");
        setClients([]);
        setStats({ totalClients: 0, totalAccounts: 0, totalBalance: 0, activeToday: 0 });
      } else {
        setError(err.response?.data?.message || 'Erreur récupération clients');
      }
    }
  };

  // Calculer les statistiques (parallélisé) et déterminer les comptes créés dans les dernières 24h
  const updateStats = async (clientsList) => {
    try {
      const accountPromises = clientsList.map(c => compteService.getByClientId(c.id).catch(err => { console.error('Error fetching accounts for client:', c.id, err); return []; }));
      const accountsArrays = await Promise.all(accountPromises);
      const allAccounts = accountsArrays.flat();

      const totalAccounts = allAccounts.length;
      const totalBalance = allAccounts.reduce((sum, acc) => sum + (acc.solde || 0), 0);

      const now = Date.now();
      const dayAgo = now - 24 * 60 * 60 * 1000;
      const activeToday = allAccounts.filter(acc => {
        if (!acc?.createdAt) return false;
        const created = new Date(acc.createdAt).getTime();
        return !isNaN(created) && created >= dayAgo;
      }).length;

      setStats({
        totalClients: clientsList.length,
        totalAccounts,
        totalBalance,
        activeToday
      });
    } catch (err) {
      console.error('Error updating stats', err);
      setStats({ totalClients: clientsList.length, totalAccounts: 0, totalBalance: 0, activeToday: 0 });
    }
  }; 

  // Générateur de RIB automatique (préférer serveur, fallback local)
  const generateRIB = async () => {
    setMessage('');
    setError('');

    // Si l'utilisateur n'est pas agent, faire fallback local immédiatement
    if (role !== 'AGENT_GUICHET') {
      const randomDigits = (n) => Array.from({length: n}, () => Math.floor(Math.random() * 10)).join('');
      const bankCode = '01234';
      const agencyCode = randomDigits(5);
      const accountNumber = randomDigits(14);
      const rib = bankCode + agencyCode + accountNumber;
      setCompteForm(prev => ({ ...prev, rib }));
      setMessage('RIB généré (fallback) — privilèges insuffisants pour appeler l\'API');
      return;
    }

    try {
      const res = await ribService.generate();
      if (res && res.rib) {
        setCompteForm(prev => ({ ...prev, rib: res.rib }));
        setMessage('RIB généré');
      } else {
        // fallback local génération de 24 chiffres (5+5+14)
        const randomDigits = (n) => Array.from({length: n}, () => Math.floor(Math.random() * 10)).join('');
        const bankCode = '01234';
        const agencyCode = randomDigits(5);
        const accountNumber = randomDigits(14);
        const rib = bankCode + agencyCode + accountNumber;
        setCompteForm(prev => ({ ...prev, rib }));
        setMessage('RIB généré (fallback)');
      }
    } catch (err) {
      console.error('RIB generate error', err?.response || err);
      if (err?.response?.status === 403) {
        // fallback local si pas autorisé
        const randomDigits = (n) => Array.from({length: n}, () => Math.floor(Math.random() * 10)).join('');
        const bankCode = '01234';
        const agencyCode = randomDigits(5);
        const accountNumber = randomDigits(14);
        const rib = bankCode + agencyCode + accountNumber;
        setCompteForm(prev => ({ ...prev, rib }));
        setMessage('RIB généré (fallback) — accès API refusé (403)');
      } else {
        setError('Erreur génération RIB');
      }
    }
  }; 

  // Récupérer les comptes du client sélectionné
  useEffect(() => {
    if (!selectedClientId) {
      setAccounts([]);
      return;
    }
    const fetchAccounts = async () => {
      try {
        const res = await compteService.getByClientId(selectedClientId);
        const data = (res || []).map(c => ({ ...c, balance: c.solde }));
        setAccounts(data);
      } catch (err) {
        console.error(err.response?.data || err.message);
      }
    };
    fetchAccounts();
  }, [selectedClientId]);

  /* =========== CLIENTS =========== */
  const handleCreateClient = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await clientService.create(clientForm);
      setMessage('Client créé avec succès');
      setShowAddClient(false);
      setClientForm({ nom: '', prenom: '', numeroIdentite: '', dateAnniversaire: '', email: '', adressePostale: '' });
      await loadClients();
    } catch (err) {
      console.error(err.response || err);
      setError(err.response?.data?.message || 'Erreur création client');
    }
  };

  /* =========== COMPTES =========== */
  const handleCreateCompte = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!selectedClientId) {
      setError('Sélectionner d\'abord un client');
      return;
    }

    try {
      const selected = clients.find(c => String(c.id) === String(selectedClientId));
      const numeroIdentite = selected?.numeroIdentite;
      if (!numeroIdentite) {
        setError('Numéro d\'identité du client introuvable');
        return;
      }

      await compteService.create({ rib: compteForm.rib, numeroIdentiteClient: numeroIdentite });
      setMessage('Compte créé avec succès');
      setShowAddCompte(false);
      setCompteForm({ rib: '' });

      const res = await compteService.getByClientId(selectedClientId);
      setAccounts((res || []).map(c => ({ ...c, balance: c.solde })));
      
      // Mettre à jour les stats
      await loadClients();
    } catch (err) {
      console.error(err.response || err);
      setError(err.response?.data?.message || 'Erreur création compte');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">Tableau de bord Agent</h1>
              <p className="text-slate-500 mt-1">Gérez vos clients et leurs comptes</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Clients */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Clients</p>
                <p className="text-3xl font-bold text-slate-800 mt-2">{stats.totalClients}</p>
                <p className="text-xs text-green-600 mt-1 flex items-center">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                  </svg>
                  Clients enregistrés
                </p>
              </div>
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Total Comptes */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Comptes</p>
                <p className="text-3xl font-bold text-slate-800 mt-2">{stats.totalAccounts}</p>
                <p className="text-xs text-blue-600 mt-1 flex items-center">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                  Comptes actifs
                </p>
              </div>
              <div className="w-14 h-14 bg-indigo-100 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Solde Total */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Solde Total</p>
                <p className="text-3xl font-bold text-slate-800 mt-2">{stats.totalBalance.toLocaleString()} DH</p>
                <p className="text-xs text-emerald-600 mt-1 flex items-center">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  Tous comptes confondus
                </p>
              </div>
              <div className="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Actifs aujourd'hui */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Actifs aujourd'hui</p>
                <p className="text-3xl font-bold text-slate-800 mt-2">{stats.activeToday}</p>
                <p className="text-xs text-purple-600 mt-1 flex items-center">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                  Dernières 24h
                </p>
              </div>
              <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center">
                <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        {message && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
            <svg className="w-5 h-5 text-green-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="text-green-700 font-medium">{message}</span>
          </div>
        )}
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
            <svg className="w-5 h-5 text-red-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="text-red-700 font-medium">{error}</span>
          </div>
        )}

        {/* Section Clients */}
        <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-slate-800">Gestion des Clients</h2>
              </div>
              <button 
                onClick={() => setShowAddClient(!showAddClient)} 
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm flex items-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showAddClient ? "M6 18L18 6M6 6l12 12" : "M12 4v16m8-8H4"} />
                </svg>
                <span>{showAddClient ? 'Annuler' : 'Ajouter un client'}</span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Formulaire ajout client */}
            {showAddClient && (
              <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Nouveau Client</h3>
                <form onSubmit={handleCreateClient} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Nom</label>
                      <input 
                        placeholder="Nom du client" 
                        value={clientForm.nom} 
                        onChange={e => setClientForm({...clientForm, nom: e.target.value})} 
                        className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Prénom</label>
                      <input 
                        placeholder="Prénom du client" 
                        value={clientForm.prenom} 
                        onChange={e => setClientForm({...clientForm, prenom: e.target.value})} 
                        className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Numéro d'identité</label>
                      <input 
                        placeholder="Numéro d'identité" 
                        value={clientForm.numeroIdentite} 
                        onChange={e => setClientForm({...clientForm, numeroIdentite: e.target.value})} 
                        className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">Date d'anniversaire</label>
                      <input 
                        type="date" 
                        value={clientForm.dateAnniversaire} 
                        onChange={e => setClientForm({...clientForm, dateAnniversaire: e.target.value})} 
                        className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                    <input 
                      type="email"
                      placeholder="email@example.com" 
                      value={clientForm.email} 
                      onChange={e => setClientForm({...clientForm, email: e.target.value})} 
                      className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Adresse postale</label>
                    <input 
                      placeholder="Adresse complète" 
                      value={clientForm.adressePostale} 
                      onChange={e => setClientForm({...clientForm, adressePostale: e.target.value})} 
                      className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button 
                      type="submit" 
                      className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-sm"
                    >
                      Créer le client
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Sélection client */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Sélectionner un client</label>
              <select 
                onChange={e => setSelectedClientId(e.target.value)} 
                value={selectedClientId || ''} 
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="">Choisir un client...</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.nom} {c.prenom} — {c.numeroIdentite}
                  </option>
                ))}
              </select>
            </div>

            {/* Liste clients */}
            <div>
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Liste des clients ({clients.length})</h3>
              {clients.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <svg className="w-12 h-12 mx-auto mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Aucun client pour le moment
                </div>
              ) : (
                <div className="space-y-2">
                  {clients.map(c => (
                    <div 
                      key={c.id} 
                      className="border border-slate-200 rounded-lg p-4 hover:border-blue-300 hover:bg-blue-50/50 transition-all cursor-pointer"
                      onClick={() => setSelectedClientId(c.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {c.nom.charAt(0)}{c.prenom.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{c.nom} {c.prenom}</p>
                            <p className="text-sm text-slate-500">{c.numeroIdentite}</p>
                          </div>
                        </div>
                        <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Section Comptes */}
        <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-slate-800">Comptes Bancaires</h2>
              </div>
              <button 
                onClick={() => setShowAddCompte(!showAddCompte)} 
                disabled={!selectedClientId}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showAddCompte ? "M6 18L18 6M6 6l12 12" : "M12 4v16m8-8H4"} />
                </svg>
                <span>{showAddCompte ? 'Annuler' : 'Ajouter un compte'}</span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Formulaire ajout compte */}
            {showAddCompte && (
              <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Nouveau Compte</h3>
                <form onSubmit={handleCreateCompte} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">RIB (24 chiffres)</label>
                    <div className="flex gap-2">
                      <input 
                        placeholder="Entrez le RIB à 24 chiffres" 
                        value={compteForm.rib} 
                        onChange={e => setCompteForm({...compteForm, rib: e.target.value})} 
                        className="flex-1 border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        maxLength={24}
                        required
                      />
                      <button
                        type="button"
                        onClick={generateRIB}
                        disabled={role !== 'AGENT_GUICHET'}
                        title={role !== 'AGENT_GUICHET' ? 'Requiert le rôle AGENT_GUICHET' : 'Générer un RIB via l\'API'}
                        className={`px-4 py-2 rounded-lg transition-colors ${role === 'AGENT_GUICHET' ? 'bg-cyan-600 text-white hover:bg-cyan-700' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                      >
                        Générer
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <button 
                      type="submit" 
                      className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-sm"
                    >
                      Créer le compte
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Liste comptes */}
            <div>
              <h3 className="text-sm font-semibold text-slate-700 mb-3">
                Comptes du client sélectionné ({accounts.length})
              </h3>
              {!selectedClientId ? (
                <div className="text-center py-8 text-slate-500">
                  <svg className="w-12 h-12 mx-auto mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
                  </svg>
                  Veuillez sélectionner un client
                </div>
              ) : accounts.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <svg className="w-12 h-12 mx-auto mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  Aucun compte pour ce client
                </div>
              ) : (
                <div className="space-y-3">
                  {accounts.map(a => (
                    <div 
                      key={a.rib} 
                      className="border border-slate-200 rounded-lg p-4 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                            </svg>
                          </div>
                          <div>
                            <p className="font-mono text-sm font-semibold text-slate-800">{a.rib}</p>
                            <p className="text-xs text-slate-500">Relevé d'Identité Bancaire</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-slate-800">{a.balance || 0} DH</p>
                          <p className="text-xs text-slate-500">Solde actuel</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AgentDashboard;