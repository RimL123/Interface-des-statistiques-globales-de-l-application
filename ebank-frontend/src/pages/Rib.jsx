import { useState } from 'react';
import ribService from '../services/ribService';

const Rib = () => {
  const [generated, setGenerated] = useState(null);
  const [toValidate, setToValidate] = useState('');
  const [validation, setValidation] = useState(null);
  const [error, setError] = useState('');

  const role = localStorage.getItem('role') || '';

  const handleGenerate = async () => {
    setError('');
    setGenerated(null);

    if (role !== 'AGENT_GUICHET') {
      const randomDigits = (n) =>
        Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
      const bankCode = '01234';
      const agencyCode = randomDigits(5);
      const accountNumber = randomDigits(14);
      const rib = bankCode + agencyCode + accountNumber;

      setGenerated({
        rib,
        ribFormate: rib,
        codeBanque: bankCode,
        codeGuichet: agencyCode,
        numeroCompte: accountNumber,
        cleRib: rib.substring(22, 24),
      });

      setError('Généré en local (droits insuffisants)');
      return;
    }

    try {
      const res = await ribService.generate();
      setGenerated(res);
    } catch {
      setError('Erreur génération RIB');
    }
  };

  const handleValidate = async () => {
    setValidation(null);
    setError('');
    try {
      const res = await ribService.validate(toValidate);
      setValidation(res);
    } catch {
      setError('Erreur validation RIB');
    }
  };

  return (
    <div className="max-w-6xl mx-auto mt-6 space-y-6">
      <h1 className="text-2xl font-bold">Gestion des RIB</h1>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded">
          {error}
        </div>
      )}

      {/* Génération */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Génération RIB</h2>

        <button
          onClick={handleGenerate}
          disabled={role !== 'AGENT_GUICHET'}
          className={`px-4 py-2 rounded font-medium ${
            role === 'AGENT_GUICHET'
              ? 'bg-cyan-600 text-white hover:bg-cyan-700'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          Générer un RIB
        </button>

        {generated && (
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm bg-gray-50 p-4 rounded">
            <p><strong>RIB :</strong> {generated.rib}</p>
            <p><strong>Formaté :</strong> {generated.ribFormate}</p>
            <p><strong>Code banque :</strong> {generated.codeBanque}</p>
            <p><strong>Code guichet :</strong> {generated.codeGuichet}</p>
            <p><strong>N° compte :</strong> {generated.numeroCompte}</p>
            <p><strong>Clé :</strong> {generated.cleRib}</p>
          </div>
        )}
      </div>

      {/* Validation */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Validation RIB</h2>

        <div className="flex gap-3">
          <input
            value={toValidate}
            onChange={(e) => setToValidate(e.target.value)}
            placeholder="24 chiffres"
            className="border rounded px-3 py-2 flex-1"
          />
          <button
            onClick={handleValidate}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Valider
          </button>
        </div>

        {validation && (
          <div className="mt-4 bg-gray-50 p-4 rounded text-sm">
            <p>
              Statut :
              <span
                className={`ml-2 font-semibold ${
                  validation.isValid ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {validation.isValid ? 'Valide' : 'Invalide'}
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Rib;
