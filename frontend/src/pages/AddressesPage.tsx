import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_customer_addresses, create_customer_address, get_customer } from '../api-client';
import type { CustomerAddressResponse, CustomerAddressCreateRequest, CustomerResponse } from '../types';
import { ADDRESS_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AddressesPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CustomerAddressCreateRequest>({ address_type: 'CURRENT', address_line1: '', city: '', state: '', pincode: '', is_primary: false });
  const load = async () => {
    if (!customerId) return;
    setLoading(true);
    try {
      const [c, a] = await Promise.all([get_customer(customerId), list_customer_addresses(customerId)]);
      setCustomer(c);
      setAddresses(a);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [customerId]);
  const handleCreate = async () => {
    if (!customerId) return;
    try {
      await create_customer_address(customerId, form);
      setShowModal(false);
      setForm({ address_type: 'CURRENT', address_line1: '', city: '', state: '', pincode: '', is_primary: false });
      setToast('Address added');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<CustomerAddressResponse>[] = [
    { key: 'address_type', header: 'Type', render: v => <span className="badge badge-info">{String(v)}</span> },
    { key: 'address_line1', header: 'Address' },
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State' },
    { key: 'pincode', header: 'Pincode' },
    { key: 'is_primary', header: 'Primary', render: v => v ? <span className="badge badge-success">Yes</span> : <span className="badge badge-default">No</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h1 className="page-title">Customer Addresses</h1>
          <p className="page-subtitle">{customer?.full_name || 'Loading...'}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Address</button>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : <DataTable data={addresses} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Address</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={form.address_type} onChange={e => setForm({ ...form, address_type: e.target.value as CustomerAddressCreateRequest['address_type'] })}>{ADDRESS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Address Line 1</label><input className="form-input" value={form.address_line1} onChange={e => setForm({ ...form, address_line1: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Address Line 2</label><input className="form-input" value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">City</label><input className="form-input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">State</label><input className="form-input" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Pincode</label><input className="form-input" value={form.pincode} onChange={e => setForm({ ...form, pincode: e.target.value })} maxLength={6} /></div>
                <div className="form-group"><label className="form-label">Primary</label><select className="form-select" value={form.is_primary ? 'true' : 'false'} onChange={e => setForm({ ...form, is_primary: e.target.value === 'true' })}><option value="false">No</option><option value="true">Yes</option></select></div>
              </div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Add</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}