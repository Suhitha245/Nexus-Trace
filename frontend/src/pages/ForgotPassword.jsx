import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { requestPasswordReset } from '../services/authService';

export default function ForgotPassword() {
  const { authConfig } = useAuth();
  const [email, setEmail] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setSubmitting(true);
    try {
      const res = await requestPasswordReset({ email });
      setStatusMsg(res.message);
    } catch (err) {
      setError(err.message || 'Password recovery unavailable.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth-form-pane" style={{ background: 'var(--page-bg)' }}>
        <div className="auth-card" style={{ maxWidth: 440 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <span className="brand-icon"><Shield size={18} /></span>
            <span style={{ fontWeight: 700, fontSize: 16 }}>NEXUS-TRACE</span>
          </div>

          <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700 }}>Password Recovery</h2>
          {!authConfig.email_delivery_configured && (
            <div className="notice-banner warning" style={{ marginBottom: 14 }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>
                Email delivery (SMTP) is not configured on this server. Password reset emails cannot be sent automatically — contact your NEXUS-TRACE Administrator to reset your password.
              </span>
            </div>
          )}

          {error && <div className="notice-banner danger" style={{ marginBottom: 14 }}>{error}</div>}
          {statusMsg && (
            <div className="notice-banner" style={{ marginBottom: 14 }}>
              <CheckCircle2 size={16} />
              <span>{statusMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Registered Email</label>
              <input
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.com"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Checking...' : 'Request Password Reset'}
            </button>
          </form>

          <div style={{ marginTop: 16, fontSize: 13 }}>
            <Link to="/login" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 500 }}>
              <ArrowLeft size={14} /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
