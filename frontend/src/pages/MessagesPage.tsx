import { useState, useEffect } from 'react';
import { get_messages, mark_message_read } from '../api-client';
import type { MessageResponse, MessagesListParams } from '../types';
import { MESSAGE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function MessagesPage() {
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MessagesListParams>({
    user_id: 'demo-user-id'
  });

  useEffect(() => {
    loadMessages();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const response = await get_messages(filters);
      setMessages(response.messages);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  const handleMarkRead = async (message: MessageResponse) => {
    if (message.read) return;
    
    try {
      const updatedMessage = await mark_message_read(message.id);
      setMessages(messages.map(m => m.id === updatedMessage.id ? updatedMessage : m));
      setToast('Message marked as read');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<MessageResponse>[] = [
    { 
      key: 'title', 
      header: 'Title',
      render: (value, row) => (
        <div style={{ fontWeight: row.read ? 'normal' : 'bold' }}>
          {String(value)}
        </div>
      )
    },
    { 
      key: 'type', 
      header: 'Type',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { 
      key: 'read', 
      header: 'Status',
      render: (value) => (
        <span className={`pill ${value ? 'pill-completed' : 'pill-in_progress'}`}>
          {value ? 'Read' : 'Unread'}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Messages</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
          >
            <option value="">All types</option>
            {MESSAGE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.read !== undefined ? String(filters.read) : ''}
            onChange={(e) => setFilters({ 
              ...filters, 
              read: e.target.value === '' ? undefined : e.target.value === 'true'
            })}
          >
            <option value="">All messages</option>
            <option value="false">Unread</option>
            <option value="true">Read</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={messages} columns={columns} onRowClick={handleMarkRead} />
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}