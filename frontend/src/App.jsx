import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ProfileSettings from './pages/ProfileSettings';
import Dashboard from './pages/Dashboard';
import EvidenceExplorer from './pages/EvidenceExplorer';
import IncidentTimeline from './pages/IncidentTimeline';
import EvidenceGraph from './pages/EvidenceGraph';
import InvestigationRoom from './pages/InvestigationRoom';
import IncidentReplay from './pages/IncidentReplay';
import BlastRadius from './pages/BlastRadius';
import Benchmarking from './pages/Benchmarking';
import Copilot from './pages/Copilot';
import ForensicReport from './pages/ForensicReport';
import TrustPassports from './pages/TrustPassports';
import PassportVerification from './pages/PassportVerification';
import SecurityAudit from './pages/SecurityAudit';
import UserManagement from './pages/UserManagement';
import Settings from './pages/Settings';

function ShellPage({ allowedRoles, children }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            <Route path="/" element={<ShellPage><Dashboard /></ShellPage>} />
            <Route path="/evidence" element={<ShellPage><EvidenceExplorer /></ShellPage>} />
            <Route path="/timeline" element={<ShellPage><IncidentTimeline /></ShellPage>} />
            <Route path="/graph" element={<ShellPage><EvidenceGraph /></ShellPage>} />
            <Route path="/investigation" element={<ShellPage><InvestigationRoom /></ShellPage>} />
            <Route path="/investigation/:incidentId" element={<ShellPage><InvestigationRoom /></ShellPage>} />
            <Route path="/replay" element={<ShellPage><IncidentReplay /></ShellPage>} />
            <Route path="/blast-radius" element={<ShellPage><BlastRadius /></ShellPage>} />
            <Route
              path="/benchmarking"
              element={<ShellPage allowedRoles={['Administrator', 'Investigator']}><Benchmarking /></ShellPage>}
            />
            <Route
              path="/copilot"
              element={<ShellPage allowedRoles={['Administrator', 'Investigator']}><Copilot /></ShellPage>}
            />
            <Route path="/reports" element={<ShellPage><ForensicReport /></ShellPage>} />
            <Route path="/passports" element={<ShellPage><TrustPassports /></ShellPage>} />
            <Route path="/passports/verify" element={<ShellPage><PassportVerification /></ShellPage>} />
            <Route
              path="/admin/users"
              element={<ShellPage allowedRoles={['Administrator']}><UserManagement /></ShellPage>}
            />
            <Route
              path="/security"
              element={<ShellPage allowedRoles={['Administrator']}><SecurityAudit /></ShellPage>}
            />
            <Route
              path="/settings"
              element={<ShellPage allowedRoles={['Administrator']}><Settings /></ShellPage>}
            />
            <Route path="/profile" element={<ShellPage><ProfileSettings /></ShellPage>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
