import { Navigate } from 'react-router-dom';
import jwtDecode from 'jwt-decode';

const ProtectedRoute = ({ children, role }) => {
  const token = localStorage.getItem('token');

  if (!token) return <Navigate to="/login" replace />;

  let userRoles = [];
  let shouldRedirect = false;

  try {
    const decoded = jwtDecode(token);

    const rolesClaim = decoded.roles || decoded.authorities || decoded.role;

    if (Array.isArray(rolesClaim)) {
      userRoles = rolesClaim.map(r => (typeof r === 'string' ? r.replace('ROLE_', '') : (r.name || r.authority || '')));
    } else if (typeof rolesClaim === 'string') {
      userRoles = [rolesClaim.replace('ROLE_', '')];
    }

    // Fallback to localStorage role when token doesn't carry roles
    if (userRoles.length === 0) {
      const storedRole = localStorage.getItem('role');
      if (storedRole) userRoles = [storedRole];
    }

    // If a role is required, check membership
    if (role && !userRoles.includes(role)) {
      shouldRedirect = true;
    }
  } catch (err) {
    console.error('Invalid token', err);
    // Try to fall back on stored role before redirecting
    const storedRole = localStorage.getItem('role');
    if (storedRole) {
      userRoles = [storedRole];
      if (role && !userRoles.includes(role)) {
        shouldRedirect = true;
      } else {
        shouldRedirect = false;
      }
    } else {
      shouldRedirect = true;
    }
  }

  if (shouldRedirect) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
