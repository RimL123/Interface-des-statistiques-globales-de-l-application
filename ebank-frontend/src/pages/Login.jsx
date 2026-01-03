import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import jwtDecode from 'jwt-decode';

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await api.post('/auth/login', { username, password });
      const token = res.data.token;
      localStorage.setItem('token', token);

      const serverRole = res.data.role || null;
      const savedRole = serverRole ? serverRole : null;
      if (savedRole) localStorage.setItem('role', savedRole);
      if (res.data.username) localStorage.setItem('username', res.data.username);

      if (savedRole === 'CLIENT') {
        navigate('/dashboard/client');
      } else if (savedRole === 'AGENT_GUICHET') {
        navigate('/dashboard/agent');
      } else {
        try {
          const decoded = jwtDecode(token);
          console.log('Decoded JWT:', decoded);

          const rolesClaim = decoded.roles || decoded.authorities || decoded.role;
          let parsedRole = null;

          if (Array.isArray(rolesClaim)) {
            parsedRole = typeof rolesClaim[0] === 'string' ? rolesClaim[0].replace('ROLE_', '') : (rolesClaim[0].name || rolesClaim[0].authority || null);
          } else if (typeof rolesClaim === 'string') {
            parsedRole = rolesClaim.replace('ROLE_', '');
          }

          if (parsedRole === 'CLIENT') {
            localStorage.setItem('role', parsedRole);
            navigate('/dashboard/client');
          } else if (parsedRole === 'AGENT_GUICHET') {
            localStorage.setItem('role', parsedRole);
            navigate('/dashboard/agent');
          } else {
            setError('Rôle inconnu');
          }
        } catch (err) {
          setError('Rôle inconnu');
        }
      }

    } catch (err) {
      console.error(err.response || err);
      setError(err.response?.data?.message || 'Erreur de connexion');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
      
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6 border border-slate-200">
          
          {/* Logo/Brand */}
          <div className="flex justify-center mb-2">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>

          {/* Title */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-800">
              Connexion
            </h2>
            <p className="text-slate-500 mt-1 text-sm">Accédez à votre espace</p>
          </div>

          {/* Error message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Username */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Nom d'utilisateur
              </label>
              <input
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Votre nom d'utilisateur"
                className="block w-full border border-slate-300 rounded-lg px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Mot de passe
              </label>
              <input
                value={password}
                onChange={e => setPassword(e.target.value)}
                type="password"
                placeholder="Votre mot de passe"
                className="block w-full border border-slate-300 rounded-lg px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>

            {/* Submit button */}
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold px-6 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Connexion en cours...
                </span>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          
        </div>

      </div>
    </div>
  );
};

export default Login;