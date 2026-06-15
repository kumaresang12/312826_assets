import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_messages, send_message, list_agents } from '../api-client';
import { MessageResponse, MessageCreate, MessageListParams, MESSAGE_TYPE_OPTIONS, PRIORITY_OPTIONS, MessageType, Priority, AgentResponse } from '../types';
export default function MessagesPage() {
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<MessageListParams>({ page: 1, page_size: 50 });
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState<MessageResponse | null>(null);
  const [form, setForm] = useState<MessageCreate>({ sender_agent_id: '', message_type: 'task_assignment', payload: {} });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => { loadAgents(); }, []);
  useEffect(() => { loadMessages(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadAgents = async () => { try { const res = await list_agents({ page_size: 100 }); setAgents(res.items); } catch {} };
  const loadMessages = async () => { setLoading(true); try { const res = await list_messages(filters); setMessages(res.items); setTotal(res.total); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setLoading(false); } };
  const handleSend = async () => { try { await send_message(form); setShowModal(false); setForm({ sender_agent_id: '', message_type: 'task_assignment', payload: {} }); setToast({ message: 'Message sent', type: 'success' }); loadMessages(); } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } };
  const columns: Column<MessageResponse>[] = [
    { key: 'sender_agent_name', header: 'Sender', render: (_, row) => <strong>{row.sender_agent_name}</strong> },
    { key: 'receiver_agent_name', header: 'Receiver', render: (v) => v ? String(v) : <span style={{ color: 'var(--text-muted)' }}>Broadcast</span> },
    { key: 'message_type', header: 'Type', render: (v) => <span className="tag">{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`priority-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Time', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (<div className="table-actions"><button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setShowDetailModal(row); }}>View</button></div>) },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Messages</h1><p className="page-subtitle">Agent communication log</p></div><div style={{ display: 'flex', gap: '12px' }}><button className="btn btn-ghost btn-icon" onClick={loadMessages}>🔄</button><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Send Message</button></div></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Sender</label><select className="input" value={filters.sender_agent_id || ''} onChange={(e) => setFilters({ ...filters, sender_agent_id: e.target.value || undefined, page: 1 })}><option value="">All Senders</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Receiver</label><select className="input" value={filters.receiver_agent_id || ''} onChange={(e) => setFilters({ ...filters, receiver_agent_id: e.target.value || undefined, page: 1 })}><option value="">All Receivers</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.message_type || ''} onChange={(e) => setFilters({ ...filters, message_type: e.target.value as MessageType || undefined, page: 1 })}><option value="">All Types</option>{MESSAGE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
        </div>
        <DataTable data={messages} columns={columns} loading={loading} emptyMessage="No messages found" />
        {total > filters.page_size! && (<div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}><button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button><span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page}</span><button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button></div>)}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3 className="modal-title">Send Message</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label required">Sender Agent</label><select className="form-input" value={form.sender_agent_id} onChange={(e) => setForm({ ...form, sender_agent_id: e.target.value })}><option value="">Select sender...</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Receiver Agent (optional)</label><select className="form-input" value={form.receiver_agent_id || ''} onChange={(e) => setForm({ ...form, receiver_agent_id: e.target.value || null })}><option value="">Broadcast to all</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Message Type</label><select className="form-input" value={form.message_type} onChange={(e) => setForm({ ...form, message_type: e.target.value as MessageType })}>{MESSAGE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={form.priority || 'normal'} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Payload (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.payload, null, 2)} onChange={(e) => { try { setForm({ ...form, payload: JSON.parse(e.target.value) }); } catch {} }} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSend}>Send</button></div>
        </div></div>
      )}
      {showDetailModal && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(null)}><div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header"><h3 className="modal-title">Message Details</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowDetailModal(null)}>✕</button></div>
          <div className="modal-body">
            <div className="detail-row"><span className="detail-label">From</span><span className="detail-value">{showDetailModal.sender_agent_name}</span></div>
            <div className="detail-row"><span className="detail-label">To</span><span className="detail-value">{showDetailModal.receiver_agent_name || 'Broadcast'}</span></div>
            <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{showDetailModal.message_type}</span></div>
            <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value">{showDetailModal.priority}</span></div>
            <div className="detail-row"><span className="detail-label">Time</span><span className="detail-value">{new Date(showDetailModal.created_at).toLocaleString()}</span></div>
            <div style={{ marginTop: '16px' }}><label className="form-label">Payload</label><div className="json-viewer">{JSON.stringify(showDetailModal.payload, null, 2)}</div></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetailModal(null)}>Close</button></div>
        </div></div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}