import React from 'react';
import { Server, Database, Globe, CreditCard, Package } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

function getServiceIcon(name) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('postgres') || lower.includes('database')) return Database;
  if (lower.includes('gateway')) return Globe;
  if (lower.includes('payment')) return CreditCard;
  if (lower.includes('inventory')) return Package;
  return Server;
}

export default function ServiceTable({ services = [] }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Infrastructure Services</h2>
          <p className="card-subtitle">Response times marked DEMO when simulated</p>
        </div>
        <StatusBadge status="DEMO" label="DEMO DATA" />
      </div>
      <div className="card-body">
        {services.map((svc) => {
          const Icon = getServiceIcon(svc.service_name);
          return (
            <div className="service-row" key={svc.service_name}>
              <div className="service-info">
                <span className="service-icon-box">
                  <Icon size={16} />
                </span>
                <div>
                  <div className="service-name">{svc.service_name}</div>
                  <div className="service-type">{svc.service_type}</div>
                </div>
              </div>
              <div className="service-meta">
                <div className="response-time">
                  {svc.response_time != null ? (
                    <>
                      <strong style={{ color: 'var(--text-primary)' }}>{svc.response_time} ms</strong>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {svc.is_demo ? 'demo avg' : 'measured'}
                      </div>
                    </>
                  ) : (
                    <span>N/A</span>
                  )}
                </div>
                <StatusBadge status={svc.current_status} dot />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
