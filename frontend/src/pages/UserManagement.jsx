import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Search, KeyRound, Activity, Shield, X } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import { ConfirmDialog } from '../components/common/Feedback';
import {
  createAdminUser,
  fetchAdminUserActivity,
  fetchAdminUsers,
  resetAdminUserPassword,
  updateAdminUser,
} from '../services/adminService';
import { useApp } from '../context/AppContext';

export default function UserManagement() {
  const { addToast } = useApp();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    role: 'Viewer',
  });

  const [editUser, setEditUser] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [toggleTarget, setToggleTarget] = useState(null);
  const [activityData, setActivityData] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminUsers({
        search: search || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setUsers(data.items || []);
    } catch (err) {
      addToast(err.message || 'Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, addToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createAdminUser(createForm);
      addToast(`User ${createForm.username} created.`, 'success');
      setCreateOpen(false);
      setCreateForm({ full_name: '', username: '', email: '', password: '', role: 'Viewer' });
      loadUsers();
    } catch (err) {
      addToast(err.message || 'Create user failed.', 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    try {
      await updateAdminUser(editUser.user_id, {
        full_name: editUser.full_name,
        email: editUser.email,
        role: editUser.role,
      });
      addToast(`Updated ${editUser.username}.`, 'success');
      setEditUser(null);
      loadUsers();
    } catch (err) {
      addToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleToggleActive = async () => {
    if (!toggleTarget) return;
    const target = toggleTarget;
    setToggleTarget(null);
    try {
      await updateAdminUser(target.user_id, { is_active: !target.is_active });
      addToast(
        `${target.username} ${target.is_active ? 'deactivated' : 'activated'}.`,
        'success'
      );
      loadUsers();
    } catch (err) {
      addToast(err.message || 'Status update failed.', 'error');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      await resetAdminUserPassword(resetTarget.user_id, {
        new_password: resetPasswordVal,
        must_change_password: true,
      });
      addToast(`Password reset for ${resetTarget.username}.`, 'success');
      setResetTarget(null);
      setResetPasswordVal('');
    } catch (err) {
      addToast(err.message || 'Password reset failed.', 'error');
    }
  };

  const openActivity = async (userId) => {
    try {
      const data = await fetchAdminUserActivity(userId);
      setActivityData(data);
    } catch (err) {
      addToast(err.message || 'Unable to load activity.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">User Management</h2>
          <p className="page-description">
            Manage forensic analysts, role assignments, account status, and password resets.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
          <UserPlus size={14} /> Create User
        </button>
      </div>

      <div className="filter-bar">
        <div className="input-wrap">
          <Search size={15} className="input-icon" />
          <input
            className="input with-icon"
            placeholder="Search by full name, username, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
          <option value="ALL">All Roles</option>
          <option value="Administrator">Administrator</option>
          <option value="Investigator">Investigator</option>
          <option value="Viewer">Viewer</option>
        </select>
        <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
          <option value="ALL">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <LoadingState rows={5} label="Loading user directory..." />
        ) : users.length === 0 ? (
          <EmptyState icon={Shield} title="No matching users" description="Adjust search or filters." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.full_name}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        @{u.username} {u.is_demo && '· DEMO'}
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td><StatusBadge status="INFO" label={u.role} /></td>
                    <td>
                      <StatusBadge status={u.is_active ? 'SUPPORTED' : 'CHALLENGED'} label={u.is_active ? 'Active' : 'Deactivated'} dot />
                    </td>
                    <td className="mono" style={{ fontSize: 11.5 }}>
                      {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                    </td>
                    <td className="mono" style={{ fontSize: 11.5 }}>
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditUser({ ...u })}>
                          Edit
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setToggleTarget(u)}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          title="Reset password"
                          onClick={() => {
                            setResetTarget(u);
                            setResetPasswordVal('');
                          }}
                        >
                          <KeyRound size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          title="View activity"
                          onClick={() => openActivity(u.user_id)}
                        >
                          <Activity size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {createOpen && (
        <div className="modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 style={{ margin: 0, fontSize: 16 }}>Create User Account</h3>
              <button className="icon-btn" onClick={() => setCreateOpen(false)}><X size={15} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <input className="input" required placeholder="Full Name" value={createForm.full_name} onChange={(e) => setCreateForm((p) => ({ ...p, full_name: e.target.value }))} />
                <input className="input" required placeholder="Username" value={createForm.username} onChange={(e) => setCreateForm((p) => ({ ...p, username: e.target.value }))} />
                <input className="input" type="email" required placeholder="Email Address" value={createForm.email} onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))} />
                <input className="input" type="password" required placeholder="Temporary Password (min 10 chars)" value={createForm.password} onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))} />
                <select className="select" value={createForm.role} onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}>
                  <option value="Viewer">Viewer</option>
                  <option value="Investigator">Investigator</option>
                  <option value="Administrator">Administrator</option>
                </select>
              </div>
              <div className="drawer-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="modal-backdrop" onClick={() => setEditUser(null)}>
          <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 style={{ margin: 0, fontSize: 16 }}>Edit @{editUser.username}</h3>
              <button className="icon-btn" onClick={() => setEditUser(null)}><X size={15} /></button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <input className="input" required value={editUser.full_name} onChange={(e) => setEditUser((p) => ({ ...p, full_name: e.target.value }))} />
                <input className="input" type="email" required value={editUser.email} onChange={(e) => setEditUser((p) => ({ ...p, email: e.target.value }))} />
                <select className="select" value={editUser.role} onChange={(e) => setEditUser((p) => ({ ...p, role: e.target.value }))}>
                  <option value="Viewer">Viewer</option>
                  <option value="Investigator">Investigator</option>
                  <option value="Administrator">Administrator</option>
                </select>
              </div>
              <div className="drawer-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="modal-backdrop" onClick={() => setResetTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 style={{ margin: 0, fontSize: 16 }}>Reset Password: @{resetTarget.username}</h3>
              <button className="icon-btn" onClick={() => setResetTarget(null)}><X size={15} /></button>
            </div>
            <form onSubmit={handleResetPassword}>
              <div className="card-body">
                <input
                  type="password"
                  className="input"
                  required
                  placeholder="New temporary password (min 10 chars)"
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                />
              </div>
              <div className="drawer-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setResetTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Reset Password</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity Drawer */}
      {activityData && (
        <div className="drawer-backdrop" onClick={() => setActivityData(null)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 16 }}>User Activity: @{activityData.user.username}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{activityData.user.role}</div>
              </div>
              <button className="icon-btn" onClick={() => setActivityData(null)}><X size={15} /></button>
            </div>
            <div className="drawer-body">
              <div>
                <div className="section-label">Authentication Events</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activityData.login_events.map((ev) => (
                    <div key={ev.id} className="hash-box" style={{ fontSize: 11.5 }}>
                      <strong>{ev.event_type}</strong> · {ev.success ? 'SUCCESS' : 'FAILED'} · {new Date(ev.timestamp).toLocaleString()}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="section-label">Audit Actions</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activityData.audit_events.map((ev) => (
                    <div key={ev.event_id} className="hash-box" style={{ fontSize: 11.5 }}>
                      <strong>{ev.event_id}</strong> {ev.action} → {ev.target} [{ev.result}]
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.is_active ? 'Deactivate Account?' : 'Activate Account?'}
        message={`Confirm ${toggleTarget?.is_active ? 'deactivating' : 'activating'} @${toggleTarget?.username}. Deactivating revokes active sessions immediately.`}
        confirmLabel={toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
        danger={Boolean(toggleTarget?.is_active)}
        onConfirm={handleToggleActive}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
