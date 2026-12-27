import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../common/States';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--page-bg)' }}>
        <div className="card" style={{ width: 380 }}>
          <LoadingState rows={3} label="Verifying forensic session..." />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="card" style={{ maxWidth: 520, margin: '40px auto' }}>
        <div className="card-body empty-state">
          <ShieldAlert size={34} color="var(--danger)" />
          <h2 style={{ margin: '6px 0 4px', fontSize: 17 }}>Access Restricted</h2>
          <p style={{ margin: 0, fontSize: 13 }}>
            Your current role (<strong>{user.role}</strong>) does not have permission to access this module.
            Required role: {allowedRoles.join(' or ')}.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
