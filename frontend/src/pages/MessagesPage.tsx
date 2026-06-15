import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_messages, send_message } from '../api-client';
import type { MessageResponse, MessageCreate, MessageListParams } from '../types';
import { MESSAGE_TYPE_OPTIONS, MESSAGE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MessagesPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MessageListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MessageCreate>({ sender_id: '', recipient_id: '', message_type: 'task_assignment', payload: {} });
  const [toast, setToast] = useState<string | null>(null);
  const loadMessages = async (params: MessageListParams) => {
    setLoading(true);
    try {
      const res = await list_messages(params);
      setMessages(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadMessages(filters); }, [filters]);
  const handleSend = async () => {
    try {
      await send_message(form);
      setToast('Message sent');
      setModalOpen(false);
      setForm({ sender_id: '', recipient_id: '', message_type: 'task_assignment', payload: {} });
      loadMessages(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<MessageResponse>[] = [
    { key: 'message_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'sender_id', header: 'From', render: v => String(v).slice(0, 8) },
    { key: 'recipient_id', header: 'To', render: v => String(v).slice(0, 8) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Sent', render: v => new Date(String(v)).toLocaleString() }
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Messages</h1><p className="page-subtitle">Inter-agent communication</p></div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Send Message
        </button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Type</label><select className="filter-input" value={filters.message_type || ''} onChange={e => setFilters(f => ({ ...f, message_type: e.target.value as MessageListParams['message_type'], page: 1 }))}><option value="">All</option>{MESSAGE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as MessageListParams['status'], page: 1 }))}><option value="">All</option>{MESSAGE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={messages} columns={columns} loading={loading} onRowClick={row => navigate(`/messages/${row.id}`)} emptyMessage="No messages found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {messages.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={messages.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Send Message</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Sender ID *</label><input className="form-input" value={form.sender_id} onChange={e => setForm(f => ({ ...f, sender_id: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Recipient ID *</label><input className="form-input" value={form.recipient_id} onChange={e => setForm(f => ({ ...f, recipient_id: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.message_type} onChange={e => setForm(f => ({ ...f, message_type: e.target.value as MessageCreate['message_type'] }))}>{MESSAGE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Payload (JSON)</label><textarea className="form-textarea" value={JSON.stringify(form.payload)} onChange={e => { try { setForm(f => ({ ...f, payload: JSON.parse(e.target.value) })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSend}>Send</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}