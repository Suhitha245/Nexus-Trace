import React, { useEffect, useState } from 'react';
import { Settings as SettingsIcon, ShieldCheck, RefreshCw } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { LoadingState } from '../components/common/States';
import { ConfirmDialog } from '../components/common/Feedback';
import { fetchAdminSettings } from '../services/adminService';
import { resetDemoData } from '../services/investigationService';
import { useApp } from '../context/AppContext';

export default function Settings() {
  const { addToast, refreshSystemStatus } = useApp();
  const [cfg, setCfg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    fetchAdminSettings()
      .then(setCfg)
      .catch((err) => addToast(err.message || 'Failed to load settings.', 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  const handleReset = async () => {
    setConfirmReset(false);
    try {
      await resetDemoData();
      await refreshSystemStatus();
      addToast('Demo environment reset to baseline INC-001.', 'success');
    } catch (err) {
      addToast(err.message || 'Demo reset failed.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">System Settings</h2>
          <p className="page-description">
            Inspect active runtime security posture, AI configuration, and demo environment controls.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card"><LoadingState rows={4} /></div>
      ) : (
        <div className="two-col-even">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><SettingsIcon size={16} color="var(--primary)" /> Runtime &amp; Security Policy</h3>
              <StatusBadge status="SUPPORTED" label="READ-ONLY ENFORCED" />
            </div>
            <div className="card-body">
              <div className="kv-grid">
                <div className="kv-item">
                  <span className="kv-label">Environment</span>
                  <span className="kv-value">{cfg?.app_env}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Demo Mode</span>
                  <span className="kv-value">{cfg?.demo_mode ? 'Enabled (DEMO)' : 'Disabled'}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Gemini AI</span>
                  <span className="kv-value">
                    {cfg?.gemini_configured ? `Configured (${cfg.gemini_model})` : 'Unconfigured (Deterministic Fallback)'}
                  </span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Email Delivery (SMTP)</span>
                  <span className="kv-value">{cfg?.email_delivery_configured ? 'Configured' : 'Not Configured'}</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Session TTL</span>
                  <span className="kv-value">{cfg?.session_ttl_hours}h (Remember me: {cfg?.remember_me_ttl_days}d)</span>
                </div>
                <div className="kv-item">
                  <span className="kv-label">Login Rate Limit</span>
                  <span className="kv-value">
                    {cfg?.login_rate_limit_attempts} attempts / {cfg?.login_rate_limit_window_seconds}s
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><ShieldCheck size={16} color="var(--primary)" /> Demo Environment Controls</h3>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                Reset simulated incidents, evidence records, investigations, and reports back to the clean <code>INC-001</code> baseline. User accounts and login audit records are preserved.
              </p>
              <div>
                <button className="btn btn-secondary" onClick={() => setConfirmReset(true)}>
                  <RefreshCw size={14} /> Reset Demo Baseline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demo Baseline?"
        message="This resets all simulated incidents, investigations, and reports to baseline INC-001."
        confirmLabel="Reset Demo"
        danger
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
