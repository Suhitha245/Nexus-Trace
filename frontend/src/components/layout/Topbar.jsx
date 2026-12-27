import React, { useState } from 'react';
import { Bell, ChevronRight, Menu, Search, LogOut, KeyRound, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export default function Topbar({ breadcrumbSection = 'Workspace', pageTitle = 'System Overview', onMenuClick }) {
  const navigate = useNavigate();
  const { setSearchOpen, notifications, markAllNotificationsRead } = useApp();
  const { user, signOut } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const initials = (user?.full_name || user?.username || 'IN')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu-btn" onClick={onMenuClick} aria-label="Open navigation menu">
          <Menu size={18} />
        </button>
        <div className="breadcrumb-row">
          <div className="breadcrumb">
            <span>{breadcrumbSection}</span>
            <ChevronRight size={12} />
            <span>{pageTitle}</span>
          </div>
          <h1 className="topbar-title">{pageTitle}</h1>
        </div>
      </div>

      <div className="topbar-right">
        <button
          className="search-trigger"
          onClick={() => setSearchOpen(true)}
          aria-label="Open global search"
        >
          <span className="search-trigger-left">
            <Search size={14} />
            <span className="search-label">Search incidents, EVD...</span>
          </span>
          <span className="kbd-hint">Ctrl K</span>
        </button>

        <div style={{ position: 'relative' }}>
          <button
            className="icon-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && <span className="notif-dot" />}
          </button>

          {notifOpen && (
            <div
              className="modal-card"
              style={{
                position: 'absolute',
                right: 0,
                top: 44,
                width: 320,
                zIndex: 50,
              }}
            >
              <div className="card-header" style={{ padding: '12px 14px' }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>Notifications</span>
                <button className="btn btn-ghost btn-sm" onClick={markAllNotificationsRead}>
                  Mark read
                </button>
              </div>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '11px 14px',
                      borderBottom: '1px solid var(--border)',
                      background: n.read ? '#fff' : 'var(--primary-soft)',
                    }}
                  >
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{n.detail}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{n.time}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className="avatar-btn"
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
            aria-label="User profile menu"
          >
            <span className="avatar-circle">{initials}</span>
            <span className="avatar-meta">
              <span className="avatar-name">{user?.full_name || 'User'}</span>
              <span className="avatar-role">{user?.role || 'Viewer'}</span>
            </span>
            <ChevronDown size={14} color="var(--text-secondary)" />
          </button>

          {profileOpen && (
            <div
              className="modal-card"
              style={{
                position: 'absolute',
                right: 0,
                top: 44,
                width: 240,
                zIndex: 50,
              }}
            >
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{user?.full_name}</div>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  @{user?.username}
                </div>
                <div style={{ marginTop: 4 }}>
                  <span className="badge badge-info">{user?.role}</span>
                </div>
              </div>
              <div style={{ padding: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/profile');
                  }}
                >
                  <KeyRound size={14} /> Change Password &amp; Profile
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ justifyContent: 'flex-start', color: 'var(--danger)' }}
                  onClick={async () => {
                    setProfileOpen(false);
                    await signOut();
                    navigate('/login');
                  }}
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
