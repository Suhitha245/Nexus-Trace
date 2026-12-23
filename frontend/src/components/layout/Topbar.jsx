import React, { useState } from 'react';
import { Bell, ChevronRight, Menu, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Topbar({ breadcrumbSection = 'Workspace', pageTitle = 'System Overview', onMenuClick }) {
  const { setSearchOpen, notifications, markAllNotificationsRead, environmentMode } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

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

        <div className="avatar-btn" title={`Active role: Lead Investigator (${environmentMode})`}>
          <span className="avatar-circle">IN</span>
          <span className="avatar-meta">
            <span className="avatar-name">Investigator</span>
            <span className="avatar-role">Read-Only Analyst</span>
          </span>
        </div>
      </div>
    </header>
  );
}
