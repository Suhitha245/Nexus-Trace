import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { signIn, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    navigate(redirectTo, { replace: true });
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your username or email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn({ identifier: identifier.trim(), password, remember_me: rememberMe });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <span className="brand-icon" style={{ width: 42, height: 42 }}>
            <Shield size={22} />
          </span>
          <div>
            <div style={{ fontSize: 19, fontWeight: 700, color: '#fff', letterSpacing: '0.04em' }}>
              NEXUS-TRACE
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              Autonomous Cross-System Digital Forensics
            </div>
          </div>
        </div>

        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#fff', lineHeight: 1.25, margin: '0 0 12px' }}>
          From Fragmented Digital Evidence to Explainable Intelligence.
        </h1>
        <p style={{ color: '#cbd5e1', fontSize: 14, lineHeight: 1.6, margin: '0 0 28px', maxWidth: 460 }}>
          Eight specialized forensic agents reconstruct incident timelines, verify SHA-256 evidence integrity,
          challenge unsupported hypotheses, and issue verifiable Trust Passports.
        </p>

        {/* Clean Enterprise Cybersecurity SVG Illustration */}
        <svg viewBox="0 0 420 180" style={{ width: '100%', maxWidth: 420, marginBottom: 24 }} aria-hidden="true">
          <rect x="8" y="14" width="404" height="152" rx="14" fill="#1e2f48" stroke="#334a6b" />
          <circle cx="78" cy="90" r="34" fill="#2563eb" fillOpacity="0.18" stroke="#3b82f6" strokeWidth="2" />
          <path d="M78 68 L95 76 V92 C95 103 87 112 78 116 C69 112 61 103 61 92 V76 Z" fill="#2563eb" />
          <path d="M71 91 L76 96 L86 85" stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <line x1="112" y1="90" x2="178" y2="56" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="112" y1="90" x2="178" y2="90" stroke="#60a5fa" strokeWidth="1.5" />
          <line x1="112" y1="90" x2="178" y2="124" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="4 3" />
          <rect x="178" y="40" width="110" height="28" rx="6" fill="#172438" stroke="#3b82f6" />
          <text x="190" y="58" fill="#e2e8f0" fontSize="10" fontFamily="Inter, sans-serif">SHA-256 Verified</text>
          <rect x="178" y="76" width="110" height="28" rx="6" fill="#172438" stroke="#334a6b" />
          <text x="190" y="94" fill="#e2e8f0" fontSize="10" fontFamily="Inter, sans-serif">8-Agent Pipeline</text>
          <rect x="178" y="112" width="110" height="28" rx="6" fill="#172438" stroke="#334a6b" />
          <text x="190" y="130" fill="#e2e8f0" fontSize="10" fontFamily="Inter, sans-serif">Trust Passport</text>
          <line x1="288" y1="54" x2="334" y2="90" stroke="#60a5fa" strokeWidth="1.5" />
          <line x1="288" y1="90" x2="334" y2="90" stroke="#60a5fa" strokeWidth="1.5" />
          <line x1="288" y1="126" x2="334" y2="90" stroke="#60a5fa" strokeWidth="1.5" />
          <circle cx="358" cy="90" r="24" fill="#16a34a" fillOpacity="0.2" stroke="#22c55e" strokeWidth="2" />
          <text x="342" y="94" fill="#dcfce7" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">AUDIT</text>
        </svg>

        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12, color: '#94a3b8' }}>
          <span>• Read-Only Evidence Posture</span>
          <span>• Role-Based Access Control</span>
          <span>• Cryptographic Passports</span>
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
          <div style={{ marginBottom: 22 }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
              Sign in to NEXUS-TRACE
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Enter your investigator or administrator credentials to continue.
            </p>
          </div>

          {error && (
            <div className="notice-banner danger" style={{ marginBottom: 16 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div>
              <label className="section-label" htmlFor="login-identifier" style={{ display: 'block', marginBottom: 6 }}>
                Username or Email
              </label>
              <div className="input-wrap">
                <User size={15} className="input-icon" />
                <input
                  id="login-identifier"
                  className="input with-icon"
                  placeholder="username or name@organization.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="section-label" htmlFor="login-password" style={{ display: 'block', marginBottom: 6 }}>
                Password
              </label>
              <div className="input-wrap" style={{ position: 'relative' }}>
                <Lock size={15} className="input-icon" />
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  className="input with-icon"
                  style={{ paddingRight: 40 }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    padding: 4,
                  }}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me (7 days)
              </label>
              <Link to="/forgot-password" style={{ color: 'var(--primary)', fontWeight: 500 }}>
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ height: 40, fontSize: 14, fontWeight: 600 }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight size={15} />}
            </button>
          </form>

          <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
            New to the team?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
