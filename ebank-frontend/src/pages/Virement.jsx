import { useState } from 'react';
import virementService from '../services/virementService';

const Virement = () => {
  const [ribSource, setRibSource] = useState('');
  const [ribDest, setRibDest] = useState('');
  const [montant, setMontant] = useState('');
  const [motif, setMotif] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await virementService.effectuerVirement({
        ribSource,
        ribDestinataire: ribDest,
        montant: Number(montant),
        motif,
      });
      setMessage('Virement effectué avec succès');
      setRibSource('');
      setRibDest('');
      setMontant('');
      setMotif('');
    } catch (err) {
      console.error(err.response || err);
      setError(err.response?.data?.message || 'Erreur lors du virement');
    }
  };

  return (
    <div className="bg-gray-100 min-h-screen p-6">
      <div className="max-w-xl mx-auto bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          Virement bancaire
        </h2>

        {message && (
          <div className="mb-4 rounded-lg bg-green-100 text-green-700 px-4 py-2">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-100 text-red-700 px-4 py-2">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {/* RIB Source */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              RIB Source
            </label>
            <input
              value={ribSource}
              onChange={(e) => setRibSource(e.target.value)}
              placeholder="24 chiffres"
              className="w-full border rounded-lg px-3 py-2
                         focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* RIB Dest */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              RIB Destinataire
            </label>
            <input
              value={ribDest}
              onChange={(e) => setRibDest(e.target.value)}
              placeholder="24 chiffres"
              className="w-full border rounded-lg px-3 py-2
                         focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* Montant */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Montant
            </label>
            <input
              type="number"
              step="0.01"
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              placeholder="MAD"
              className="w-full border rounded-lg px-3 py-2
                         focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* Motif */}
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Motif
            </label>
            <input
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              placeholder="Motif du virement"
              className="w-full border rounded-lg px-3 py-2
                         focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          {/* Bouton */}
          <div className="text-right pt-2">
            <button
              type="submit"
              className="px-5 py-2 bg-cyan-600 text-white font-medium
                         rounded-lg hover:bg-cyan-700 transition"
            >
              Envoyer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Virement;
