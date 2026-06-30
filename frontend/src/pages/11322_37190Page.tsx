import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_dashboard_stats, list_chats, list_projects, create_chat, get_notification_count, list_connectors } from '../api-client';
import type { ChatResponse, ProjectResponse, DashboardStatsResponse, ConnectorResponse } from '../types';
export default function HomePage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [connectorsModalOpen, setConnectorsModalOpen] = useState(false);
  const [connectors, setConnectors] = useState<ConnectorResponse[]>([]);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [statsRes, chatsRes, projectsRes, notifRes] = await Promise.all([
          get_dashboard_stats(),
          list_chats({ is_archived: false, page_size: 5 }),
          list_projects({ page_size: 5 }),
          get_notification_count()
        ]);
        setStats(statsRes);
        setRecentChats(chatsRes.items);
        setProjects(projectsRes.items);
        setNotificationCount(notifRes.unread_count);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  useEffect(() => {
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    document.body.style.background = darkMode ? '#1B203C' : '#FFFFFF';
  }, [darkMode]);
  const handleSend = async () => {
    if (!inputValue.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ initial_message: inputValue.trim() });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSending(false);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  const handleAddClick = () => setAddModalOpen(true);
  const handleConnectorsClick = async () => {
    try {
      const data = await list_connectors();
      setConnectors(data);
      setConnectorsModalOpen(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  if (loading) return <div className="home-content"><div className="loading">Loading...</div></div>;
  if (error) return <div className="home-content"><div className="empty-state">Error: {error}</div></div>;
  return (
    <div className="home-content">
      <div className="home-bg-blur" style={{ width: 496, height: 496, top: 792, left: 832, background: 'rgba(239, 227, 203, 0.15)' }} />
      <div className="home-bg-blur" style={{ width: 496, height: 496, top: -356, left: 647, background: 'rgba(239, 236, 229, 0.54)' }} />
      <div className="home-bg-blur" style={{ width: 496, height: 496, top: 676, left: -214, background: 'rgba(255, 213, 129, 0.10)' }} />
      <div className="logo">
        <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="logo-icon" />
        <span className="logo-text"><span>RE</span>INVENTION.AI</span>
      </div>
      <div className="header">
        <button className="header-icon-btn" onClick={() => setToast('Search clicked')}>
          <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
        </button>
        <button className="header-icon-btn" onClick={() => setDarkMode(!darkMode)}>
          <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
        </button>
        <button className="header-icon-btn" onClick={() => navigate('/notifications')}>
          <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
          {notificationCount > 0 && <span className="header-notification-badge" />}
        </button>
      </div>
      <div className="home-title-container" style={{ position: 'relative' }}>
        <span className="home-title">Reinvent</span>
        <span className="home-subtitle">What's Next.</span>
        <div className="home-library-link" onClick={() => navigate('/marketplace')}>
          <span>Library</span>
          <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" />
        </div>
      </div>
      <div className="home-cards">
        <div className="home-card" onClick={() => setToast('Identify next best move')}>
          <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="home-card-icon" />
          <p className="home-card-text">Identify the <strong>next best move</strong> for your client and account</p>
        </div>
        <div className="home-card" onClick={() => setToast('Surface white-space')}>
          <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="home-card-icon" />
          <p className="home-card-text">Surface <strong>white-space and growth opportunities</strong></p>
        </div>
        <div className="home-card" onClick={() => setToast('Identify next-wave')}>
          <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="home-card-icon" />
          <p className="home-card-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes</p>
        </div>
      </div>
      <div className="home-dots">
        <div className="home-dot active" />
        <div className="home-dot" />
        <div className="home-dot" />
      </div>
      <div className="chat-box">
        <input
          type="text"
          className="chat-box-input"
          placeholder="Ask anything..."
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
        />
        <div className="chat-box-bottom">
          <div className="chat-box-left">
            <div className="chat-box-dropdown">
              <span>Agent</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" />
            </div>
            <div className="chat-box-dropdown">
              <span>Auto</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" />
            </div>
          </div>
          <div className="chat-box-right">
            <button className="chat-box-btn" onClick={handleAddClick} title="Add">
              <img src={`${BASE}/icons/plus.svg`} alt="Add" />
            </button>
            <button className="chat-box-btn" onClick={() => setToast('Microphone clicked')} title="Voice">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
            </button>
            <button className="chat-box-btn" onClick={handleSend} disabled={sending} title="Send">
              <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
      </div>
      <div className="footer">© 2026 Accenture. All rights reserved.</div>
      {addModalOpen && (
        <div className="modal-overlay" onClick={() => setAddModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Quick Actions</span>
              <button className="modal-close" onClick={() => setAddModalOpen(false)}>×</button>
            </div>
            <div className="modal-list">
              <div className="modal-list-item" onClick={() => { setAddModalOpen(false); setToast('Add files or photos'); }}>
                <img src={`${BASE}/icons/plus.svg`} alt="Add" className="modal-list-item-icon" />
                <span className="modal-list-item-text">Add files or photos</span>
              </div>
              <div className="modal-list-item" onClick={() => { setAddModalOpen(false); setToast('Add to project'); }}>
                <img src={`${BASE}/icons/svg-3.svg`} alt="Project" className="modal-list-item-icon" />
                <span className="modal-list-item-text">Add to project</span>
              </div>
              <div className="modal-list-item" onClick={() => { setAddModalOpen(false); navigate('/agents/create'); }}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="Agent" className="modal-list-item-icon" />
                <span className="modal-list-item-text">Create an Agent</span>
              </div>
              <div className="modal-list-item" onClick={() => { setAddModalOpen(false); handleConnectorsClick(); }}>
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="Connectors" className="modal-list-item-icon" />
                <span className="modal-list-item-text">Add Connectors</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {connectorsModalOpen && (
        <div className="modal-overlay" onClick={() => setConnectorsModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Connectors</span>
              <button className="modal-close" onClick={() => setConnectorsModalOpen(false)}>×</button>
            </div>
            <div className="modal-list">
              {connectors.length === 0 ? (
                <div className="empty-state">No connectors available.</div>
              ) : (
                connectors.map(c => (
                  <div key={c.id} className="modal-list-item" onClick={() => setToast(`Selected: ${c.name}`)}>
                    <img src={c.icon || `${BASE}/icons/dataflow-01.svg`} alt={c.name} className="modal-list-item-icon" />
                    <span className="modal-list-item-text">{c.name} {c.is_connected ? '(Connected)' : ''}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
      <style>{`
        .sidebar-middle { flex: 1; overflow-y: auto; padding: 0; }
      `}</style>
    </div>
  );
}