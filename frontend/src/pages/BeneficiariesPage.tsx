import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_beneficiaries, create_beneficiary, update_beneficiary, delete_beneficiary } from '../api-client';
import type { BeneficiaryResponse, BeneficiaryListResponse, BeneficiaryCreateRequest, BeneficiaryUpdateRequest } from '../types';
import DataTable from '../components/DataTable';

export default function BeneficiariesPage() {
  const navigate = useNavigate();
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<BeneficiaryResponse | null>(null);
  const [form, setForm] = useState<BeneficiaryCreateRequest>({ customer_id: '', account_holder_name: '', bank_name: '', ifsc_code: '', account_number: '' });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data: BeneficiaryListResponse = await list_beneficiaries();
      setBeneficiaries(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = async () => {
    try {
      await create_beneficiary(form);
      setToast('Beneficiary created');
      setShowModal(false);
      setForm({ customer_id: '', account_holder_name: '', bank_name: '', ifsc_code: '', account_number: '' });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: BeneficiaryUpdateRequest = { ...form };
      await update_beneficiary(editing.id, updateData);
      setToast('Beneficiary updated');
      setShowModal(false);
      setEditing(null);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this beneficiary?')) return;
    try {
      await delete_beneficiary(id);
      setToast('Beneficiary deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (b: BeneficiaryResponse) => {
    setEditing(b);
    setForm({ customer_id: b.customer_id, account_holder_name: b.account_holder_name, bank_name: b.bank_name, ifsc_code: b.ifsc_code, account_number: b.account_number });
    setShowModal(true);
  };

  const columns = [
    { key: 'id' as keyof BeneficiaryResponse, header: 'ID' },
    { key: 'account_holder_name' as keyof BeneficiaryResponse, header: 'Holder Name' },
    { key: 'bank_name' as keyof BeneficiaryResponse, header: 'Bank' },
    { key: 'ifsc_code' as keyof BeneficiaryResponse, header: 'IFSC' },
    { key: 'is_verified' as keyof BeneficiaryResponse, header: 'Verified', render: (v: unknown) => v ? 'Yes' : 'No' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>Beneficiaries</h1>
        <button onClick={() => { setEditing(null); setForm({ customer_id: '', account_holder_name: '', bank_name: '', ifsc_code: '', account_number: '' }); setShowModal(true); }} className="btn btn-primary">Add Beneficiary</button>
      </div>
      {beneficiaries.length === 0 ? <p>No beneficiaries found.</p> : (
        <DataTable data={beneficiaries} columns={columns} onRowClick={(b) => navigate(`/beneficiaries/${b.id}`)} />
      )}
      <div className="actions-list">
        {beneficiaries.map(b => (
          <div key={b.id} className="action-row">
            <button onClick={() => openEdit(b)} className="btn btn-secondary btn-sm">Edit</button>
            <button onClick={() => handleDelete(b.id)} className="btn btn-danger btn-sm">Delete</button>
          </div>
        ))}
      </div>
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>{editing ? 'Edit Beneficiary' : 'Create Beneficiary'}</h2>
            <label>Customer ID<input value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })} /></label>
            <label>Holder Name<input value={form.account_holder_name} onChange={e => setForm({ ...form, account_holder_name: e.target.value })} /></label>
            <label>Bank Name<input value={form.bank_name} onChange={e => setForm({ ...form, bank_name: e.target.value })} /></label>
            <label>IFSC Code<input value={form.ifsc_code} onChange={e => setForm({ ...form, ifsc_code: e.target.value })} /></label>
            <label>Account Number<input value={form.account_number} onChange={e => setForm({ ...form, account_number: e.target.value })} /></label>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={editing ? handleUpdate : handleCreate} className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}