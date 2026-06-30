import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { create_agent, get_agent, update_agent, publish_agent, test_agent, list_knowledge_files, upload_knowledge_file, delete_knowledge_file } from '../api-client';
import { MODEL_TYPE_OPTIONS, TEMPLATE_TYPE_OPTIONS, FILE_TYPE_OPTIONS } from '../types';
import type { AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentTestRequest, KnowledgeFileResponse, ModelType, TemplateType, FileType } from '../types';

const STEPS = ['Identity', 'Instructions', 'Model', 'Knowledge', 'Test', 'Publish'];
const TEMPLATE_INSTRUCTIONS: Record<TemplateType, string> = {
  news_digest: 'You are a news digest agent that summarizes daily news and provides key insights.',
  data_analyst: 'You are a data analyst agent that helps interpret data, create reports, and identify trends.',
  support_agent: 'You are a customer support agent that helps users resolve issues and answer questions.',
  researcher: 'You are a research assistant that helps gather information and synthesize findings.',
  custom: ''
};

export default function AgentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editAgentId = searchParams.get('agent_id');
  const [currentStep, setCurrentStep] = useState(1);
  const [agentId, setAgentId] = useState<string | null>(editAgentId);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<AgentCreateRequest & AgentUpdateRequest>({
    name: '',
    description: '',
    icon_url: '',
    instructions: '',
    template_type: 'custom',
    model_type: 'gpt-5.4',
    price: 0
  });
  const [files, setFiles] = useState<KnowledgeFileResponse[]>([]);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'agent'; content: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (editAgentId) {
      const loadAgent = async () => {
        setLoading(true);
        try {
          const agent = await get_agent(editAgentId);
          setForm({
            name: agent.name,
            description: agent.description || '',
            icon_url: agent.icon_url || '',
            instructions: agent.instructions || '',
            template_type: agent.template_type,
            model_type: agent.model_type,
            price: agent.price || 0
          });
          setCurrentStep(agent.current_step || 1);
          setAgentId(agent.id);
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      loadAgent();
    }
  }, [editAgentId]);

  useEffect(() => {
    if (agentId && currentStep === 4) {
      const loadFiles = async () => {
        try {
          const res = await list_knowledge_files({ agent_id: agentId });
          setFiles(res.items);
        } catch (e) {
          setToast((e as Error).message);
        }
      };
      loadFiles();
    }
  }, [agentId, currentStep]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleNext = async () => {
    setLoading(true);
    try {
      if (!agentId) {
        if (!form.name) { setToast('Name is required'); setLoading(false); return; }
        const agent = await create_agent(form);
        setAgentId(agent.id);
        await update_agent(agent.id, { current_step: 2 });
        setCurrentStep(2);
      } else {
        await update_agent(agentId, { ...form, current_step: currentStep + 1 });
        setCurrentStep(currentStep + 1);
      }
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = async () => {
    if (currentStep > 1) {
      if (agentId) {
        try {
          await update_agent(agentId, { ...form, current_step: currentStep - 1 });
        } catch (e) {
          setToast((e as Error).message);
        }
      }
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSaveExit = async () => {
    if (agentId) {
      try {
        await update_agent(agentId, form);
        setToast('Saved successfully');
        navigate('/');
      } catch (e) {
        setToast((e as Error).message);
      }
    } else {
      navigate('/');
    }
  };

  const handleTemplateChange = (t: TemplateType) => {
    setForm({ ...form, template_type: t, instructions: TEMPLATE_INSTRUCTIONS[t] });
  };

  const handleFileUpload = async (file: File) => {
    if (!agentId) return;
    const ext = file.name.split('.').pop()?.toLowerCase() as FileType;
    if (!FILE_TYPE_OPTIONS.includes(ext)) {
      setToast('Unsupported file type');
      return;
    }
    try {
      const uploaded = await upload_knowledge_file({
        agent_id: agentId,
        file_name: file.name,
        file_type: ext,
        file_url: `https://storage.example.com/${file.name}`,
        file_size: file.size
      });
      setFiles([...files, uploaded]);
      setToast('File uploaded');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!window.confirm('Delete this file?')) return;
    try {
      await delete_knowledge_file(fileId);
      setFiles(files.filter(f => f.id !== fileId));
      setToast('File deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSendTest = async () => {
    if (!agentId || !chatInput.trim()) return;
    setTesting(true);
    setChatMessages([...chatMessages, { role: 'user', content: chatInput }]);
    try {
      const res = await test_agent(agentId, { message: chatInput });
      setChatMessages(prev => [...prev, { role: 'agent', content: res.response }]);
      setChatInput('');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setTesting(false);
    }
  };

  const handlePublish = async () => {
    if (!agentId) return;
    setLoading(true);
    try {
      await publish_agent(agentId);
      setToast('Agent published successfully!');
      setTimeout(() => navigate('/marketplace'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getProcessingStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };

  if (loading && !agentId) return <div className="card">Loading...</div>;

  return (
    <div className="wizard-container">
      <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>{agentId ? 'Edit Agent' : 'Create Agent'}</h1>
      <div className="wizard-progress">
        {STEPS.map((step, idx) => (
          <div key={step} className={`wizard-step ${idx + 1 < currentStep ? 'completed' : ''} ${idx + 1 === currentStep ? 'active' : ''}`}>
            <div className="wizard-step-number">{idx + 1 < currentStep ? '✓' : idx + 1}</div>
            <div className="wizard-step-label">{step}</div>
          </div>
        ))}
      </div>
      <div className="wizard-content">
        {currentStep === 1 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Agent Identity</h2>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="My AI Agent" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe what your agent does..." />
            </div>
            <div className="form-group">
              <label className="form-label">Icon URL</label>
              <input className="form-input" value={form.icon_url || ''} onChange={e => setForm({ ...form, icon_url: e.target.value })} placeholder="https://example.com/icon.png" />
            </div>
          </div>
        )}
        {currentStep === 2 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Instructions</h2>
            <div className="form-group">
              <label className="form-label">Template Type</label>
              <select className="form-select" value={form.template_type} onChange={e => handleTemplateChange(e.target.value as TemplateType)}>
                {TEMPLATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Instructions *</label>
              <textarea className="form-textarea" style={{ minHeight: '200px' }} value={form.instructions || ''} onChange={e => setForm({ ...form, instructions: e.target.value })} placeholder="Enter detailed instructions for your agent..." />
            </div>
          </div>
        )}
        {currentStep === 3 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Select Model</h2>
            <div className="form-group">
              <label className="form-label">Model Type *</label>
              <select className="form-select" value={form.model_type} onChange={e => setForm({ ...form, model_type: e.target.value as ModelType })}>
                {MODEL_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: 'var(--radius)' }}>
              <strong>Model Info:</strong>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                {form.model_type === 'gpt-5.4' && 'Latest GPT model with advanced reasoning capabilities.'}
                {form.model_type === 'gpt-5.3' && 'Previous generation GPT with reliable performance.'}
                {form.model_type === 'gpt-40' && 'Optimized GPT model for faster responses.'}
                {form.model_type === 'claude-sonnet' && 'Anthropic Claude model with strong analytical skills.'}
              </p>
            </div>
          </div>
        )}
        {currentStep === 4 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Knowledge Base</h2>
            <div className="file-dropzone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]); }}>
              <p>Drag & drop files here or click to upload</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Supported: PDF, DOCX, CSV, TXT</p>
              <input type="file" style={{ display: 'none' }} id="fileInput" accept=".pdf,.docx,.csv,.txt" onChange={e => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0]); }} />
              <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => document.getElementById('fileInput')?.click()}>Browse Files</button>
            </div>
            {files.length > 0 && (
              <div className="file-list">
                {files.map(f => (
                  <div key={f.id} className="file-item">
                    <div>
                      <strong>{f.file_name}</strong>
                      <span style={{ marginLeft: '0.5rem' }}>{getProcessingStatusPill(f.processing_status)}</span>
                    </div>
                    <button className="action-btn danger" onClick={() => handleDeleteFile(f.id)}>🗑️</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {currentStep === 5 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Test Your Agent</h2>
            <div className="chat-container">
              <div className="chat-messages">
                {chatMessages.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Send a message to test your agent</p>}
                {chatMessages.map((m, i) => (
                  <div key={i} className={`chat-message ${m.role}`}>
                    <div className="bubble">{m.content}</div>
                  </div>
                ))}
              </div>
              <div className="chat-input">
                <input className="form-input" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type a message..." onKeyDown={e => e.key === 'Enter' && handleSendTest()} />
                <button className="btn btn-primary" onClick={handleSendTest} disabled={testing}>{testing ? 'Sending...' : 'Send'}</button>
                <button className="btn btn-secondary" onClick={() => setChatMessages([])}>Clear</button>
              </div>
            </div>
          </div>
        )}
        {currentStep === 6 && (
          <div>
            <h2 style={{ marginBottom: '1rem' }}>Publish to Marketplace</h2>
            <div className="form-group">
              <label className="form-label">Price (USD)</label>
              <input className="form-input" type="number" min="0" step="0.01" value={form.price || 0} onChange={e => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
            </div>
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#dcfce7', borderRadius: 'var(--radius)' }}>
              <strong>Ready to publish!</strong>
              <p style={{ marginTop: '0.5rem' }}>Your agent will be available in the marketplace once published.</p>
            </div>
          </div>
        )}
      </div>
      <div className="wizard-footer">
        <div>
          {currentStep > 1 && <button className="btn btn-secondary" onClick={handleBack}>Back</button>}
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={handleSaveExit}>Save & Exit</button>
          {currentStep < 6 ? (
            <button className="btn btn-primary" onClick={handleNext} disabled={loading}>{loading ? 'Saving...' : 'Next'}</button>
          ) : (
            <button className="btn btn-primary" onClick={handlePublish} disabled={loading}>{loading ? 'Publishing...' : 'Publish Agent'}</button>
          )}
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}