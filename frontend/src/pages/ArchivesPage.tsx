import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_chats, delete_chat } from '../api-client';
import type { ChatResponse } from '../types';

export default function ArchivesPage() {
  const navigate = useNavigate();
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchArchivedChats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_chats({});
      const archivedChats = response.items.filter((c) => c.is_archived);
      setChats(archivedChats);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArchivedChats();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this chat permanently?')) return;
    setDeletingId(id);
    try {
      await delete_chat(id);
      setChats((prev) => prev.filter((c) => c.id !== id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleChatClick = (id: string) => {
    navigate(`/chat/${id}`);
  };

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div
          className="page-header"
          style={{
            marginBottom: 'var(--space-6)',
            paddingTop: 'var(--space-16)',
          }}
        >
          <h1
            style={{
              fontSize: '1.75rem',
              fontWeight: 600,
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-2)',
            }}
          >
            Archives
          </h1>
          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--color-primary)',
            }}
          >
            View and manage your archived chats
          </p>
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        {isLoading && (
          <div
            className="skeleton-container"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-2)',
            }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-row"
                style={{
                  height: '72px',
                  borderRadius: '8px',
                  background:
                    'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite',
                }}
              />
            ))}
          </div>
        )}

        {!isLoading && chats.length === 0 && (
          <div
            className="empty-state"
            style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>
              No archived chats
            </p>
            <p
              style={{
                fontSize: '0.875rem',
                marginTop: 'var(--space-2)',
                color: 'var(--color-primary)',
              }}
            >
              Chats you archive will appear here for easy access.
            </p>
          </div>
        )}

        {!isLoading && chats.length > 0 && (
          <div
            className="archives-list"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3)',
            }}
          >
            {chats.map((chat) => (
              <div
                key={chat.id}
                className="archive-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-4)',
                  background: 'var(--color-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.15s, transform 0.15s',
                }}
                onClick={() => handleChatClick(chat.id)}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.boxShadow =
                    '0px 4px 12px rgba(0,0,0,0.08)';
                  (e.currentTarget as HTMLDivElement).style.transform =
                    'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                  (e.currentTarget as HTMLDivElement).style.transform = 'none';
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: 500,
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {chat.title}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      fontSize: '0.75rem',
                      color: 'var(--color-primary)',
                    }}
                  >
                    {chat.agent_name && <span>Agent: {chat.agent_name}</span>}
                    {chat.project_name && <span>Project: {chat.project_name}</span>}
                    {chat.last_message_at && (
                      <span>Last message: {formatDate(chat.last_message_at)}</span>
                    )}
                    {!chat.last_message_at && chat.created_at && (
                      <span>Created: {formatDate(chat.created_at)}</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(chat.id);
                  }}
                  disabled={deletingId === chat.id}
                  style={{
                    padding: 'var(--space-2) var(--space-3)',
                    fontSize: '0.8125rem',
                    fontWeight: 500,
                    color: '#DC2626',
                    background: 'transparent',
                    border: '1px solid #FCA5A5',
                    borderRadius: '6px',
                    cursor: deletingId === chat.id ? 'not-allowed' : 'pointer',
                    opacity: deletingId === chat.id ? 0.6 : 1,
                    transition: 'background 0.15s',
                    marginLeft: 'var(--space-4)',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    if (deletingId !== chat.id) {
                      (e.currentTarget as HTMLButtonElement).style.background =
                        '#FEF2F2';
                    }
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      'transparent';
                  }}
                >
                  {deletingId === chat.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}