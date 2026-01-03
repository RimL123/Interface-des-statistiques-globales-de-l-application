import { useState } from 'react';
import compteService from '../services/compteService';

const CompteCreation = () => {
  const [rib, setRib] = useState('');
  const [numero, setNumero] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      await compteService.create({
        rib,
        numeroIdentiteClient: numero,
      });

      setMessage('Compte créé avec succès');
      setRib('');
      setNumero('');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Erreur création compte');
    }
  };

  return (
    <div className="max-w-6xl mx-auto mt-6 space-y-6">
      <h1 className="text-2xl font-bold">Création de compte</h1>

      {message && (
        <div className="bg-green-50 text-green-700 p-4 rounded">
          {message}
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6 max-w-xl">
        <h2 className="text-lg font-semibold mb-4">
          Informations du compte
        </h2>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">
              RIB
            </label>
            <input
              placeholder="24 chiffres"
              value={rib}
              onChange={(e) => setRib(e.target.value)}
              className="border rounded px-3 py-2 w-full"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">
              Numéro d'identité du client
            </label>
            <input
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              className="border rounded px-3 py-2 w-full"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Créer le compte
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompteCreation;
