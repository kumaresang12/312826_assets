import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, get_agent_knowledge_files, upload_agent_knowledge, delete_agent_knowledge_file } from '../api-client';
import type { KnowledgeFileResponse } from '../types';
import './AgentCreateKnowledgePage.css';
export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [files, setFiles] = useState<KnowledgeFileResponse[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fetchFiles = useCallback(async () => {
    if (!state.agentId) return;
    try {
      const response = await get_agent_knowledge_files(state.agentId);
      setFiles(response.items);
      setState(prev => ({ ...prev, knowledge: response.items }));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [state.agentId, setState]);
  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);
  const handleFileSelect = async (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0 || !state.agentId) return;
    setIsUploading(true);
    setUploadProgress(0);
    setError(null);
    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        setUploadProgress(Math.round(((i + 0.5) / selectedFiles.length) * 100));
        const uploaded = await upload_agent_knowledge(state.agentId, file);
        setFiles(prev => [...prev, uploaded]);
        setUploadProgress(Math.round(((i + 1) / selectedFiles.length) * 100));
      }
      await fetchFiles();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };
  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };
  const handleFileDelete = async (fileId: string) => {
    if (!state.agentId) return;
    if (!window.confirm('Delete this file?')) return;
    try {
      await delete_agent_knowledge_file(state.agentId, fileId);
      setFiles(prev => prev.filter(f => f.id !== fileId));
      setState(prev => ({ ...prev, knowledge: prev.knowledge.filter(f => f.id !== fileId) }));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const handleNext = () => {
    setState(prev => ({ ...prev, knowledge: files }));
    navigate('/agents/create/preview');
  };
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };
  return (
    <Layout>
      <div className="knowledge-page">
        <div className="knowledge-bg">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
        </div>
        <div className="knowledge-container">
          <div className="knowledge-sidebar">
            <div className="sidebar-card">
              <h2 className="sidebar-title">Create Agent</h2>
              <div className="progress-bar-container">
                <div className="progress-bar" style={{ width: '47%' }} />
              </div>
              <span className="progress-text">35% completed</span>
              <div className="steps-list">
                <div className="step-item completed">
                  <div className="step-check">
                    <img src={`${BASE}/icons/check.svg`} alt="Check" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="step-label">Identity</span>
                </div>
                <div className="step-item completed">
                  <div className="step-check">
                    <img src={`${BASE}/icons/check.svg`} alt="Check" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="step-label">Instructions</span>
                </div>
                <div className="step-item completed">
                  <div className="step-check">
                    <img src={`${BASE}/icons/check.svg`} alt="Check" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="step-label">Intelligence</span>
                </div>
                <div className="step-item current">
                  <div className="step-circle-active" />
                  <span className="step-label active">Knowledge</span>
                </div>
                <div className="step-item">
                  <div className="step-circle" />
                  <span className="step-label inactive">Test & Preview</span>
                </div>
                <div className="step-item">
                  <div className="step-circle" />
                  <span className="step-label inactive">Publish</span>
                </div>
              </div>
            </div>
          </div>
          <div className="knowledge-main">
            <div className="wizard-form">
              <div className="form-header">
                <h1 className="form-title">Connect knowledge</h1>
                <p className="form-subtitle">Upload files to make your agent smarter.</p>
              </div>
              <div className="form-content">
                <label className="field-label">Upload Agent Knowledge Base</label>
                <div
                  className={`file-upload-zone ${isDragOver ? 'drag-over' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.csv,.txt"
                    multiple
                    onChange={(e) => handleFileSelect(e.target.files)}
                    style={{ display: 'none' }}
                  />
                  <div className="upload-icon">
                    <img src={`${BASE}/icons/paragraph.svg`} alt="Upload" style={{ width: 30, height: 30 }} />
                  </div>
                  <p className="upload-text">Drop files here or click to upload</p>
                  <p className="upload-hint">Supports: PDF, DOCX, CSV, TXT</p>
                </div>
                {isUploading && (
                  <div className="upload-progress">
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
                    </div>
                    <span className="progress-label">Uploading... {uploadProgress}%</span>
                  </div>
                )}
                {error && <div className="error-message">{error}</div>}
                {files.length > 0 && (
                  <div className="uploaded-files-list">
                    <h3 className="files-title">Uploaded Files</h3>
                    {files.map(file => (
                      <div key={file.id} className="file-item">
                        <div className="file-info">
                          <span className="file-name">{file.filename}</span>
                          <span className="file-meta">{file.file_type} • {formatFileSize(file.file_size_bytes)}</span>
                        </div>
                        <div className="file-status">
                          <span className={`status-badge ${file.status}`}>{file.status}</span>
                          <button
                            className="delete-btn"
                            onClick={(e) => { e.stopPropagation(); handleFileDelete(file.id); }}
                            aria-label="Delete file"
                          >
                            <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Delete" style={{ width: 14, height: 14 }} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="wizard-nav">
                <button className="btn-secondary" onClick={() => navigate('/agents/create/intelligence')}>
                  Previous
                </button>
                <button className="btn-primary" onClick={handleNext}>
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}