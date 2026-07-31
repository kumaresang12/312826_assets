import { useState, useEffect, useRef } from 'react';
import { list_pack_verifications, create_pack_verification } from '../api-client';
import type { PackVerification, PackVerificationListParams, PackVerificationCreate } from '../types';
import { PACK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PackVerificationsPage() {
  const [items, setItems] = useState<PackVerification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PackVerificationListParams>({});
  const [form, setForm] = useState<PackVerificationCreate>({ serial_number: '', container_barcode: '', operator_id: '' });
  const [scanResult, setScanResult] = useState<{ status: 'verified' | 'rejected'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const serialRef = useRef<HTMLInputElement>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try { const res = await list_pack_verifications(filters); setItems(res.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  useEffect(() => { serialRef.current?.focus(); }, []);
  const statusPill = (s: string) => {
    const cls = s === 'verified' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const columns: Column<PackVerification>[] = [
    { key: 'serial_number', header: 'Serial Number' },
    { key: 'container_barcode', header: 'Container' },
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'operator_id', header: 'Operator' },
    { key: 'verified_at', header: 'Verified At', render: (v) => new Date(String(v)).toLocaleString() },
  ];
  const handleScan = async () => {
    if (!form.serial_number || !form.container_barcode || !form.operator_id) {
      setToast('Fill all fields');
      return;
    }
    setSubmitting(true);
    setScanResult(null);
    try {
      const result = await create_pack_verification(form);
      setScanResult({ status: result.status, message: result.status === 'verified' ? 'Pack verified successfully!' : `Rejected: ${result.rejection_reason || 'Unknown reason'}` });
      setForm({ ...form, serial_number: '' });
      loadData();
      serialRef.current?.focus();
    } catch (e) {
      setScanResult({ status: 'rejected', message: (e as Error).message });
    }
    finally { setSubmitting(false); }
  };
  const handleSerialKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); handleScan(); }
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Pack Station</h1><p className="page-subtitle">Verify serials for packing</p></div>
      <div className="card">
        <div className="card-title mb-1">Scan to Verify</div>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Operator ID</label>
            <input className="form-input" value={form.operator_id} onChange={(e) => setForm({ ...form, operator_id: e.target.value })} placeholder="Enter operator ID" />
          </div>
          <div className="filter-group">
            <label className="filter-label">Container Barcode</label>
            <input className="form-input" value={form.container_barcode} onChange={(e) => setForm({ ...form, container_barcode: e.target.value })} placeholder="Scan container" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Serial Number</label>
          <input ref={serialRef} className="form-input scan-input" value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} onKeyDown={handleSerialKeyDown} placeholder="Scan serial number" />
        </div>
        <button className="btn btn-primary" disabled={submitting} onClick={handleScan}>{submitting ? 'Verifying...' : 'Verify'}</button>
        {scanResult && (
          <div className={`scan-result ${scanResult.status}`}>
            <div style={{ fontSize: '3rem' }}>{scanResult.status === 'verified' ? '✓' : '✗'}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{scanResult.message}</div>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Verification History</span>
          <div className="filter-group">
            <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
              <option value="">All Status</option>
              {PACK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {error && <div style={{ color: 'var(--danger)' }}>{error}</div>}
        {loading ? <div className="loading">Loading...</div> : <DataTable<PackVerification> data={items} columns={columns} keyField="id" />}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}