import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  get_dashboard_stats,
  list_chats,
  list_projects,
  create_chat,
  create_project,
  send_message,
  copy_message,
  submit_message_feedback,
  upload_project_file,
  create_connector,
} from '../api-client';
import type {
  DashboardStatsResponse,
  ChatResponse,
  ProjectResponse,
  MessageResponse,
  ProjectCreateRequest,
  ConnectorCreateRequest,
  ConnectorType,
} from '../types';
import { CONNECTOR_TYPE_OPTIONS } from '../types';
const PlusIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const FileIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>;
const FolderIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>;
const BotIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>;
const PlugIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v5"/><path d="M6 7v5"/><path d="M18 7v5"/><rect x="4" y="12" width="16" height="8" rx="1"/></svg>;
const SendIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22,2 15,22 11,13 2,9"/></svg>;
const CopyIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>;
const ThumbUpIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/></svg>;
const ThumbDownIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3zm7-13h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17"/></svg>;
const ChevronDownIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6,9 12,15 18,9"/></svg>;
const ChevronUpIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18,15 12,9 6,15"/></svg>;
const MessageIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>;
const CloseIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showFileUploadModal, setShowFileUploadModal] = useState(false);
  const [showConnectorModal, setShowConnectorModal] = useState(false);
  const [projectForm, setProjectForm] = useState<ProjectCreateRequest>({ name: '', workspace_id: '' });
  const [connectorForm, setConnectorForm] = useState<ConnectorCreateRequest>({ name: '', type: 'api', configuration: {} });
  const [configJson, setConfigJson] = useState('{}');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [statsData, chatsData, projectsData] = await Promise.all([
          get_dashboard_stats(),
          list_chats({ status: 'active', page_size: 5 }),
          list_projects({ page_size: 10 }),
        ]);
        setStats(statsData);
        setRecentChats(chatsData.items);
        setProjects(projectsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSendMessage = async () => {
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      let chatId = currentChatId;
      if (!chatId) {
        const chat = await create_chat({});
        chatId = chat.id;
        setCurrentChatId(chatId);
      }
      const result = await send_message({ chat_id: chatId, content: chatInput });
      setMessages(prev => [...prev, result.user_message, result.assistant_message]);
      setChatInput('');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSending(false);
    }
  };
  const handleCopyMessage = async (messageId: string) => {
    try {
      const result = await copy_message(messageId);
      await navigator.clipboard.writeText(result.content);
      setToast('Copied to clipboard');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleFeedback = async (messageId: string, feedback: 'positive' | 'negative') => {
    try {
      const updated = await submit_message_feedback(messageId, { feedback });
      setMessages(prev => prev.map(m => m.id === messageId ? updated : m));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateProject = async () => {
    if (!projectForm.name.trim()) return;
    try {
      const workspace = projects[0]?.workspace_id || '';
      await create_project({ ...projectForm, workspace_id: workspace || projectForm.workspace_id });
      setShowProjectModal(false);
      setProjectForm({ name: '', workspace_id: '' });
      const projectsData = await list_projects({ page_size: 10 });
      setProjects(projectsData.items);
      setToast('Project created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleFileUpload = async () => {
    if (!selectedFile || !selectedProjectId) return;
    try {
      await upload_project_file(selectedProjectId, selectedFile);
      setShowFileUploadModal(false);
      setSelectedFile(null);
      setSelectedProjectId('');
      setToast('File uploaded');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateConnector = async () => {
    if (!connectorForm.name.trim()) return;
    try {
      const config = JSON.parse(configJson);
      await create_connector({ ...connectorForm, configuration: config });
      setShowConnectorModal(false);
      setConnectorForm({ name: '', type: 'api', configuration: {} });
      setConfigJson('{}');
      setToast('Connector created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleQuickAction = (action: string) => {
    setIsQuickActionsOpen(false);
    switch (action) {
      case 'files':
        setShowFileUploadModal(true);
        break;
      case 'project':
        setShowProjectModal(true);
        break;
      case 'agent':
        navigate('/agents/create');
        break;
      case 'connector':
        setShowConnectorModal(true);
        break;
    }
  };
  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Error loading dashboard</div>
        <div className="empty-state-text">{error}</div>
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="home-layout">
        <div className="home-main">
          <div className="chat-container">
            <div className="chat-header">
              <h2 style={{ fontSize: '16px', fontWeight: 600 }}>Chat</h2>
              <button className="btn btn-secondary btn-sm" onClick={handleNewChat}>
                <PlusIcon /> New Chat
              </button>
            </div>
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <div className="chat-welcome-icon">
                  <BotIcon />
                </div>
                <h2 className="chat-welcome-title">Welcome to Reinvention.AI</h2>
                <p className="chat-welcome-text">Start a conversation or choose a quick action below</p>
                <div className="quick-actions">
                  <button className="quick-action-btn" onClick={() => handleQuickAction('files')}>
                    <div className="quick-action-icon purple"><FileIcon /></div>
                    <div>
                      <div className="quick-action-title">Add files or photos</div>
                      <div className="quick-action-text">Upload documents</div>
                    </div>
                  </button>
                  <button className="quick-action-btn" onClick={() => handleQuickAction('project')}>
                    <div className="quick-action-icon green"><FolderIcon /></div>
                    <div>
                      <div className="quick-action-title">Add to project</div>
                      <div className="quick-action-text">Organize your work</div>
                    </div>
                  </button>
                  <button className="quick-action-btn" onClick={() => handleQuickAction('agent')}>
                    <div className="quick-action-icon blue"><BotIcon /></div>
                    <div>
                      <div className="quick-action-title">Create an Agent</div>
                      <div className="quick-action-text">Build AI assistants</div>
                    </div>
                  </button>
                  <button className="quick-action-btn" onClick={() => handleQuickAction('connector')}>
                    <div className="quick-action-icon orange"><PlugIcon /></div>
                    <div>
                      <div className="quick-action-title">Add Connectors</div>
                      <div className="quick-action-text">Connect data sources</div>
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              <div className="chat-messages">
                {messages.map(msg => (
                  <div key={msg.id} className={`message ${msg.role}`}>
                    <div className="message-avatar">{msg.role === 'user' ? 'U' : 'AI'}</div>
                    <div>
                      <div className="message-content">{msg.content}</div>
                      {msg.role === 'assistant' && (
                        <div className="message-actions">
                          <button className="message-action-btn" onClick={() => handleCopyMessage(msg.id)}><CopyIcon /></button>
                          <button className={`message-action-btn ${msg.feedback === 'positive' ? 'active' : ''}`} onClick={() => handleFeedback(msg.id, 'positive')}><ThumbUpIcon /></button>
                          <button className={`message-action-btn ${msg.feedback === 'negative' ? 'active' : ''}`} onClick={() => handleFeedback(msg.id, 'negative')}><ThumbDownIcon /></button>
                          {msg.response_time_ms && <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginLeft: '8px' }}>{msg.response_time_ms}ms</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="chat-input-container">
              <div className="chat-input-wrapper">
                <button className="btn btn-ghost btn-icon" onClick={() => setIsQuickActionsOpen(true)}><PlusIcon /></button>
                <textarea
                  className="chat-input"
                  placeholder="Type your message..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                  rows={1}
                />
                <button className="chat-send-btn" onClick={handleSendMessage} disabled={!chatInput.trim() || sending}>
                  <SendIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="home-sidebar">
          {stats && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-title" style={{ marginBottom: '16px' }}>Overview</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ background: 'var(--color-bg-tertiary)', padding: '12px', borderRadius: 'var(--border-radius-md)' }}>
                  <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.total_agents}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Total Agents</div>
                </div>
                <div style={{ background: 'var(--color-bg-tertiary)', padding: '12px', borderRadius: 'var(--border-radius-md)' }}>
                  <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.active_chats}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Active Chats</div>
                </div>
                <div style={{ background: 'var(--color-bg-tertiary)', padding: '12px', borderRadius: 'var(--border-radius-md)' }}>
                  <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.total_projects}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Projects</div>
                </div>
                <div style={{ background: 'var(--color-bg-tertiary)', padding: '12px', borderRadius: 'var(--border-radius-md)' }}>
                  <div style={{ fontSize: '24px', fontWeight: 600 }}>{stats.pending_worklist_items}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Pending Tasks</div>
                </div>
              </div>
            </div>
          )}
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title"><FolderIcon /> Projects</span>
              {projectsExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
            </div>
            <div className={`sidebar-section-content ${!projectsExpanded ? 'collapsed' : ''}`}>
              {projects.slice(0, 5).map(p => (
                <div key={p.id} className="sidebar-item" onClick={() => navigate(`/projects/${p.id}`)}>
                  <div className="sidebar-item-icon"><FolderIcon /></div>
                  <div className="sidebar-item-info">
                    <div className="sidebar-item-title">{p.name}</div>
                    <div className="sidebar-item-subtitle">{p.file_count} files</div>
                  </div>
                </div>
              ))}
              <button className="sidebar-action-btn" onClick={() => setShowProjectModal(true)}>
                <PlusIcon /> Create Project
              </button>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title"><MessageIcon /> Recent Chats</span>
              {chatsExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
            </div>
            <div className={`sidebar-section-content ${!chatsExpanded ? 'collapsed' : ''}`}>
              {recentChats.map(c => (
                <div key={c.id} className="sidebar-item" onClick={() => navigate(`/chats/${c.id}`)}>
                  <div className="sidebar-item-icon"><MessageIcon /></div>
                  <div className="sidebar-item-info">
                    <div className="sidebar-item-title">{c.title || 'Untitled Chat'}</div>
                    <div className="sidebar-item-subtitle">{c.message_count} messages</div>
                  </div>
                </div>
              ))}
              <button className="sidebar-action-btn" onClick={handleNewChat}>
                <PlusIcon /> Start new chat
              </button>
            </div>
          </div>
          <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => navigate('/archives')}>
            View Archives
          </button>
        </div>
      </div>
      {isQuickActionsOpen && (
        <div className="quick-actions-overlay" onClick={() => setIsQuickActionsOpen(false)}>
          <div className="quick-actions-menu" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 className="quick-actions-title" style={{ margin: 0 }}>Quick Actions</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setIsQuickActionsOpen(false)}><CloseIcon /></button>
            </div>
            <div className="quick-actions-grid">
              <button className="quick-action-card" onClick={() => handleQuickAction('files')}>
                <div className="quick-action-card-icon purple"><FileIcon /></div>
                <div className="quick-action-card-title">Add files</div>
                <div className="quick-action-card-text">Upload documents</div>
              </button>
              <button className="quick-action-card" onClick={() => handleQuickAction('project')}>
                <div className="quick-action-card-icon green"><FolderIcon /></div>
                <div className="quick-action-card-title">Add to project</div>
                <div className="quick-action-card-text">Organize work</div>
              </button>
              <button className="quick-action-card" onClick={() => handleQuickAction('agent')}>
                <div className="quick-action-card-icon blue"><BotIcon /></div>
                <div className="quick-action-card-title">Create Agent</div>
                <div className="quick-action-card-text">Build AI assistants</div>
              </button>
              <button className="quick-action-card" onClick={() => handleQuickAction('connector')}>
                <div className="quick-action-card-icon orange"><PlugIcon /></div>
                <div className="quick-action-card-title">Add Connectors</div>
                <div className="quick-action-card-text">Connect sources</div>
              </button>
            </div>
          </div>
        </div>
      )}
      {showProjectModal && (
        <div className="modal-overlay" onClick={() => setShowProjectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Project</h3>
              <button className="modal-close" onClick={() => setShowProjectModal(false)}><CloseIcon /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Project Name</label>
                <input className="input" value={projectForm.name} onChange={e => setProjectForm({ ...projectForm, name: e.target.value })} placeholder="Enter project name" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="textarea" value={projectForm.description || ''} onChange={e => setProjectForm({ ...projectForm, description: e.target.value })} placeholder="Enter description (optional)" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowProjectModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateProject}>Create Project</button>
            </div>
          </div>
        </div>
      )}
      {showFileUploadModal && (
        <div className="modal-overlay" onClick={() => setShowFileUploadModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload File</h3>
              <button className="modal-close" onClick={() => setShowFileUploadModal(false)}><CloseIcon /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Project</label>
                <select className="select" value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}>
                  <option value="">Select a project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File</label>
                <input type="file" onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowFileUploadModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleFileUpload} disabled={!selectedFile || !selectedProjectId}>Upload</button>
            </div>
          </div>
        </div>
      )}
      {showConnectorModal && (
        <div className="modal-overlay" onClick={() => setShowConnectorModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Connector</h3>
              <button className="modal-close" onClick={() => setShowConnectorModal(false)}><CloseIcon /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Connector Name</label>
                <input className="input" value={connectorForm.name} onChange={e => setConnectorForm({ ...connectorForm, name: e.target.value })} placeholder="Enter connector name" />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="select" value={connectorForm.type} onChange={e => setConnectorForm({ ...connectorForm, type: e.target.value as ConnectorType })}>
                  {CONNECTOR_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Configuration (JSON)</label>
                <textarea className="textarea" value={configJson} onChange={e => setConfigJson(e.target.value)} placeholder='{"key": "value"}' />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowConnectorModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateConnector}>Create Connector</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}