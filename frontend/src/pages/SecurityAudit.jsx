
import React, { useMemo, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Activity,
  Search,
  Filter,
  Clock,
  User,
  Database,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Eye,
  RefreshCw,
  Download,
  Server,
  KeyRound,
  Fingerprint,
} from "lucide-react";

const auditLogs = [
  {
    id: "AUD-001",
    time: "09:15:22",
    user: "System Admin",
    action: "Investigation Created",
    resource: "INC-001",
    category: "Incident",
    status: "Success",
    details: "Sample incident record created.",
  },
  {
    id: "AUD-002",
    time: "09:18:32",
    user: "Evidence Collector",
    action: "Evidence Registered",
    resource: "EVD-001",
    category: "Evidence",
    status: "Success",
    details: "Sample server access log registered.",
  },
  {
    id: "AUD-003",
    time: "09:20:15",
    user: "Evidence Collector",
    action: "Evidence Registered",
    resource: "EVD-002",
    category: "Evidence",
    status: "Success",
    details: "Sample database error log registered.",
  },
  {
    id: "AUD-004",
    time: "09:25:10",
    user: "Integrity Agent",
    action: "Integrity Check Requested",
    resource: "EVD-004",
    category: "Integrity",
    status: "Pending",
    details: "Integrity verification has not been performed.",
  },
  {
    id: "AUD-005",
    time: "09:31:05",
    user: "System Admin",
    action: "Investigation Updated",
    resource: "INC-001",
    category: "Incident",
    status: "Success",
    details: "Sample investigation status updated.",
  },
  {
    id: "AUD-006",
    time: "09:40:45",
    user: "Forensic Analyst",
    action: "Report Prepared",
    resource: "REPORT-001",
    category: "Report",
    status: "Success",
    details: "Demonstration report prepared.",
  },
];

const securityChecks = [
  {
    name: "Authentication Monitoring",
    description: "Authentication activity monitoring",
    status: "Demo",
    icon: Lock,
  },
  {
    name: "Access Control",
    description: "Role-based access control interface",
    status: "Demo",
    icon: KeyRound,
  },
  {
    name: "Evidence Integrity",
    description: "SHA-256 verification workflow",
    status: "Pending",
    icon: Fingerprint,
  },
  {
    name: "Audit Logging",
    description: "Investigation activity records",
    status: "Demo",
    icon: FileText,
  },
];

function SecurityAudit() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedLog, setSelectedLog] = useState(null);

  const filters = [
    "All",
    "Incident",
    "Evidence",
    "Integrity",
    "Report",
  ];

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const query = searchTerm.toLowerCase();

      const matchesSearch =
        log.id.toLowerCase().includes(query) ||
        log.user.toLowerCase().includes(query) ||
        log.action.toLowerCase().includes(query) ||
        log.resource.toLowerCase().includes(query);

      const matchesFilter =
        activeFilter === "All" ||
        log.category === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [searchTerm, activeFilter]);

  const exportAuditLogs = () => {
    const headers = [
      "Audit ID",
      "Time",
      "User",
      "Action",
      "Resource",
      "Category",
      "Status",
    ];

    const rows = filteredLogs.map((log) => [
      log.id,
      log.time,
      log.user,
      log.action,
      log.resource,
      log.category,
      log.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "NEXUS-TRACE-audit-demo.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearchTerm("");
    setActiveFilter("All");
  };

  return (
    <div className="security-page">
      <div className="security-header">
        <div>
          <div className="security-eyebrow">
            <ShieldCheck size={15} />
            PLATFORM SECURITY
          </div>

          <h1>Security & Audit</h1>

          <p>
            Monitor security controls, review audit activity,
            and inspect evidence integrity status.
          </p>
        </div>

        <div className="security-demo-label">
          <span></span>
          DEMO MONITORING
        </div>
      </div>

      <div className="security-alert-banner">
        <ShieldAlert size={21} />
        <div>
          <strong>Verification required</strong>
          <p>
            Evidence integrity checks are pending. Security
            controls displayed here are interface demonstrations,
            not live security monitoring.
          </p>
        </div>
      </div>

      <div className="security-stats">
        <div className="security-stat-card">
          <div className="security-stat-icon blue">
            <Activity size={21} />
          </div>
          <div>
            <strong>06</strong>
            <span>Sample Audit Events</span>
          </div>
        </div>

        <div className="security-stat-card">
          <div className="security-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <strong>05</strong>
            <span>Sample Successful Events</span>
          </div>
        </div>

        <div className="security-stat-card">
          <div className="security-stat-icon orange">
            <AlertTriangle size={21} />
          </div>
          <div>
            <strong>01</strong>
            <span>Pending Verification</span>
          </div>
        </div>

        <div className="security-stat-card">
          <div className="security-stat-icon purple">
            <Database size={21} />
          </div>
          <div>
            <strong>04</strong>
            <span>Security Control Areas</span>
          </div>
        </div>
      </div>

      <section className="security-controls-section">
        <div className="security-section-heading">
          <div>
            <h3>Security Control Overview</h3>
            <p>Demonstration of platform security capabilities.</p>
          </div>
          <ShieldCheck size={21} />
        </div>

        <div className="security-control-grid">
          {securityChecks.map((check) => {
            const Icon = check.icon;

            return (
              <div className="security-control-card" key={check.name}>
                <div className="security-control-top">
                  <div className="security-control-icon">
                    <Icon size={21} />
                  </div>

                  <span
                    className={`security-control-status ${
                      check.status === "Pending" ? "pending" : ""
                    }`}
                  >
                    {check.status}
                  </span>
                </div>

                <h4>{check.name}</h4>
                <p>{check.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="security-audit-section">
        <div className="security-section-heading">
          <div>
            <h3>Audit Trail</h3>
            <p>
              Review sample actions recorded during the investigation.
            </p>
          </div>

          <button
            type="button"
            className="security-export-btn"
            onClick={exportAuditLogs}
          >
            <Download size={16} />
            Export Logs
          </button>
        </div>

        <div className="security-toolbar">
          <div className="security-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search audit ID, user, action, or resource..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />
          </div>

          <button
            type="button"
            className="security-reset-btn"
            onClick={resetFilters}
          >
            <RefreshCw size={14} />
            Reset
          </button>
        </div>

        <div className="security-filter-list">
          <Filter size={15} />

          {filters.map((filter) => (
            <button
              type="button"
              key={filter}
              className={activeFilter === filter ? "active" : ""}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="security-table-wrapper">
          <table className="security-table">
            <thead>
              <tr>
                <th>Audit ID</th>
                <th>Timestamp</th>
                <th>User / Agent</th>
                <th>Action</th>
                <th>Resource</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <strong className="security-audit-id">
                      {log.id}
                    </strong>
                  </td>

                  <td>
                    <span className="security-time">
                      <Clock size={13} />
                      {log.time}
                    </span>
                  </td>

                  <td>
                    <span className="security-user">
                      <User size={14} />
                      {log.user}
                    </span>
                  </td>

                  <td>{log.action}</td>

                  <td>
                    <span className="security-resource">
                      {log.resource}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`security-event-status ${
                        log.status === "Pending" ? "pending" : ""
                      }`}
                    >
                      {log.status === "Pending" ? (
                        <AlertTriangle size={13} />
                      ) : (
                        <CheckCircle2 size={13} />
                      )}
                      {log.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="security-view-btn"
                      onClick={() => setSelectedLog(log)}
                    >
                      <Eye size={15} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="security-empty">
                      <Search size={25} />
                      <strong>No audit records found</strong>
                      <span>Try another search or filter.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="security-integrity-section">
        <div className="security-integrity-icon">
          <Fingerprint size={25} />
        </div>

        <div className="security-integrity-content">
          <h3>Evidence Integrity Verification</h3>
          <p>
            Evidence records are awaiting verification. A real
            implementation must calculate SHA-256 hashes from
            original evidence files and compare them against
            securely stored reference hashes.
          </p>
        </div>

        <span className="security-integrity-pending">
          <AlertTriangle size={14} />
          Pending
        </span>
      </section>

      <div className="security-footer-note">
        <Server size={17} />
        <p>
          <strong>Security notice:</strong> All audit events and
          control statuses on this page are sample data. Live
          authentication, access control, tamper detection, and
          audit logging require backend integration.
        </p>
      </div>

      {selectedLog && (
        <div
          className="security-modal-overlay"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="security-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="security-modal-header">
              <div>
                <span>AUDIT EVENT DETAILS</span>
                <h2>{selectedLog.id}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLog(null)}
              >
                ×
              </button>
            </div>

            <div className="security-modal-body">
              <div>
                <span>Timestamp</span>
                <strong>{selectedLog.time}</strong>
              </div>

              <div>
                <span>User / Agent</span>
                <strong>{selectedLog.user}</strong>
              </div>

              <div>
                <span>Action</span>
                <strong>{selectedLog.action}</strong>
              </div>

              <div>
                <span>Resource</span>
                <strong>{selectedLog.resource}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{selectedLog.category}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{selectedLog.status}</strong>
              </div>

              <div className="security-modal-description">
                <span>Description</span>
                <p>{selectedLog.details}</p>
              </div>
            </div>

            <button
              type="button"
              className="security-modal-close"
              onClick={() => setSelectedLog(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SecurityAudit;
