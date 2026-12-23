import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Eye, ShieldCheck, Info } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import EvidenceDrawer from '../components/evidence/EvidenceDrawer';
import { fetchEvidenceList } from '../services/evidenceService';
import { PREVIEW_EVIDENCE } from '../data/demoPreviewData';
import { useApp } from '../context/AppContext';

export default function EvidenceExplorer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { backendConnected, refreshSystemStatus } = useApp();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingPreview, setUsingPreview] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [incidentFilter, setIncidentFilter] = useState('ALL');
  const [integrityFilter, setIntegrityFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selected, setSelected] = useState(null);

  const loadEvidence = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchEvidenceList({ page: 1, page_size: 100 });
      const list = Array.isArray(data) ? data : data.items || [];
      setItems(list);
      setUsingPreview(false);
    } catch {
      setItems(PREVIEW_EVIDENCE);
      setUsingPreview(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvidence();
  }, [loadEvidence, backendConnected]);

  useEffect(() => {
    const selectedId = searchParams.get('selected');
    if (selectedId && items.length) {
      const match = items.find((i) => i.evidence_id === selectedId);
      if (match) setSelected(match);
    }
  }, [searchParams, items]);

  const filterOptions = useMemo(() => {
    const types = [...new Set(items.map((i) => i.evidence_type).filter(Boolean))];
    const sources = [...new Set(items.map((i) => i.source).filter(Boolean))];
    const incidents = [...new Set(items.map((i) => i.incident_id).filter(Boolean))];
    return { types, sources, incidents };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.evidence_type !== typeFilter) return false;
      if (serviceFilter !== 'ALL' && item.source !== serviceFilter) return false;
      if (incidentFilter !== 'ALL' && item.incident_id !== incidentFilter) return false;
      if (integrityFilter !== 'ALL' && item.integrity_status !== integrityFilter) return false;
      if (!q) return true;
      return (
        item.evidence_id?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.source?.toLowerCase().includes(q) ||
        item.evidence_type?.toLowerCase().includes(q) ||
        item.incident_id?.toLowerCase().includes(q)
      );
    });
  }, [items, search, typeFilter, serviceFilter, incidentFilter, integrityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleCloseDrawer = () => {
    setSelected(null);
    if (searchParams.get('selected')) {
      searchParams.delete('selected');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleVerified = (evidenceId, res) => {
    setItems((prev) =>
      prev.map((item) =>
        item.evidence_id === evidenceId
          ? { ...item, integrity_status: res.result, sha256_hash: res.expected_hash || item.sha256_hash }
          : item
      )
    );
    refreshSystemStatus();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Evidence Explorer</h2>
          <p className="page-description">
            Explore, search and validate forensic evidence collected across infrastructure services.
          </p>
        </div>
        <div className="header-actions">
          <StatusBadge status={usingPreview ? 'DEMO' : 'INFO'} label={usingPreview ? 'DEMO PREVIEW' : `${items.length} RECORDS`} />
        </div>
      </div>

      {usingPreview && (
        <div className="notice-banner warning">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Backend offline — displaying six simulated demo evidence metadata entries with status <strong>PENDING</strong>. No SHA-256 hashes are fabricated client-side.
          </span>
        </div>
      )}

      <div className="filter-bar">
        <div className="input-wrap">
          <Search size={15} className="input-icon" />
          <input
            className="input with-icon"
            placeholder="Search by evidence ID, title, source, or incident..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="select"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by evidence type"
        >
          <option value="ALL">All Types</option>
          {filterOptions.types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="select"
          value={serviceFilter}
          onChange={(e) => {
            setServiceFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by service"
        >
          <option value="ALL">All Services</option>
          {filterOptions.sources.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="select"
          value={incidentFilter}
          onChange={(e) => {
            setIncidentFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by incident"
        >
          <option value="ALL">All Incidents</option>
          {filterOptions.incidents.map((inc) => (
            <option key={inc} value={inc}>{inc}</option>
          ))}
        </select>
        <select
          className="select"
          value={integrityFilter}
          onChange={(e) => {
            setIntegrityFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by integrity status"
        >
          <option value="ALL">All Integrity</option>
          <option value="VERIFIED">VERIFIED</option>
          <option value="PENDING">PENDING</option>
          <option value="MISMATCH">MISMATCH</option>
          <option value="ERROR">ERROR</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <LoadingState rows={6} label="Loading forensic evidence inventory..." />
        ) : paged.length === 0 ? (
          <EmptyState
            title="No matching evidence records"
            description="Try adjusting your search query or clearing filters."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Evidence ID</th>
                    <th>Source</th>
                    <th>Evidence Type</th>
                    <th>Timestamp (UTC)</th>
                    <th>Incident</th>
                    <th>Integrity Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((item) => (
                    <tr key={item.evidence_id} className="clickable" onClick={() => setSelected(item)}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {item.evidence_id}
                          </span>
                          {item.is_demo && <StatusBadge status="DEMO" />}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.title}</div>
                      </td>
                      <td>{item.source}</td>
                      <td>
                        <span className="badge badge-neutral">{item.evidence_type}</span>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {item.event_timestamp ? new Date(item.event_timestamp).toISOString().replace('T', ' ').slice(0, 19) : 'Missing'}
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>{item.incident_id}</td>
                      <td>
                        <StatusBadge status={item.integrity_status} dot />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(item);
                            }}
                          >
                            <Eye size={13} /> Inspect
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Open verification controls"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(item);
                            }}
                          >
                            <ShieldCheck size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length} records
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <EvidenceDrawer
        evidence={selected}
        onClose={handleCloseDrawer}
        onVerified={handleVerified}
      />
    </div>
  );
}
