import { useState } from 'react';
import { export_patients, export_audit_logs } from '../api-client';
import { STATUS_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
export default function ExportPage() {
  const [patientStatus, setPatientStatus] = useState('');
  const [auditEntityType, setAuditEntityType] = useState('');
  const [auditFromDate, setAuditFromDate] = useState('');
  const [auditToDate, setAuditToDate] = useState('');
  const [exporting, setExporting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const handleExportPatients = async () => {
    setExporting('patients');
    try {
      const blob = await export_patients(patientStatus || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'patients.csv';
      a.click();
      setToast('Patients exported successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setExporting(null); }
  };
  const handleExportAudit = async () => {
    setExporting('audit');
    try {
      const blob = await export_audit_logs({ entity_type: auditEntityType || undefined, from_date: auditFromDate || undefined, to_date: auditToDate || undefined });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audit-logs.csv';
      a.click();
      setToast('Audit logs exported successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setExporting(null); }
  };
  return (
    <div>
      <h2 className="page-title" style={{ marginBottom: 24 }}>Export Data</h2>
      <div style={{ display: 'grid', gap: 24, maxWidth: 600 }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ marginBottom: 16 }}>Export Patients</h3>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Filter by Status</label>
            <select className="form-select" value={patientStatus} onChange={e => setPatientStatus(e.target.value)}>
              <option value="">All</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" onClick={handleExportPatients} disabled={exporting === 'patients'}>
            {exporting === 'patients' ? 'Exporting...' : '📥 Export Patients CSV'}
          </button>
        </div>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ marginBottom: 16 }}>Export Audit Logs</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Entity Type</label>
              <select className="form-select" value={auditEntityType} onChange={e => setAuditEntityType(e.target.value)}>
                <option value="">All</option>
                {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input type="date" className="form-input" value={auditFromDate} onChange={e => setAuditFromDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input type="date" className="form-input" value={auditToDate} onChange={e => setAuditToDate(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleExportAudit} disabled={exporting === 'audit'} style={{ marginTop: 16 }}>
            {exporting === 'audit' ? 'Exporting...' : '📥 Export Audit Logs CSV'}
          </button>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}