import { useState, useEffect } from 'react';
import { list_api_contracts, list_services, create_api_contract, update_api_contract, delete_api_contract, verify_api_contract } from '../api-client';
import type { ApiContractResponse, ApiContractCreate, ApiContractUpdate, ApiContractListParams, ServiceResponse, ParityStatus, HttpMethod } from '../types';
import { PARITY_STATUS_OPTIONS, HTTP_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApiContractsPage() {
  const [contracts, setContracts] = useState<ApiContractResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApiContractListParams>({});
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editItem, setEditItem] = useState<ApiContractResponse | null>(null);
  const [selectedContract, setSelectedContract] = useState<ApiContractResponse | null>(null);
  const [form, setForm] = useState<ApiContractCreate>({ service_id: '', endpoint_path: '', http_method: 'GET' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const loadServices = async () => { try { const res = await list_services({ page_size: 100 }); setServices(res.items); } catch {} };
    loadServices();
  }, []);
  const loadData = async (params: ApiContractListParams) => {
    setLoading(true);
    try {
      const res = await list_api_contracts(params);
      setContracts(res.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ service_id: services[0]?.id || '', endpoint_path: '', http_method: 'GET' });
    setShowModal(true);
  };
  const openEdit = (item: ApiContractResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ service_id: item.service_id, endpoint_path: item.endpoint_path, http_method: item.http_method, java_request_schema: item.java_request_schema, java_response_schema: item.java_response_schema, django_request_schema: item.django_request_schema, django_response_schema: item.django_response_schema });
    setShowModal(true);
  };
  const openDetail = (item: ApiContractResponse) => {
    setSelectedContract(item);
    setShowDetailModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: ApiContractUpdate = { endpoint_path: form.endpoint_path, http_method: form.http_method, java_request_schema: form.java_request_schema, java_response_schema: form.java_response_schema, django_request_schema: form.django_request_schema, django_response_schema: form.django_response_schema };
        const updated = await update_api_contract(editItem.id, upd);
        setContracts(c => c.map(x => x.id === updated.id ? updated : x));
        showToast('Contract updated');
      } else {
        const created = await create_api_contract(form);
        setContracts(c => [...c, created]);
        showToast('Contract created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (item: ApiContractResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete contract "${item.endpoint_path}"?`)) return;
    try {
      await delete_api_contract(item.id);
      setContracts(c => c.filter(x => x.id !== item.id));
      showToast('Contract deleted');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleVerify = async (item: ApiContractResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setVerifying(item.id);
    try {
      const updated = await verify_api_contract(item.id);
      setContracts(c => c.map(x => x.id === updated.id ? updated : x));
      showToast('Verification complete');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setVerifying(null); }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '-';
  const columns: Column<ApiContractResponse>[] = [
    { key: 'endpoint_path', header: 'Endpoint', render: v => <code>{String(v)}</code> },
    { key: 'http_method', header: 'Method', render: v => <span className={`method-badge method-${v}`}>{String(v)}</span> },
    { key: 'service_name', header: 'Service' },
    { key: 'parity_status', header: 'Parity', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'last_verified_at', header: 'Verified', render: v => formatDate(v as string | null) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-primary btn-sm" onClick={e => handleVerify(row, e)} disabled={verifying === row.id}>{verifying === row.id ? '...' : 'Verify'}</button>
        <button className="icon-btn" onClick={e => openEdit(row, e)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => handleDelete(row, e)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">API Contracts</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Contract</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search endpoints..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.service_id || ''} onChange={e => setFilters(f => ({ ...f, service_id: e.target.value || undefined }))}>
          <option value="">All Services</option>
          {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={filters.parity_status || ''} onChange={e => setFilters(f => ({ ...f, parity_status: e.target.value as ParityStatus || undefined }))}>
          <option value="">All Parity Statuses</option>
          {PARITY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="refresh-btn" onClick={() => loadData(filters)} title="Refresh">🔄</button>
      </div>
      <div className="card">
        <DataTable data={contracts} columns={columns} loading={loading} onRowClick={openDetail} emptyMessage="No contracts found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Contract' : 'Add Contract'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Service</label><select className="form-select" value={form.service_id} onChange={e => setForm(f => ({ ...f, service_id: e.target.value }))} disabled={!!editItem}>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Endpoint Path</label><input className="form-input" value={form.endpoint_path} onChange={e => setForm(f => ({ ...f, endpoint_path: e.target.value }))} placeholder="/api/v1/example" /></div>
              <div className="form-group"><label className="form-label required">HTTP Method</label><select className="form-select" value={form.http_method} onChange={e => setForm(f => ({ ...f, http_method: e.target.value as HttpMethod }))}>{HTTP_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Java Request Schema (JSON)</label><textarea className="form-textarea" value={JSON.stringify(form.java_request_schema || {}, null, 2)} onChange={e => { try { setForm(f => ({ ...f, java_request_schema: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Java Response Schema (JSON)</label><textarea className="form-textarea" value={JSON.stringify(form.java_response_schema || {}, null, 2)} onChange={e => { try { setForm(f => ({ ...f, java_response_schema: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Django Request Schema (JSON)</label><textarea className="form-textarea" value={JSON.stringify(form.django_request_schema || {}, null, 2)} onChange={e => { try { setForm(f => ({ ...f, django_request_schema: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Django Response Schema (JSON)</label><textarea className="form-textarea" value={JSON.stringify(form.django_response_schema || {}, null, 2)} onChange={e => { try { setForm(f => ({ ...f, django_response_schema: JSON.parse(e.target.value) })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.endpoint_path || !form.service_id}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showDetailModal && selectedContract && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header"><h3 className="modal-title">{selectedContract.endpoint_path}</h3><button className="modal-close" onClick={() => setShowDetailModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Method</div><div className="detail-value"><span className={`method-badge method-${selectedContract.http_method}`}>{selectedContract.http_method}</span></div></div>
                <div className="detail-item"><div className="detail-label">Service</div><div className="detail-value">{selectedContract.service_name}</div></div>
                <div className="detail-item"><div className="detail-label">Parity Status</div><div className="detail-value"><span className={`pill pill-${selectedContract.parity_status}`}>{selectedContract.parity_status}</span></div></div>
                <div className="detail-item"><div className="detail-label">Last Verified</div><div className="detail-value">{formatDate(selectedContract.last_verified_at)}</div></div>
              </div>
              {selectedContract.verification_notes && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Verification Notes</div><div className="detail-value">{selectedContract.verification_notes}</div></div>}
              <div style={{ marginTop: '1rem' }}><div className="detail-label">Java Request Schema</div><div className="code-block">{JSON.stringify(selectedContract.java_request_schema, null, 2)}</div></div>
              <div style={{ marginTop: '1rem' }}><div className="detail-label">Java Response Schema</div><div className="code-block">{JSON.stringify(selectedContract.java_response_schema, null, 2)}</div></div>
              <div style={{ marginTop: '1rem' }}><div className="detail-label">Django Request Schema</div><div className="code-block">{JSON.stringify(selectedContract.django_request_schema, null, 2)}</div></div>
              <div style={{ marginTop: '1rem' }}><div className="detail-label">Django Response Schema</div><div className="code-block">{JSON.stringify(selectedContract.django_response_schema, null, 2)}</div></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}