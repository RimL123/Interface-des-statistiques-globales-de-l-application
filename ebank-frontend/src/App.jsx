import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import jwtDecode from 'jwt-decode';
import Login from './pages/Login';
import ClientDashboard from './pages/ClientDashboard';
import AgentDashboard from './pages/AgentDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import Virement from './pages/Virement';
import Rib from './pages/Rib';
import ClientManagement from './pages/ClientManagement';
import CompteCreation from './pages/CompteCreation';
import Statistics from './pages/Statistics';

function Header({ token, onLogout }) {
  let userRoles = [];
  let username = null;
  if (token) {
    try {
      const decoded = jwtDecode(token);
      const rolesClaim = decoded.roles || decoded.authorities || decoded.role;
      if (Array.isArray(rolesClaim)) {
        userRoles = rolesClaim.map(r => (typeof r === 'string' ? r.replace('ROLE_', '') : (r.name || r.authority || '')));
      } else if (typeof rolesClaim === 'string') {
        userRoles = [rolesClaim.replace('ROLE_', '')];
      }
      username = decoded.sub || decoded.username || decoded.name || null;
    } catch (err) {
      console.warn('Invalid token in header', err);
    }

    // Fallback to stored role/username
    if (userRoles.length === 0) {
      const storedRole = localStorage.getItem('role');
      if (storedRole) userRoles = [storedRole];
    }
    if (!username) {
      username = localStorage.getItem('username') || null;
    }
  }

  return (
    <header className="bg-white shadow">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="font-bold text-lg">EBank</Link>
          {!token && <Link to="/login" className="text-sm text-gray-600">Login</Link>}

          {token && userRoles.includes('CLIENT') && (
            <>
              <Link to="/dashboard/client" className="text-sm text-gray-700">Dashboard</Link>
              <Link to="/virement" className="text-sm text-gray-700">Virement</Link>
            </>
          )}

          {token && userRoles.includes('AGENT_GUICHET') && (
            <>
              <Link to="/dashboard/agent" className="text-sm text-gray-700">Dashboard Agent</Link>
              <Link to="/rib" className="text-sm text-gray-700">RIB</Link>
              <Link to="/clients" className="text-sm text-gray-700">Clients</Link>
              <Link to="/comptes/creation" className="text-sm text-gray-700">Créer compte</Link>
              <Link to="/statistics" className="text-sm text-gray-700">Statistiques</Link>
            </>
          )}
        </div>

        <div className="flex-1" />

        {token && (
          <div className="flex items-center gap-3">
            {username && <span className="text-sm text-gray-600">{username}</span>}
            <button onClick={onLogout} className="px-3 py-1 bg-red-500 text-white rounded">Logout</button>
          </div>
        )}
      </div>
    </header>
  );
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setToken(localStorage.getItem('token'));
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header token={token} onLogout={handleLogout} />

      <main className="max-w-6xl mx-auto px-4 py-8">
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/dashboard/client" element={
          <ProtectedRoute role="CLIENT">
            <ClientDashboard />
          </ProtectedRoute>
        } />

        <Route path="/dashboard/agent" element={
          <ProtectedRoute role="AGENT_GUICHET">
            <AgentDashboard />
          </ProtectedRoute>
        } />

        <Route path="/virement" element={
          <ProtectedRoute role="CLIENT">
            <Virement />
          </ProtectedRoute>
        } />

        <Route path="/rib" element={
          <ProtectedRoute role="AGENT_GUICHET">
            <Rib />
          </ProtectedRoute>
        } />

        <Route path="/clients" element={
          <ProtectedRoute role="AGENT_GUICHET">
            <ClientManagement />
          </ProtectedRoute>
        } />

        <Route path="/comptes/creation" element={
          <ProtectedRoute role="AGENT_GUICHET">
            <CompteCreation />
          </ProtectedRoute>
        } />

        <Route path="/statistics" element={
          <ProtectedRoute role="AGENT_GUICHET">
            <Statistics />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
      </main>
    </div>
  );
}

export default App;
