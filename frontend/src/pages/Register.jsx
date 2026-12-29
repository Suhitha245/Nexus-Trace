import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, AlertCircle, CheckCircle2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { registerUser } from '../services/authService';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    role: 'Investigator',
    password: '',
    confirm_password: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const update = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerUser(form);
      setSuccessMsg(res.message || 'Account created. Redirecting to Sign In...');
      window.setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth-form-pane" style={{ background: 'var(--page-bg)' }}>
        <div className="auth-card" style={{ maxWidth: 460 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <span className="brand-icon">
              <Shield size={18} />
            </span>
            <span style={{ fontWeight: 700, fontSize: 16 }}>NEXUS-TRACE</span>
          </div>

          <h2 style={{ margin: '0 0 4px', fontSize: 21, fontWeight: 700 }}>Create Account</h2>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--text-secondary)' }}>
            Register with your own email, password, and forensic role.
          </p>

          {error && (
            <div className="notice-banner danger" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="notice-banner" style={{ marginBottom: 14, borderColor: 'var(--success-border)', background: 'var(--success-soft)', color: 'var(--success)' }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Full Name</label>
              <input className="input" required value={form.full_name} onChange={update('full_name')} placeholder="Jane Doe" />
            </div>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Username</label>
              <input className="input" required value={form.username} onChange={update('username')} placeholder="jane_doe" />
            </div>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Email Address</label>
              <input className="input" type="email" required value={form.email} onChange={update('email')} placeholder="jane@organization.com" />
            </div>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Role</label>
              <select className="select" style={{ width: '100%' }} value={form.role} onChange={update('role')}>
                <option value="Investigator">Investigator</option>
                <option value="Administrator">Administrator</option>
                <option value="Viewer">Viewer</option>
              </select>
            </div>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPwd ? 'text' : 'password'}
                  style={{ paddingRight: 40 }}
                  required
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Min 10 chars, upper, lower, digit, symbol"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', padding: 4 }}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showConfirm ? 'text' : 'password'}
                  style={{ paddingRight: 40 }}
                  required
                  value={form.confirm_password}
                  onChange={update('confirm_password')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', padding: 4 }}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ height: 40, marginTop: 6 }} disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Account'}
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
