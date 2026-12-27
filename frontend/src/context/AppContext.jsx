import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchDashboardOverview } from '../services/incidentService';
import { PREVIEW_DASHBOARD } from '../data/demoPreviewData';
import { useAuth } from './AuthContext';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [backendConnected, setBackendConnected] = useState(false);
  const [environmentMode, setEnvironmentMode] = useState('DEMO ENVIRONMENT');
  const [dashboard, setDashboard] = useState(PREVIEW_DASHBOARD);
  const [selectedIncidentId, setSelectedIncidentId] = useState('INC-001');
  const [toasts, setToasts] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: 'n-1',
      title: 'Incident INC-001 flagged',
      detail: 'Database Connection Pool Saturation (HIGH severity, DEMO).',
      time: 'Just now',
      read: false,
    },
    {
      id: 'n-2',
      title: 'Evidence integrity pending',
      detail: 'Six evidence records await server-side SHA-256 verification.',
      time: 'System',
      read: false,
    },
  ]);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const refreshSystemStatus = useCallback(async () => {
    if (!isAuthenticated) return null;
    try {
      const data = await fetchDashboardOverview();
      setBackendConnected(true);
      setEnvironmentMode(data.environment_mode || 'DEMO ENVIRONMENT');
      setDashboard(data);
      if (data.active_incidents?.length && !selectedIncidentId) {
        setSelectedIncidentId(data.active_incidents[0].incident_id);
      }
      return data;
    } catch {
      setBackendConnected(false);
      setEnvironmentMode('DEMO ENVIRONMENT');
      setDashboard(PREVIEW_DASHBOARD);
      return null;
    }
  }, [isAuthenticated, selectedIncidentId]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshSystemStatus();
    } else {
      setBackendConnected(false);
    }
  }, [isAuthenticated, refreshSystemStatus]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = {
    backendConnected,
    environmentMode,
    dashboard,
    selectedIncidentId,
    setSelectedIncidentId,
    refreshSystemStatus,
    addToast,
    toasts,
    dismissToast: (id) => setToasts((prev) => prev.filter((t) => t.id !== id)),
    searchOpen,
    setSearchOpen,
    notifications,
    markAllNotificationsRead,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
