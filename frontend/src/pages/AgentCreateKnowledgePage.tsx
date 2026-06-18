import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, get_agent, get_agent_knowledge, upload_agent_knowledge, delete_agent_knowledge } from '../api-client';
import type { KnowledgeFileResponse } from '../types';

interface WizardState {
  agentId: string | null;
  identity: { name: string; description: string; icon: string | null } | null;
  instructions: { template: string | null; content: string } | null;
  intelligence: { modelId: string | null; promptExamples: string[] } | null;
  knowledge: KnowledgeFileResponse[];
  preview: Array<{ role: string; content: string }>;
}

export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [knowledgeFiles, setKnowledgeFiles] = useState<KnowledgeFileResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!state.agentId) {
        setIsLoading(false);
        return;
      }
      try {
        const [, knowledgeRes] = await Promise.all([
          get_agent(state.agentId),
          get_agent_knowledge(state.agentId)
        ]);
        setKnowledgeFiles(knowledgeRes.items);
        setState((prev: WizardState) => ({ ...prev, knowledge: knowledgeRes.items }));
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [state.agentId, setState]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !state.agentId) return;
    setIsUploading(true);
    setUploadProgress(0);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split('.').pop()?.toLowerCase();
        if (!['pdf', 'docx', 'csv', 'txt'].includes(ext || '')) {
          setToast(`Unsupported file type: ${ext}`);
          continue;
        }
        const res = await upload_agent_knowledge(state.agentId, file);
        setKnowledgeFiles((prev: KnowledgeFileResponse[]) => [...prev, res]);
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
      }
      setToast('Files uploaded successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileDelete = async (fileId: string) => {
    if (!state.agentId) return;
    try {
      await delete_agent_knowledge(state.agentId, fileId);
      setKnowledgeFiles((prev: KnowledgeFileResponse[]) => prev.filter(f => f.id !== fileId));
      setToast('File deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDropzoneClick = () => {
    fileInputRef.current?.click();
  };

  const handleNext = () => {
    setState((prev: WizardState) => ({ ...prev, knowledge: knowledgeFiles }));
    navigate('/agents/create/preview');
  };

  const handlePrevious = () => {
    navigate('/agents/create/intelligence');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const completionPercentage = 35;

  return (
    <Layout hideNav>
      <div className="wizard-container">
        <style>{`
          .wizard-container {
            position: relative;
            min-height: calc(100vh - 72px);
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            padding: var(--space-6);
            display: flex;
            gap: var(--space-6);
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: var(--space-4);
            height: fit-content;
          }
          .wizard-sidebar-title {
            font-size: 14px;
            font-weight: 500;
            color: #1D163D;
            letter-spacing: -0.14px;
            margin-bottom: var(--space-2);
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            margin-bottom: var(--space-1);
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
            border-radius: 888px;
            transition: width 0.3s ease;
          }
          .wizard-progress-text {
            font-size: 10px;
            color: #74777A;
            letter-spacing: -0.1px;
            margin-bottom: var(--space-5);
          }
          .wizard-divider {
            height: 1px;
            background: var(--color-border);
            margin: var(--space-4) 0;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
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
          .wizard-step-indicator.current {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.pending {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-indicator img {
            width: 10px;
            height: 10px;
          }
          .wizard-step-label {
            font-size: 14px;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.completed,
          .wizard-step-label.current {
            font-weight: 500;
            color: #1D163D;
          }
          .wizard-step-label.pending {
            font-weight: 400;
            color: #74777A;
          }
          .wizard-main {
            flex: 1;
            display: flex;
            flex-direction: column;
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-title {
            font-size: 18px;
            font-weight: 500;
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .wizard-subtitle {
            font-size: 14px;
            font-weight: 400;
            color: #74777A;
          }
          .wizard-content {
            flex: 1;
          }
          .wizard-section-label {
            font-size: 12px;
            font-weight: 400;
            color: #74777A;
            letter-spacing: -0.12px;
            margin-bottom: var(--space-2);
          }
          .file-dropzone {
            width: 100%;
            max-width: 771px;
            min-height: 176px;
            background: #FFFFFF;
            border: 2px dashed #D1D5DC;
            border-radius: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: var(--space-8);
            cursor: pointer;
            transition: border-color 0.2s ease, background 0.2s ease;
          }
          .file-dropzone:hover,
          .file-dropzone.dragging {
            border-color: #46AFB8;
            background: rgba(70, 175, 184, 0.02);
          }
          .file-dropzone-icon {
            width: 30px;
            height: 30px;
            margin-bottom: var(--space-2);
          }
          .file-dropzone-text {
            font-size: 14px;
            font-weight: 500;
            color: #1D163D;
            letter-spacing: -0.31px;
            text-align: center;
            margin-bottom: var(--space-1);
          }
          .file-dropzone-hint {
            font-size: 12px;
            font-weight: 400;
            color: #74777A;
            letter-spacing: -0.15px;
            text-align: center;
          }
          .upload-progress {
            width: 100%;
            max-width: 771px;
            margin-top: var(--space-3);
          }
          .upload-progress-bar {
            height: 4px;
            background: var(--color-border);
            border-radius: 2px;
            overflow: hidden;
          }
          .upload-progress-fill {
            height: 100%;
            background: #46AFB8;
            transition: width 0.2s ease;
          }
          .upload-progress-text {
            font-size: 12px;
            color: #74777A;
            margin-top: var(--space-1);
          }
          .uploaded-files-list {
            margin-top: var(--space-4);
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
            max-width: 771px;
          }
          .file-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
          }
          .file-item-info {
            display: flex;
            align-items: center;
            gap: var(--space-3);
          }
          .file-item-icon {
            width: 32px;
            height: 32px;
            background: rgba(70, 175, 184, 0.1);
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .file-item-icon span {
            font-size: 10px;
            font-weight: 600;
            color: #46AFB8;
            text-transform: uppercase;
          }
          .file-item-details {
            display: flex;
            flex-direction: column;
          }
          .file-item-name {
            font-size: 14px;
            font-weight: 500;
            color: #1D163D;
          }
          .file-item-meta {
            font-size: 12px;
            color: #74777A;
          }
          .file-item-delete {
            width: 28px;
            height: 28px;
            border: none;
            background: transparent;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            transition: background 0.15s ease;
          }
          .file-item-delete:hover {
            background: rgba(239, 68, 68, 0.1);
          }
          .file-item-delete img {
            width: 16px;
            height: 16px;
          }
          .wizard-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: var(--space-4);
            background: #FFFEFE;
            border-radius: 8px;
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin-top: var(--space-6);
          }
          .wizard-btn {
            padding: var(--space-3) var(--space-4);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            min-width: 96px;
          }
          .wizard-btn-secondary {
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            color: #1D163D;
          }
          .wizard-btn-secondary:hover {
            background: rgba(70, 175, 184, 0.05);
          }
          .wizard-btn-primary {
            background: #46AFB8;
            border: 1px solid #46AFB8;
            color: #FFFFFF;
            min-width: 120px;
          }
          .wizard-btn-primary:hover {
            background: #3d9aa2;
          }
          .wizard-toast {
            position: fixed;
            bottom: var(--space-6);
            right: var(--space-6);
            padding: var(--space-3) var(--space-4);
            background: #1D163D;
            color: #FFFFFF;
            border-radius: 8px;
            font-size: 14px;
            z-index: 1000;
            animation: slideIn 0.2s ease;
          }
          @keyframes slideIn {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          .wizard-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 200px;
            color: #74777A;
          }
          .empty-state {
            text-align: center;
            padding: var(--space-6);
            color: #74777A;
            font-size: 14px;
          }
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-title">Create Agent</div>
          <div className="wizard-progress-bar">
            <div className="wizard-progress-fill" style={{ width: `${completionPercentage}%` }} />
          </div>
          <div className="wizard-progress-text">{completionPercentage}% completed</div>
          <div className="wizard-divider" />
          <div className="wizard-steps">
            <div className="wizard-step">
              <div className="wizard-step-indicator completed">
                <img src={`${BASE}/icons/check.svg`} alt="Completed" />
              </div>
              <span className="wizard-step-label completed">Identity</span>
            </div>
            <div className="wizard-step">
              <div className="wizard-step-indicator completed">
                <img src={`${BASE}/icons/check.svg`} alt="Completed" />
              </div>
              <span className="wizard-step-label completed">Instructions</span>
            </div>
            <div className="wizard-step">
              <div className="wizard-step-indicator completed">
                <img src={`${BASE}/icons/check.svg`} alt="Completed" />
              </div>
              <span className="wizard-step-label completed">Intelligence</span>
            </div>
            <div className="wizard-step">
              <div className="wizard-step-indicator current" />
              <span className="wizard-step-label current">Knowledge</span>
            </div>
            <div className="wizard-step">
              <div className="wizard-step-indicator pending" />
              <span className="wizard-step-label pending">Test & Preview</span>
            </div>
            <div className="wizard-step">
              <div className="wizard-step-indicator pending" />
              <span className="wizard-step-label pending">Publish</span>
            </div>
          </div>
        </div>
        <div className="wizard-main">
          <div className="wizard-header">
            <h1 className="wizard-title">Connect knowledge</h1>
            <p className="wizard-subtitle">Upload files to make your agent smarter.</p>
          </div>
          <div className="wizard-content">
            {isLoading ? (
              <div className="wizard-loading">Loading...</div>
            ) : (
              <>
                <div className="wizard-section-label">Upload Agent Knowledge Base</div>
                <div
                  className={`file-dropzone ${isDragging ? 'dragging' : ''}`}
                  onClick={handleDropzoneClick}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                >
                  <img src={`${BASE}/icons/paragraph.svg`} alt="Upload" className="file-dropzone-icon" />
                  <div className="file-dropzone-text">Drop files here or click to upload</div>
                  <div className="file-dropzone-hint">Supports: PDF, DOCX, CSV, TXT</div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.csv,.txt"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileUpload(e.target.files)}
                />
                {isUploading && (
                  <div className="upload-progress">
                    <div className="upload-progress-bar">
                      <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
                    </div>
                    <div className="upload-progress-text">Uploading... {uploadProgress}%</div>
                  </div>
                )}
                {knowledgeFiles.length > 0 && (
                  <div className="uploaded-files-list">
                    {knowledgeFiles.map(file => (
                      <div key={file.id} className="file-item">
                        <div className="file-item-info">
                          <div className="file-item-icon">
                            <span>{file.file_type}</span>
                          </div>
                          <div className="file-item-details">
                            <span className="file-item-name">{file.filename}</span>
                            <span className="file-item-meta">{formatFileSize(file.file_size_bytes)}</span>
                          </div>
                        </div>
                        <button
                          className="file-item-delete"
                          onClick={(e) => { e.stopPropagation(); handleFileDelete(file.id); }}
                          aria-label="Delete file"
                        >
                          <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Delete" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          <div className="wizard-footer">
            <button className="wizard-btn wizard-btn-secondary" onClick={handlePrevious}>
              Previous
            </button>
            <button className="wizard-btn wizard-btn-primary" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
        {toast && <div className="wizard-toast">{toast}</div>}
      </div>
    </Layout>
  );
}