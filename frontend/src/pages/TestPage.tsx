import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_partner, get_customer, update_partner, update_customer, delete_customer } from '../api-client';
import type { PartnerResponse, CustomerResponse, PartnerUpdate, CustomerUpdate, Address } from '../types';
import { PARTNER_STATUS_OPTIONS, WELCOME_CHANNEL_OPTIONS } from '../types';
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: string) {
  const cls = status === 'active' ? 'pill-green' : status === 'suspended' ? 'pill-red' : status === 'fully_verified' ? 'pill-green' : status === 'email_only' ? 'pill-blue' : status === 'phone_only' ? 'pill-yellow' : status === 'unverified' ? 'pill-red' : 'pill-gray';
  return <span className={`pill ${cls}`}>{status.replace('_', ' ')}</span>;
}
interface TestPageProps { entity: 'partner' | 'customer'; }
export default function TestPage({ entity }: TestPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PartnerResponse | CustomerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PartnerUpdate | CustomerUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      if (entity === 'partner') {
        const res = await get_partner(id);
        setData(res);
        setForm({ name: res.name, contact_email: res.contact_email, contact_phone: res.contact_phone, welcome_message_channel: res.welcome_message_channel, status: res.status, rate_limit_per_minute: res.rate_limit_per_minute });
      } else {
        const res = await get_customer(id);
        setData(res);
        setForm({ first_name: res.first_name, middle_name: res.middle_name, last_name: res.last_name, suffix: res.suffix, email: res.email, phone: res.phone, email_verified: res.email_verified, phone_verified: res.phone_verified, address: res.address, preferred_language: res.preferred_language, marketing_opt_in: res.marketing_opt_in });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id, entity]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      if (entity === 'partner') {
        await update_partner(id, form as PartnerUpdate);
      } else {
        await update_customer(id, form as CustomerUpdate);
      }
      setToast('Updated successfully');
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || entity !== 'customer') return;
    if (!window.confirm('Delete this customer? This action cannot be undone (GDPR erasure).')) return;
    try {
      await delete_customer(id);
      setToast('Customer deleted');
      navigate('/customers');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!data) return null;
  const isPartner = entity === 'partner';
  const partner = isPartner ? (data as PartnerResponse) : null;
  const customer = !isPartner ? (data as CustomerResponse) : null;
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{isPartner ? partner?.name : `${customer?.first_name} ${customer?.last_name}`}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Edit</button>
          {!isPartner && <button className="btn btn-danger" onClick={handleDelete}>Delete</button>}
        </div>
      </div>
      <div className="detail-grid">
        {isPartner && partner && (
          <>
            <div className="detail-section">
              <h3>Partner Information</h3>
              <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value monospace">{partner.id}</span></div>
              <div className="detail-row"><span className="detail-label">Code</span><span className="detail-value monospace">{partner.partner_code}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(partner.status)}</span></div>
              <div className="detail-row"><span className="detail-label">Customer Count</span><span className="detail-value">{partner.customer_count}</span></div>
            </div>
            <div className="detail-section">
              <h3>Contact</h3>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{partner.contact_email}</span></div>
              <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{partner.contact_phone || '-'}</span></div>
            </div>
            <div className="detail-section">
              <h3>Settings</h3>
              <div className="detail-row"><span className="detail-label">Welcome Channel</span><span className="detail-value">{partner.welcome_message_channel}</span></div>
              <div className="detail-row"><span className="detail-label">Rate Limit</span><span className="detail-value">{partner.rate_limit_per_minute}/min</span></div>
            </div>
            <div className="detail-section">
              <h3>Timestamps</h3>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(partner.created_at)}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{formatDate(partner.updated_at)}</span></div>
            </div>
          </>
        )}
        {!isPartner && customer && (
          <>
            <div className="detail-section">
              <h3>Customer Information</h3>
              <div className="detail-row"><span className="detail-label">Master ID</span><span className="detail-value monospace">{customer.master_customer_id}</span></div>
              <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value monospace">{customer.id}</span></div>
              <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{customer.first_name} {customer.middle_name || ''} {customer.last_name} {customer.suffix || ''}</span></div>
              <div className="detail-row"><span className="detail-label">DOB</span><span className="detail-value">{customer.date_of_birth}</span></div>
              <div className="detail-row"><span className="detail-label">Verification</span><span className="detail-value">{getStatusPill(customer.verification_status)}</span></div>
            </div>
            <div className="detail-section">
              <h3>Contact</h3>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{customer.email || '-'} {customer.email_verified && '✓'}</span></div>
              <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{customer.phone || '-'} {customer.phone_verified && '✓'}</span></div>
              <div className="detail-row"><span className="detail-label">Language</span><span className="detail-value">{customer.preferred_language}</span></div>
              <div className="detail-row"><span className="detail-label">Marketing</span><span className="detail-value">{customer.marketing_opt_in ? 'Yes' : 'No'}</span></div>
            </div>
            <div className="detail-section">
              <h3>Address</h3>
              <div className="detail-row"><span className="detail-label">Street</span><span className="detail-value">{customer.address.street}</span></div>
              <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{customer.address.city}</span></div>
              <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{customer.address.state}</span></div>
              <div className="detail-row"><span className="detail-label">Postal</span><span className="detail-value">{customer.address.postal_code}</span></div>
              <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{customer.address.country}</span></div>
            </div>
            <div className="detail-section">
              <h3>Partner</h3>
              <div className="detail-row"><span className="detail-label">Partner</span><span className="detail-value">{customer.partner_name}</span></div>
              <div className="detail-row"><span className="detail-label">Partner ID</span><span className="detail-value monospace">{customer.partner_id}</span></div>
              <div className="detail-row"><span className="detail-label">Partner Customer ID</span><span className="detail-value">{customer.partner_customer_id || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(customer.created_at)}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{formatDate(customer.updated_at)}</span></div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit {isPartner ? 'Partner' : 'Customer'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {isPartner && (
                <>
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input className="form-input" value={(form as PartnerUpdate).name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={(form as PartnerUpdate).contact_email || ''} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={(form as PartnerUpdate).contact_phone || ''} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Welcome Channel</label>
                      <select className="form-select" value={(form as PartnerUpdate).welcome_message_channel || ''} onChange={e => setForm({ ...form, welcome_message_channel: e.target.value as PartnerUpdate['welcome_message_channel'] })}>
                        {WELCOME_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={(form as PartnerUpdate).status || ''} onChange={e => setForm({ ...form, status: e.target.value as PartnerUpdate['status'] })}>
                        {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rate Limit</label>
                    <input className="form-input" type="number" value={(form as PartnerUpdate).rate_limit_per_minute || 100} onChange={e => setForm({ ...form, rate_limit_per_minute: Number(e.target.value) })} />
                  </div>
                </>
              )}
              {!isPartner && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input className="form-input" value={(form as CustomerUpdate).first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input className="form-input" value={(form as CustomerUpdate).last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Middle Name</label>
                      <input className="form-input" value={(form as CustomerUpdate).middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Suffix</label>
                      <input className="form-input" value={(form as CustomerUpdate).suffix || ''} onChange={e => setForm({ ...form, suffix: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={(form as CustomerUpdate).email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={(form as CustomerUpdate).phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="checkbox-group">
                      <input type="checkbox" checked={(form as CustomerUpdate).email_verified || false} onChange={e => setForm({ ...form, email_verified: e.target.checked })} />
                      <label>Email Verified</label>
                    </div>
                    <div className="checkbox-group">
                      <input type="checkbox" checked={(form as CustomerUpdate).phone_verified || false} onChange={e => setForm({ ...form, phone_verified: e.target.checked })} />
                      <label>Phone Verified</label>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Street</label>
                    <input className="form-input" value={(form as CustomerUpdate).address?.street || ''} onChange={e => setForm({ ...form, address: { ...((form as CustomerUpdate).address || {} as Address), street: e.target.value } })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-input" value={(form as CustomerUpdate).address?.city || ''} onChange={e => setForm({ ...form, address: { ...((form as CustomerUpdate).address || {} as Address), city: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State</label>
                      <input className="form-input" value={(form as CustomerUpdate).address?.state || ''} onChange={e => setForm({ ...form, address: { ...((form as CustomerUpdate).address || {} as Address), state: e.target.value } })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Postal Code</label>
                      <input className="form-input" value={(form as CustomerUpdate).address?.postal_code || ''} onChange={e => setForm({ ...form, address: { ...((form as CustomerUpdate).address || {} as Address), postal_code: e.target.value } })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Country</label>
                      <input className="form-input" value={(form as CustomerUpdate).address?.country || ''} onChange={e => setForm({ ...form, address: { ...((form as CustomerUpdate).address || {} as Address), country: e.target.value.toUpperCase() } })} maxLength={2} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Language</label>
                      <input className="form-input" value={(form as CustomerUpdate).preferred_language || ''} onChange={e => setForm({ ...form, preferred_language: e.target.value })} maxLength={10} />
                    </div>
                    <div className="checkbox-group">
                      <input type="checkbox" checked={(form as CustomerUpdate).marketing_opt_in || false} onChange={e => setForm({ ...form, marketing_opt_in: e.target.checked })} />
                      <label>Marketing Opt-in</label>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>
                {submitting ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}