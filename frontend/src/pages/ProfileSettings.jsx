import React, { useState } from 'react';
import { KeyRound, UserCheck } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { changePassword } from '../services/authService';

export default function ProfileSettings() {
  const { user, refreshUser } = useAuth();
  const { addToast } = useApp();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshUser();
      addToast('Password updated successfully.', 'success');
    } catch (err) {
      setError(err.message || 'Password update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Account &amp; Security Profile</h2>
          <p className="page-description">
            Inspect your assigned forensic role and manage your password.
          </p>
        </div>
      </div>

      <div className="two-col-even">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <UserCheck size={17} color="var(--primary)" />
              Identity &amp; Role
            </h3>
            <StatusBadge status={user?.is_demo ? 'DEMO' : 'SUPPORTED'} label={user?.is_demo ? 'DEMO ACCOUNT' : 'ACTIVE'} />
          </div>
          <div className="card-body">
            <div className="kv-grid">
              <div className="kv-item">
                <span className="kv-label">Full Name</span>
                <span className="kv-value">{user?.full_name}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Username</span>
                <span className="kv-value mono">{user?.username}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Email</span>
                <span className="kv-value">{user?.email}</span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Assigned Role</span>
                <span className="kv-value">
                  <StatusBadge status="INFO" label={user?.role} />
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Last Login</span>
                <span className="kv-value mono" style={{ fontSize: 12 }}>
                  {user?.last_login ? new Date(user.last_login).toLocaleString() : 'Current session'}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Account Created</span>
                <span className="kv-value mono" style={{ fontSize: 12 }}>
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <KeyRound size={17} color="var(--primary)" />
              Change Password
            </h3>
          </div>
          <div className="card-body">
            {error && <div className="notice-banner danger">{error}</div>}
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Current Password</label>
                <input
                  type="password"
                  className="input"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div>
                <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>New Password</label>
                <input
                  type="password"
                  className="input"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 10 chars, upper, lower, digit, symbol"
                />
              </div>
              <div>
                <label className="section-label" style={{ display: 'block', marginBottom: 4 }}>Confirm New Password</label>
                <input
                  type="password"
                  className="input"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
