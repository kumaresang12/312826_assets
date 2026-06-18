import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_agent_knowledge_files, upload_agent_knowledge, delete_agent_knowledge_file } from '../api-client';
import { useAgentCreationWizard, AgentCreationWizardState } from '../contexts/AgentCreationWizardContext';
import type { KnowledgeFileResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', completed: true },
  { label: 'Knowledge', active: true },
  { label: 'Test & Preview', inactive: true },
  { label: 'Publish', inactive: true }
];

export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const { state: wizardState, setState: setWizardState } = useAgentCreationWizard();
  const [files, setFiles] = useState<KnowledgeFileResponse[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchFiles = async () => {
      if (!wizardState.agentId) return;
      try {
        const response = await get_agent_knowledge_files(wizardState.agentId);
        setFiles(response.items);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    fetchFiles();
  }, [wizardState.agentId]);

  const handleFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !wizardState.agentId) return;
    setError(null);
    setIsUploading(true);
    setUploadProgress(0);
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const uploaded = await upload_agent_knowledge(wizardState.agentId, file);
        setFiles((prev: KnowledgeFileResponse[]) => [...prev, uploaded]);
        setUploadProgress(Math.round(((i + 1) / fileList.length) * 100));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileDelete = async (fileId: string) => {
    if (!wizardState.agentId) return;
    if (!window.confirm('Delete this file?')) return;
    try {
      await delete_agent_knowledge_file(wizardState.agentId, fileId);
      setFiles((prev: KnowledgeFileResponse[]) => prev.filter(f => f.id !== fileId));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleNext = () => {
    setWizardState((prev: AgentCreationWizardState) => ({
      ...prev,
      knowledge: { fileIds: files.map(f => f.id) },
      currentStep: 5
    }));
    navigate('/agents/create/preview');
  };

  const handlePrevious = () => {
    navigate('/agents/create/intelligence');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Layout>
      <div className="wizard-page-container">
        <style>{`
          .wizard-page-container {
            display: flex;
            min-height: calc(100vh - var(--topbar-height));
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            position: relative;
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            margin: var(--space-4);
            padding: var(--space-4);
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }
          .wizard-sidebar-header {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .wizard-sidebar-title {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            letter-spacing: -0.14px;
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            width: 47%;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 888px;
          }
          .wizard-progress-text {
            font-size: var(--font-size-xs);
            color: #74777A;
            letter-spacing: -0.1px;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
            margin-top: var(--space-4);
            border-top: 1px solid var(--color-border);
            padding-top: var(--space-4);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-indicator {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .wizard-step-indicator.completed {
            background: #46AFB8;
          }
          .wizard-step-indicator.active {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.inactive {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-label {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.inactive {
            font-weight: var(--font-weight-regular);
            color: #74777A;
          }
          .wizard-main {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: var(--space-4);
            padding-left: 0;
          }
          .wizard-content {
            flex: 1;
            display: flex;
            gap: var(--space-6);
          }
          .wizard-form-area {
            flex: 1;
            max-width: 771px;
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-header-title {
            font-size: var(--font-size-2xl);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .wizard-header-subtitle {
            font-size: var(--font-size-md);
            color: #74777A;
            line-height: 100%;
          }
          .file-upload-section {
            margin-bottom: var(--space-4);
          }
          .file-upload-label {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.12px;
            margin-bottom: var(--space-2);
            display: block;
          }
          .file-dropzone {
            width: 100%;
            min-height: 176px;
            padding: var(--space-8) var(--space-4);
            background: #FFFFFF;
            border: 2px dashed #D1D5DC;
            border-radius: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: border-color 0.2s ease, background-color 0.2s ease;
          }
          .file-dropzone:hover,
          .file-dropzone.dragging {
            border-color: #46AFB8;
            background: #F5F8F8;
          }
          .file-dropzone-icon {
            width: 30px;
            height: 30px;
            margin-bottom: var(--space-2);
          }
          .file-dropzone-title {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            letter-spacing: -0.31px;
            margin-bottom: var(--space-1);
          }
          .file-dropzone-subtitle {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.15px;
          }
          .file-input {
            display: none;
          }
          .uploaded-files-list {
            margin-top: var(--space-4);
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .file-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
          }
          .file-item-info {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          .file-item-icon {
            width: 32px;
            height: 32px;
            background: #F5F8F8;
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .file-item-icon img {
            width: 18px;
            height: 18px;
          }
          .file-item-details {
            display: flex;
            flex-direction: column;
            gap: 2px;
          }
          .file-item-name {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            letter-spacing: -0.14px;
          }
          .file-item-meta {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.12px;
          }
          .file-item-delete {
            width: 32px;
            height: 32px;
            background: transparent;
            border: none;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: var(--radius-sm);
            transition: background-color 0.2s ease;
          }
          .file-item-delete:hover {
            background: #FEF2F2;
          }
          .file-item-delete img {
            width: 18px;
            height: 18px;
          }
          .upload-progress {
            margin-top: var(--space-2);
            height: 4px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .upload-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 888px;
            transition: width 0.3s ease;
          }
          .wizard-chat-preview {
            width: 353px;
            min-width: 353px;
          }
          .chat-preview-content {
            font-size: var(--font-size-md);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.15px;
          }
          .chat-preview-actions {
            display: flex;
            align-items: center;
            gap: var(--space-4);
            margin-top: var(--space-6);
          }
          .chat-preview-action {
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .chat-preview-action img {
            width: 16px;
            height: 16px;
          }
          .chat-preview-action span {
            font-size: 11px;
            color: #74777A;
            line-height: 150%;
            letter-spacing: -0.12px;
          }
          .wizard-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-4) var(--space-6);
            background: #FFFEFE;
            border-radius: var(--radius-sm);
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin-top: var(--space-4);
          }
          .btn-previous {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #1D163D;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-previous:hover {
            background: #F5F8F8;
          }
          .btn-next {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            min-width: 120px;
            background: #46AFB8;
            border: none;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #FFFFFF;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-next:hover:not(:disabled) {
            background: #3D9BA3;
          }
          .btn-next:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }
          .error-banner {
            padding: var(--space-3) var(--space-4);
            background: #FEF2F2;
            border: 1px solid #FCA5A5;
            border-radius: 6px;
            color: #DC2626;
            margin-bottom: var(--space-4);
          }
          .tab-bar {
            display: flex;
            align-items: center;
            border-bottom: 1px solid var(--color-border);
            margin-bottom: var(--space-4);
            position: relative;
          }
          .tab-item {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-3);
            font-size: var(--font-size-sm);
            color: #1D163D;
            cursor: pointer;
            border: none;
            background: none;
            position: relative;
          }
          .tab-item.active::after {
            content: '';
            position: absolute;
            bottom: -1px;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, #1D163D, #FFFFFF);
          }
          .tab-close {
            width: 16px;
            height: 16px;
            cursor: pointer;
          }
          .tab-add {
            width: 14px;
            height: 14px;
            margin-left: var(--space-2);
            cursor: pointer;
          }
          .check-icon {
            width: 10px;
            height: 10px;
          }
          .empty-state {
            text-align: center;
            padding: var(--space-8) var(--space-4);
            color: #74777A;
            font-size: var(--font-size-md);
          }
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill"></div>
            </div>
            <span className="wizard-progress-text">35% completed</span>
          </div>
          <div className="wizard-steps">
            {WIZARD_STEPS.map((step) => (
              <div key={step.label} className="wizard-step">
                <div className={`wizard-step-indicator ${step.completed ? 'completed' : step.active ? 'active' : 'inactive'}`}>
                  {step.completed && (
                    <img src={`${BASE}/icons/check.svg`} alt="" className="check-icon" />
                  )}
                </div>
                <span className={`wizard-step-label ${step.inactive ? 'inactive' : ''}`}>{step.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="wizard-main">
          <div className="tab-bar">
            <button className="tab-item active">
              <span>Agent creation</span>
              <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Close" className="tab-close" onClick={handleClose} />
            </button>
            <img src={`${BASE}/icons/plus.svg`} alt="Add" className="tab-add" />
          </div>
          <div className="wizard-content">
            <div className="wizard-form-area">
              <div className="wizard-header">
                <h1 className="wizard-header-title">Connect knowledge</h1>
                <p className="wizard-header-subtitle">Upload files to make your agent smarter.</p>
              </div>
              {error && (
                <div className="error-banner" role="alert">{error}</div>
              )}
              <div className="file-upload-section">
                <span className="file-upload-label">Upload Agent Knowledge Base</span>
                <div
                  className={`file-dropzone ${isDragging ? 'dragging' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                >
                  <img src={`${BASE}/icons/paragraph.svg`} alt="" className="file-dropzone-icon" />
                  <span className="file-dropzone-title">Drop files here or click to upload</span>
                  <span className="file-dropzone-subtitle">Supports: PDF, DOCX, CSV, TXT</span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="file-input"
                  accept=".pdf,.docx,.csv,.txt"
                  multiple
                  onChange={(e) => handleFileUpload(e.target.files)}
                />
                {isUploading && (
                  <div className="upload-progress">
                    <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }}></div>
                  </div>
                )}
              </div>
              {files.length > 0 && (
                <div className="uploaded-files-list">
                  {files.map((file) => (
                    <div key={file.id} className="file-item">
                      <div className="file-item-info">
                        <div className="file-item-icon">
                          <img src={`${BASE}/icons/clipboard-check.svg`} alt="" />
                        </div>
                        <div className="file-item-details">
                          <span className="file-item-name">{file.filename}</span>
                          <span className="file-item-meta">{file.file_type} • {formatFileSize(file.file_size)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="file-item-delete"
                        onClick={() => handleFileDelete(file.id)}
                        title="Delete file"
                      >
                        <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Delete" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {files.length === 0 && !isUploading && (
                <div className="empty-state">No files uploaded yet.</div>
              )}
            </div>
            <div className="wizard-chat-preview">
              <p className="chat-preview-content">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="chat-preview-actions">
                <div className="chat-preview-action">
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" />
                  <span>2s</span>
                </div>
                <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              </div>
            </div>
          </div>
          <div className="wizard-footer">
            <button type="button" className="btn-previous" onClick={handlePrevious}>
              Previous
            </button>
            <button type="button" className="btn-next" onClick={handleNext} disabled={isUploading}>
              {isUploading ? 'Uploading...' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}