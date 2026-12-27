
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";

import {
  Shield,
  LayoutDashboard,
  Database,
  Clock,
  GitBranch,
  BrainCircuit,
  FileText,
  Settings,
  Activity,
} from "lucide-react";

import Dashboard from "./pages/Dashboard";
import EvidenceExplorer from "./pages/EvidenceExplorer";
import IncidentTimeline from "./pages/IncidentTimeline";
import EvidenceGraph from "./pages/EvidenceGraph";
import InvestigationRoom from "./pages/InvestigationRoom";
import ForensicReport from "./pages/ForensicReport";
import SecurityAudit from "./pages/SecurityAudit";

const navigation = [
  { name: "Overview", path: "/", icon: LayoutDashboard },
  { name: "Evidence Explorer", path: "/evidence", icon: Database },
  { name: "Incident Timeline", path: "/timeline", icon: Clock },
  { name: "Relationship Graph", path: "/graph", icon: GitBranch },
  { name: "Investigation Room", path: "/investigation", icon: BrainCircuit },
  { name: "Forensic Report", path: "/report", icon: FileText },
  { name: "Security & Audit", path: "/security", icon: Settings },
];

function MainLayout() {
  const location = useLocation();

  const currentPage =
    navigation.find((item) => item.path === location.pathname)?.name ||
    "Overview";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand sidebar-logo">
          <div className="brand-icon sidebar-logo-icon">
            <Shield size={25} />
          </div>
          <div>
            <h2>NEXUS-TRACE</h2>
            <span>FORENSICS INTELLIGENCE</span>
          </div>
        </div>

        <div className="sidebar-label sidebar-section-title">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot"></span>
            Demo Environment
          </div>
          <p>Digital Forensics Intelligence Platform</p>
          <small>Version 1.0.0</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="breadcrumb">NEXUS-TRACE / </span>
            <strong>{currentPage}</strong>
          </div>

          <div className="topbar-right topbar-actions">
            <span className="topbar-status">
              <Activity size={16} />
              System Monitoring
            </span>
            <span className="user-avatar">NT</span>
          </div>
        </header>

        <div className="page-container page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/evidence" element={<EvidenceExplorer />} />
            <Route path="/timeline" element={<IncidentTimeline />} />
            <Route path="/graph" element={<EvidenceGraph />} />
            <Route path="/investigation" element={<InvestigationRoom />} />
            <Route path="/report" element={<ForensicReport />} />
            <Route path="/security" element={<SecurityAudit />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <MainLayout />
    </BrowserRouter>
  );
}
