import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, get_agent_knowledge, upload_agent_knowledge, delete_agent_knowledge, update_agent } from '../api-client';
import type { KnowledgeFileResponse } from '../types';

export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [files, setFiles] = useState<KnowledgeFileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = async () => {
    if (!state.agentId) {
      setIsLoading(false);
      return;
    }
    try {
      const response = await get_agent_knowledge(state.agentId);
      setFiles(response.items);
    } catch (e) {
      console.error('Failed to fetch knowledge files:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [state.agentId]);

  const handleFileDrop = async (fileList: FileList) => {
    if (!state.agentId || fileList.length === 0) return;
    setIsUploading(true);
    setUploadProgress(0);
    const totalFiles = fileList.length;
    let uploaded = 0;
    for (let i = 0; i < fileList.length; i++) {
      try {
        const newFile = await upload_agent_knowledge(state.agentId, fileList[i]);
        setFiles((prev) => [...prev, newFile]);
        uploaded++;
        setUploadProgress(Math.round((uploaded / totalFiles) * 100));
      } catch (e) {
        console.error('Failed to upload file:', e);
      }
    }
    setIsUploading(false);
    setUploadProgress(0);
  };

  const handleFileDelete = async (fileId: string) => {
    if (!state.agentId) return;
    if (!window.confirm('Delete this file?')) return;
    try {
      await delete_agent_knowledge(state.agentId, fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (e) {
      console.error('Failed to delete file:', e);
    }
  };

  const handleNext = async () => {
    if (state.agentId) {
      try {
        await update_agent(state.agentId, { current_step: 5 });
      } catch (e) {
        console.error('Failed to update agent step:', e);
      }
    }
    setState((prev) => ({
      ...prev,
      knowledge: { files: files.map((f) => ({ id: f.id, filename: f.filename })) },
      currentStep: 5,
    }));
    navigate('/agents/create/preview');
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleFileDrop(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileDrop(e.target.files);
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'ready': return 'var(--color-warning)';
      case 'processing': return 'var(--color-highlight)';
      case 'failed': return '#E74C3C';
      default: return 'var(--color-bg)';
    }
  };

  return (
    <Layout>
      <style>{`
        .knowledge-page {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          min-height: calc(100vh - 72px);
          padding-top: 72px;
        }
        .knowledge-sidebar {
          width: 197px;
          min-width: 197px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
          height: fit-content;
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-bg);
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
          overflow: hidden;
        }
        .sidebar-progress-fill {
          height: 100%;
          width: 58%;
          background: linear-gradient(153deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
          border-radius: 888px;
        }
        .sidebar-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-4) 0;
        }
        .step-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-check {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-check.completed {
          background: var(--color-warning);
        }
        .step-check.current {
          border: 2px solid var(--color-warning);
          background: transparent;
        }
        .step-check.pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          line-height: 150%;
        }
        .step-label.pending {
          font-weight: var(--font-weight-regular);
          color: var(--color-bg);
        }
        .knowledge-main {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .knowledge-header {
          margin-bottom: var(--space-6);
        }
        .knowledge-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .knowledge-subtitle {
          font-size: var(--font-size-md);
          color: var(--color-bg);
        }
        .upload-label {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
          margin-bottom: var(--space-2);
        }
        .file-dropzone {
          border: 2px dashed #D1D5DC;
          border-radius: 10px;
          background: var(--color-secondary);
          padding: var(--space-8) var(--space-6);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
          min-height: 176px;
        }
        .file-dropzone.drag-over {
          border-color: var(--color-warning);
          background: rgba(70, 175, 184, 0.05);
        }
        .file-dropzone:hover {
          border-color: var(--color-warning);
        }
        .dropzone-icon {
          width: 30px;
          height: 30px;
          margin-bottom: var(--space-2);
        }
        .dropzone-text {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-1);
        }
        .dropzone-hint {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
        }
        .upload-progress {
          margin-top: var(--space-4);
          width: 100%;
          max-width: 300px;
        }
        .upload-progress-bar {
          height: 4px;
          background: var(--color-border);
          border-radius: 2px;
          overflow: hidden;
        }
        .upload-progress-fill {
          height: 100%;
          background: var(--color-warning);
          transition: width 0.3s;
        }
        .upload-progress-text {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
          margin-top: var(--space-1);
          text-align: center;
        }
        .files-list {
          margin-top: var(--space-6);
        }
        .files-list-title {
          font-size: var(--font-size-sm);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .file-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-3) var(--space-4);
          background: var(--color-light);
          border-radius: var(--radius-sm);
          margin-bottom: var(--space-2);
        }
        .file-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .file-icon {
          width: 32px;
          height: 32px;
          background: var(--color-secondary);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: var(--font-size-xs);
          font-weight: var(--font-weight-medium);
          color: var(--color-warning);
        }
        .file-details {
          display: flex;
          flex-direction: column;
        }
        .file-name {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
        }
        .file-meta {
          font-size: var(--font-size-sm);
          color: var(--color-bg);
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .file-status {
          display: inline-flex;
          align-items: center;
          gap: var(--space-1);
          padding: 2px 8px;
          border-radius: 12px;
          font-size: var(--font-size-xs);
          font-weight: var(--font-weight-medium);
          text-transform: capitalize;
        }
        .file-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        .file-actions {
          display: flex;
          gap: var(--space-2);
        }
        .file-delete-btn {
          width: 28px;
          height: 28px;
          border: none;
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-sm);
          transition: background 0.2s;
        }
        .file-delete-btn:hover {
          background: rgba(231, 76, 60, 0.1);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4) var(--space-6);
          background: var(--color-success);
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: auto;
        }
        .btn-previous {
          padding: var(--space-3) var(--space-4);
          background: var(--color-secondary);
          border: 1px solid var(--color-warning);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-previous:hover {
          background: var(--color-light);
        }
        .btn-next {
          padding: var(--space-3) var(--space-4);
          background: var(--color-warning);
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-secondary);
          cursor: pointer;
          min-width: 120px;
          transition: opacity 0.2s;
        }
        .btn-next:hover {
          opacity: 0.9;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .loading-skeleton {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .skeleton-item {
          height: 56px;
          background: linear-gradient(90deg, var(--color-light) 25%, var(--color-border) 50%, var(--color-light) 75%);
          background-size: 200% 100%;
          animation: skeleton-loading 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes skeleton-loading {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .empty-files {
          text-align: center;
          padding: var(--space-8);
          color: var(--color-bg);
          font-size: var(--font-size-md);
        }
        .hidden-input {
          display: none;
        }
      `}</style>
      <div className="knowledge-page">
        <div className="knowledge-sidebar">
          <div className="sidebar-title">Create Agent</div>
          <div className="sidebar-progress-text">35% completed</div>
          <div className="sidebar-progress-bar">
            <div className="sidebar-progress-fill" />
          </div>
          <div className="sidebar-divider" />
          <div className="step-list">
            <div className="step-item">
              <div className="step-check completed">
                <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
              </div>
              <span className="step-label">Identity</span>
            </div>
            <div className="step-item">
              <div className="step-check completed">
                <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
              </div>
              <span className="step-label">Instructions</span>
            </div>
            <div className="step-item">
              <div className="step-check completed">
                <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
              </div>
              <span className="step-label">Intelligence</span>
            </div>
            <div className="step-item">
              <div className="step-check current" />
              <span className="step-label">Knowledge</span>
            </div>
            <div className="step-item">
              <div className="step-check pending" />
              <span className="step-label pending">Test & Preview</span>
            </div>
            <div className="step-item">
              <div className="step-check pending" />
              <span className="step-label pending">Publish</span>
            </div>
          </div>
        </div>
        <div className="knowledge-main">
          <div className="knowledge-header">
            <h1 className="knowledge-title">Connect knowledge</h1>
            <p className="knowledge-subtitle">Upload files to make your agent smarter.</p>
          </div>
          <div className="upload-label">Upload Agent Knowledge Base</div>
          <div
            className={`file-dropzone ${isDragOver ? 'drag-over' : ''}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={openFilePicker}
          >
            <img src={`${BASE}/icons/paragraph.svg`} alt="Upload" className="dropzone-icon" />
            <div className="dropzone-text">Drop files here or click to upload</div>
            <div className="dropzone-hint">Supports: PDF, DOCX, CSV, TXT</div>
            {isUploading && (
              <div className="upload-progress">
                <div className="upload-progress-bar">
                  <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
                </div>
                <div className="upload-progress-text">Uploading... {uploadProgress}%</div>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden-input"
            multiple
            accept=".pdf,.docx,.csv,.txt"
            onChange={handleFileInputChange}
          />
          <div className="files-list">
            {isLoading ? (
              <div className="loading-skeleton">
                <div className="skeleton-item" />
                <div className="skeleton-item" />
              </div>
            ) : files.length === 0 ? (
              <div className="empty-files">No files uploaded yet.</div>
            ) : (
              <>
                <div className="files-list-title">Uploaded Files ({files.length})</div>
                {files.map((file) => (
                  <div key={file.id} className="file-item">
                    <div className="file-info">
                      <div className="file-icon">{file.file_type}</div>
                      <div className="file-details">
                        <div className="file-name">{file.filename}</div>
                        <div className="file-meta">
                          <span>{formatFileSize(file.file_size_bytes)}</span>
                          <span className="file-status" style={{ background: `${getStatusColor(file.status)}20`, color: getStatusColor(file.status) }}>
                            <span className="file-status-dot" style={{ background: getStatusColor(file.status) }} />
                            {file.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="file-actions">
                      <button className="file-delete-btn" onClick={() => handleFileDelete(file.id)} title="Delete file">
                        <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Delete" style={{ width: 14, height: 14 }} />
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
          <div className="wizard-footer">
            <button className="btn-previous" onClick={() => navigate('/agents/create/intelligence')}>
              Previous
            </button>
            <button className="btn-next" onClick={handleNext} disabled={isUploading}>
              Next
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}