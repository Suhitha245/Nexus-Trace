# Approval Packages — NEXUS-TRACE

## Purpose of Approval Packages
In enterprise digital forensics and hackathon evaluations, an **Approval Package** bundles the technical investigation output (incident metadata, evidence manifest, SHA-256 verification summary, timeline, competing hypotheses, Challenger critique, verdict, and Trust Passport reference) into a single reviewable JSON/PDF artifact for human sign-off.

NEXUS-TRACE generates structured approval packages directly from stored investigation records via:
- `GET /api/reports/{report_id}/approval-package` (JSON package)
- `GET /api/reports/{report_id}/download` (15-section PDF report)

---

## Included Genuine Demo Output
- [sample_INC-001_approval_package.json](sample_INC-001_approval_package.json) — Genuine JSON approval package exported from `DEMO ENVIRONMENT` incident `INC-001` (`Database Connection Pool Saturation`).

---

## Hackathon Documentation Checklists

### 1. Hackathon-Required Approval Documents
- [ ] Institution / Faculty Mentor Approval Form *(add signed PDF if required by IIT Madras Hackathon)*
- [ ] Team Declaration & Originality Form *(add signed PDF if required)*
- [ ] Problem Statement Track Registration Confirmation

### 2. Project Approval Documentation Checklist
- [x] Read-only forensic posture documented ([security-design.md](../docs/security-design.md))
- [x] Sample technical approval package exported from `INC-001`
- [ ] Institutional sign-off / mentor signature *(placeholder — not fabricated)*

### 3. Team Declaration Checklist (If Required)
- [ ] Team Member Names & Roll Numbers / IDs *(add before submission if required)*
- [ ] Contribution Breakdown
- [ ] Signed Plagiarism & Code-of-Conduct Declaration

### 4. Supporting Document Checklist
- [x] [Design Document](../docs/DESIGN_DOCUMENT.md)
- [x] [AI Usage Declaration](../usage-declaration/AI_USAGE_DECLARATION.md)
- [x] [Reasoning Traces](../reasoning-traces/README.md)

---

## How to Add Genuine Signed or Approved Documents
1. Place official signed PDFs (e.g., `team_declaration_signed.pdf`, `mentor_approval.pdf`) inside `approval-packages/`.
2. Never commit sensitive personal IDs, private keys, or credentials.
3. Update the checklists above once the genuine signed documents are added.
