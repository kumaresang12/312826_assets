import { useState } from 'react';
import { upload_proof_of_delivery } from '../api-client';
export default function ProofOfDeliveryPage() {
  const [tripId, setTripId] = useState('');
  const [form, setForm] = useState({ signature_url: '', photo_url: '', recipient_name: '', notes: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const handleSubmit = async () => {
    if (!tripId || !form.signature_url) return;
    setLoading(true);
    try {
      await upload_proof_of_delivery(tripId, form);
      setToast('Proof uploaded successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) { setToast((e as Error).message); setTimeout(() => setToast(null), 3000); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upload Proof of Delivery</h1>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label required">Trip ID</label>
          <input className="form-input" value={tripId} onChange={e => setTripId(e.target.value)} placeholder="Trip UUID" />
        </div>
        <div className="form-group">
          <label className="form-label required">Signature URL</label>
          <input className="form-input" value={form.signature_url} onChange={e => setForm({ ...form, signature_url: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Photo URL</label>
          <input className="form-input" value={form.photo_url} onChange={e => setForm({ ...form, photo_url: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Recipient Name</label>
          <input className="form-input" value={form.recipient_name} onChange={e => setForm({ ...form, recipient_name: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea className="form-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
        </div>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !tripId || !form.signature_url}>{loading ? 'Uploading...' : 'Upload Proof'}</button>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}