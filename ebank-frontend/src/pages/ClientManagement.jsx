import { useEffect, useState } from 'react';
import clientService from '../services/clientService';

const ClientManagement = () => {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    numeroIdentite: '',
    dateAnniversaire: '',
    email: '',
    adressePostale: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await clientService.getAll();
        setClients(res || []);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await clientService.create(form);
      const updated = await clientService.getAll();
      setClients(updated);
      setForm({
        nom: '',
        prenom: '',
        numeroIdentite: '',
        dateAnniversaire: '',
        email: '',
        adressePostale: '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur création client');
    }
  };

  return (
    <div className="max-w-6xl mx-auto mt-6 space-y-6">
      <h1 className="text-2xl font-bold">Gestion des clients</h1>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded">
          {error}
        </div>
      )}

      {/* LISTE CLIENTS */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Liste des clients</h2>

        {clients.length === 0 ? (
          <p className="text-gray-500">Aucun client enregistré</p>
        ) : (
          <ul className="divide-y">
            {clients.map((c) => (
              <li
                key={c.id}
                className="py-3 flex justify-between items-center"
              >
                <div>
                  <p className="font-medium">
                    {c.nom} {c.prenom}
                  </p>
                  <p className="text-sm text-gray-500">
                    CIN : {c.numeroIdentite}
                  </p>
                </div>

                <span className="text-sm bg-cyan-100 text-cyan-700 px-3 py-1 rounded-full">
                  Client
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* CREATION CLIENT */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">
          Créer un nouveau client
        </h2>

        <form onSubmit={submit} className="grid grid-cols-1 gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              placeholder="Nom"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className="border rounded px-3 py-2"
            />
            <input
              placeholder="Prénom"
              value={form.prenom}
              onChange={(e) => setForm({ ...form, prenom: e.target.value })}
              className="border rounded px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              placeholder="Numéro d'identité"
              value={form.numeroIdentite}
              onChange={(e) =>
                setForm({ ...form, numeroIdentite: e.target.value })
              }
              className="border rounded px-3 py-2"
            />
            <input
              type="date"
              value={form.dateAnniversaire}
              onChange={(e) =>
                setForm({ ...form, dateAnniversaire: e.target.value })
              }
              className="border rounded px-3 py-2"
            />
          </div>

          <input
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="border rounded px-3 py-2"
          />

          <input
            placeholder="Adresse postale"
            value={form.adressePostale}
            onChange={(e) =>
              setForm({ ...form, adressePostale: e.target.value })
            }
            className="border rounded px-3 py-2"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Créer le client
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientManagement;
