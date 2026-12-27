
import React from "react";
import {
  FileText,
  Download,
  Printer,
  ShieldCheck,
  AlertTriangle,
  Database,
  Clock,
  Activity,
  CheckCircle2,
  FileCheck,
  Network,
  CalendarDays,
} from "lucide-react";

const reportEvidence = [
  {
    id: "EVD-001",
    name: "server_access.log",
    source: "PostgreSQL Server",
    status: "Pending Verification",
  },
  {
    id: "EVD-002",
    name: "database_error.log",
    source: "Database Service",
    status: "Pending Verification",
  },
  {
    id: "EVD-003",
    name: "network_capture.pcap",
    source: "Network Gateway",
    status: "Pending Verification",
  },
  {
    id: "EVD-004",
    name: "system_snapshot.png",
    source: "Monitoring System",
    status: "Pending Verification",
  },
  {
    id: "EVD-005",
    name: "application_trace.log",
    source: "Order Service",
    status: "Pending Verification",
  },
  {
    id: "EVD-006",
    name: "incident_report.pdf",
    source: "Investigation Workspace",
    status: "Pending Verification",
  },
];

function ForensicReport() {
  const downloadReport = () => {
    const report = `
NEXUS-TRACE
DIGITAL FORENSIC INVESTIGATION REPORT

Incident ID: INC-001
Incident: Database Connection Pool Saturation
Report Date: 21 December 2026
Status: Under Investigation

1. EXECUTIVE SUMMARY

This demonstration report describes an infrastructure incident
scenario involving possible database connection pool saturation.

The investigation workspace contains sample evidence records,
illustrative service relationships, and preliminary hypotheses.

2. INCIDENT DETAILS

Incident ID: INC-001
Affected Service: PostgreSQL
Related Services: API Gateway, Order Service, Payment Service
Priority: High
Investigation Status: Under Investigation

3. EVIDENCE REGISTER

${reportEvidence
  .map(
    (item) =>
      `${item.id} | ${item.name} | ${item.source} | ${item.status}`
  )
  .join("\n")}

4. PRELIMINARY FINDINGS

- Possible database connection pool exhaustion.
- Possible application request delays.
- Possible cross-service dependency impact.

All findings require validation against original evidence
and verified system telemetry.

5. INTEGRITY AND VERIFICATION

The hash values in the application are demonstration placeholders.
No SHA-256 verification has been performed.

6. CONCLUSION

A final forensic conclusion cannot be issued until the original
evidence has been collected, validated, correlated, and reviewed.

END OF DEMONSTRATION REPORT
`;

    const blob = new Blob([report], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "NEXUS-TRACE-Forensic-Report.txt";
    link.click();

    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="report-page">
      <div className="report-header">
        <div>
          <div className="report-eyebrow">
            <FileText size={15} />
            FORENSIC DOCUMENTATION
          </div>

          <h1>Forensic Report</h1>

          <p>
            Review the structured investigation report and
            export a demonstration copy.
          </p>
        </div>

        <div className="report-actions">
          <button
            type="button"
            className="report-print-btn"
            onClick={printReport}
          >
            <Printer size={16} />
            Print
          </button>

          <button
            type="button"
            className="report-download-btn"
            onClick={downloadReport}
          >
            <Download size={16} />
            Export Report
          </button>
        </div>
      </div>

      <div className="report-demo-banner">
        <AlertTriangle size={18} />
        <div>
          <strong>Demonstration Report — Not a Verified Forensic Finding</strong>
          <p>
            This report contains illustrative incident and evidence
            information for the NEXUS-TRACE interface.
          </p>
        </div>
      </div>

      <div className="report-overview-grid">
        <div className="report-overview-card">
          <div className="report-overview-icon blue">
            <FileCheck size={21} />
          </div>
          <div>
            <strong>INC-001</strong>
            <span>Incident Reference</span>
          </div>
        </div>

        <div className="report-overview-card">
          <div className="report-overview-icon purple">
            <Database size={21} />
          </div>
          <div>
            <strong>06</strong>
            <span>Evidence Records</span>
          </div>
        </div>

        <div className="report-overview-card">
          <div className="report-overview-icon orange">
            <Activity size={21} />
          </div>
          <div>
            <strong>03</strong>
            <span>Preliminary Findings</span>
          </div>
        </div>

        <div className="report-overview-card">
          <div className="report-overview-icon green">
            <Clock size={21} />
          </div>
          <div>
            <strong>In Progress</strong>
            <span>Report Status</span>
          </div>
        </div>
      </div>

      <div className="report-layout">
        <main className="report-document">
          <div className="report-document-top">
            <div className="report-brand">
              <div className="report-brand-icon">
                <ShieldCheck size={25} />
              </div>
              <div>
                <strong>NEXUS-TRACE</strong>
                <span>DIGITAL FORENSICS PLATFORM</span>
              </div>
            </div>

            <span className="report-document-tag">
              DEMO REPORT
            </span>
          </div>

          <div className="report-document-title">
            <span>INCIDENT INVESTIGATION</span>
            <h2>Digital Forensic Investigation Report</h2>
            <p>
              Database Connection Pool Saturation
            </p>
          </div>

          <div className="report-meta-grid">
            <div>
              <span>Incident ID</span>
              <strong>INC-001</strong>
            </div>

            <div>
              <span>Report Date</span>
              <strong>21 December 2026</strong>
            </div>

            <div>
              <span>Priority</span>
              <strong className="report-priority">High</strong>
            </div>

            <div>
              <span>Investigation Status</span>
              <strong>Under Investigation</strong>
            </div>
          </div>

          <section className="report-section">
            <div className="report-section-heading">
              <span>01</span>
              <h3>Executive Summary</h3>
            </div>

            <p>
              This report documents a demonstration investigation
              scenario involving database connection pool saturation.
              The scenario examines possible service delays and
              infrastructure dependencies involving PostgreSQL,
              API Gateway, Order Service, and Payment Service.
            </p>

            <p>
              Sample evidence records and preliminary hypotheses
              are provided to demonstrate the reporting workflow.
              They must not be treated as verified incident findings.
            </p>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <span>02</span>
              <h3>Incident Overview</h3>
            </div>

            <div className="report-incident-box">
              <div className="report-incident-icon">
                <AlertTriangle size={22} />
              </div>

              <div>
                <strong>Database Connection Pool Saturation</strong>
                <p>
                  A sample infrastructure incident scenario in
                  which available database connections may become
                  insufficient to serve incoming application requests.
                </p>
              </div>
            </div>

            <div className="report-detail-list">
              <div>
                <span>Primary Service</span>
                <strong>PostgreSQL</strong>
              </div>

              <div>
                <span>Related Services</span>
                <strong>API Gateway, Order Service, Payment Service</strong>
              </div>

              <div>
                <span>Incident Classification</span>
                <strong>Infrastructure / Availability</strong>
              </div>

              <div>
                <span>Current Status</span>
                <strong>Under Investigation</strong>
              </div>
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <span>03</span>
              <h3>Evidence Register</h3>
            </div>

            <div className="report-evidence-table-wrapper">
              <table className="report-evidence-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Evidence File</th>
                    <th>Source</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {reportEvidence.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.id}</strong>
                      </td>
                      <td>{item.name}</td>
                      <td>{item.source}</td>
                      <td>
                        <span className="report-pending">
                          Pending
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <span>04</span>
              <h3>Preliminary Findings</h3>
            </div>

            <div className="report-finding">
              <div className="report-finding-number">01</div>
              <div>
                <strong>Possible connection pool exhaustion</strong>
                <p>
                  Examine database connection limits, active
                  connections, query duration, and connection release
                  behaviour.
                </p>
              </div>
            </div>

            <div className="report-finding">
              <div className="report-finding-number">02</div>
              <div>
                <strong>Possible application request delays</strong>
                <p>
                  Correlate application traces with service response
                  times and database activity.
                </p>
              </div>
            </div>

            <div className="report-finding">
              <div className="report-finding-number">03</div>
              <div>
                <strong>Possible cross-service dependency impact</strong>
                <p>
                  Review the relationship between database availability
                  and dependent application services.
                </p>
              </div>
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <span>05</span>
              <h3>Integrity and Verification</h3>
            </div>

            <div className="report-integrity-box">
              <ShieldCheck size={21} />
              <div>
                <strong>Verification Pending</strong>
                <p>
                  Evidence integrity has not been established.
                  Demonstration hash values are placeholders and
                  must not be treated as SHA-256 verification results.
                </p>
              </div>
            </div>
          </section>

          <section className="report-section">
            <div className="report-section-heading">
              <span>06</span>
              <h3>Conclusion and Recommendations</h3>
            </div>

            <p>
              The available demonstration information is insufficient
              to establish a definitive root cause. A final forensic
              conclusion requires original evidence, validated hashes,
              correlated system telemetry, and independent review.
            </p>

            <ul className="report-recommendations">
              <li>Collect original database and application logs.</li>
              <li>Validate evidence using SHA-256 hashing.</li>
              <li>Correlate network and application timestamps.</li>
              <li>Review database connection pool configuration.</li>
              <li>Document all findings and investigation actions.</li>
            </ul>
          </section>

          <div className="report-document-footer">
            <span>NEXUS-TRACE · Demonstration Document</span>
            <span>INC-001</span>
          </div>
        </main>

        <aside className="report-sidebar">
          <div className="report-side-card">
            <div className="report-side-heading">
              <FileText size={18} />
              <h3>Report Information</h3>
            </div>

            <div className="report-side-field">
              <span>Document Type</span>
              <strong>Forensic Investigation</strong>
            </div>

            <div className="report-side-field">
              <span>Incident Reference</span>
              <strong>INC-001</strong>
            </div>

            <div className="report-side-field">
              <span>Created Date</span>
              <strong>21 Dec 2026</strong>
            </div>

            <div className="report-side-field">
              <span>Evidence Records</span>
              <strong>6</strong>
            </div>

            <div className="report-side-field">
              <span>Verification</span>
              <strong className="report-side-pending">
                Pending
              </strong>
            </div>
          </div>

          <div className="report-side-card">
            <div className="report-side-heading">
              <CalendarDays size={18} />
              <h3>Investigation Progress</h3>
            </div>

            <div className="report-progress-item">
              <CheckCircle2 size={17} />
              <span>Incident registered</span>
            </div>

            <div className="report-progress-item">
              <CheckCircle2 size={17} />
              <span>Sample evidence listed</span>
            </div>

            <div className="report-progress-item pending">
              <Clock size={17} />
              <span>Evidence verification</span>
            </div>

            <div className="report-progress-item pending">
              <Clock size={17} />
              <span>Final forensic assessment</span>
            </div>
          </div>

          <div className="report-side-card report-help-card">
            <Network size={22} />
            <h3>Report Actions</h3>
            <p>
              Export the demonstration report as a text file or
              print the report document.
            </p>

            <button
              type="button"
              onClick={downloadReport}
            >
              <Download size={16} />
              Export Report
            </button>

            <button
              type="button"
              className="report-side-print"
              onClick={printReport}
            >
              <Printer size={16} />
              Print Report
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ForensicReport;
