import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_disbursements, create_disbursement } from '../api-client';
import type { DisbursementResponse, DisbursementCreateRequest, DisbursementListParams } from '../types';
import DataTable from '../components/DataTable';

export default function DisbursementsPage() {
  const navigate = useNavigate();
  const [disbursements, setDisbursements] = useState<DisbursementResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DisbursementListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DisbursementCreateRequest>({ loan_id: '', amount: 0, disbursement_method: 'BANK_TRANSFER', beneficiary_id: '' });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_disbursements(filters);
      setDisbursements(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters]);

  const handleCreate = async () => {
    try {
      await create_disbursement(form);
      setToast('Disbursement created');
      setShowModal(false);
      setForm({ loan_id: '', amount: 0, disbursement_method: 'BANK_TRANSFER', beneficiary_id: '' });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns = [
    { key: 'id' as keyof DisbursementResponse, header: 'ID' },
    { key: 'loan_id' as keyof DisbursementResponse, header: 'Loan ID' },
    { key: 'amount' as keyof DisbursementResponse, header: 'Amount' },
    { key: 'status' as keyof DisbursementResponse, header: 'Status' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>Disbursements</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">Add Disbursement</button>
      </div>
      <div className="filters">
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DisbursementListParams['status'] || undefined })}>
          <option value="">All Status</option>
          <option value="PENDING">PENDING</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="FAILED">FAILED</option>
          <option value="PROCESSING">PROCESSING</option>
          <option value="REVERSED">REVERSED</option>
        </select>
      </div>
      {disbursements.length === 0 ? <p>No disbursements found.</p> : (
        <DataTable data={disbursements} columns={columns} onRowClick={(d) => navigate(`/disbursements/${d.id}`)} />
      )}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Create Disbursement</h2>
            <label>Loan ID<input value={form.loan_id} onChange={e => setForm({ ...form, loan_id: e.target.value })} /></label>
            <label>Amount<input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} /></label>
            <label>Beneficiary ID<input value={form.beneficiary_id} onChange={e => setForm({ ...form, beneficiary_id: e.target.value })} /></label>
            <label>Method
              <select value={form.disbursement_method} onChange={e => setForm({ ...form, disbursement_method: e.target.value as DisbursementCreateRequest['disbursement_method'] })}>
                <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                <option value="CHEQUE">CHEQUE</option>
                <option value="CASH">CASH</option>
                <option value="UPI">UPI</option>
              </select>
            </label>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleCreate} className="btn btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}