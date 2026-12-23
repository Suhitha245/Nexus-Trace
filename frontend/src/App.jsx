import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import EvidenceExplorer from './pages/EvidenceExplorer';
import IncidentTimeline from './pages/IncidentTimeline';
import EvidenceGraph from './pages/EvidenceGraph';
import InvestigationRoom from './pages/InvestigationRoom';
import Copilot from './pages/Copilot';
import ForensicReport from './pages/ForensicReport';
import SecurityAudit from './pages/SecurityAudit';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/evidence" element={<EvidenceExplorer />} />
            <Route path="/timeline" element={<IncidentTimeline />} />
            <Route path="/graph" element={<EvidenceGraph />} />
            <Route path="/investigation" element={<InvestigationRoom />} />
            <Route path="/investigation/:incidentId" element={<InvestigationRoom />} />
            <Route path="/copilot" element={<Copilot />} />
            <Route path="/reports" element={<ForensicReport />} />
            <Route path="/security" element={<SecurityAudit />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </AppProvider>
    </BrowserRouter>
  );
}
