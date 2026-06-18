import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE } from '../api-client';

const WIZARD_STEPS = [
  { key: 'identity', label: 'Identity', completed: true },
  { key: 'instructions', label: 'Instructions', completed: true },
  { key: 'intelligence', label: 'Intelligence', completed: true },
  { key: 'knowledge', label: 'Knowledge', completed: false, current: true },
  { key: 'preview', label: 'Test & Preview', completed: false },
  { key: 'publish', label: 'Publish', completed: false },
];

export default function AgentCreateKnowledgePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [files, setFiles] = useState<File[]>(state.knowledge?.files || []);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files).filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase();
      return ['pdf', 'docx', 'csv', 'txt'].includes(ext || '');
    });
    if (droppedFiles.length > 0) {
      setFiles(prev => [...prev, ...droppedFiles]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).filter(f => {
        const ext = f.name.split('.').pop()?.toLowerCase();
        return ['pdf', 'docx', 'csv', 'txt'].includes(ext || '');
      });
      setFiles(prev => [...prev, ...selectedFiles]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleNext = () => {
    setState(prev => ({
      ...prev,
      knowledge: { files },
    }));
    navigate('/agents/create/preview');
  };

  const handlePrevious = () => {
    setState(prev => ({
      ...prev,
      knowledge: { files },
    }));
    navigate('/agents/create/intelligence');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const completedPercent = 35;

  return (
    <Layout>
      <style>{`
        .wizard-layout {
          display: flex;
          min-height: calc(100vh - var(--topbar-height));
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
          margin: var(--space-4) 0 var(--space-4) var(--space-4);
          height: fit-content;
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-text {
          font-size: 10px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.1px;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
          overflow: hidden;
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start), var(--color-gold-end));
          border-radius: 888px;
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
          background: var(--color-warning);
        }
        .wizard-step-indicator.current {
          border: 2px solid var(--color-warning);
          background: transparent;
        }
        .wizard-step-indicator.pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          line-height: 150%;
          letter-spacing: -0.14px;
          color: var(--color-primary);
        }
        .wizard-step-label.active {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-content {
          flex: 1;
          padding: var(--space-6) var(--space-8);
          display: flex;
          flex-direction: column;
        }
        .wizard-header {
          margin-bottom: var(--space-6);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
        }
        .wizard-form {
          flex: 1;
        }
        .form-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
          margin-bottom: var(--space-2);
          display: block;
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
          transition: border-color 0.15s, background 0.15s;
          min-height: 176px;
        }
        .file-dropzone:hover,
        .file-dropzone.drag-over {
          border-color: var(--color-warning);
          background: rgba(70, 175, 184, 0.05);
        }
        .file-dropzone-icon {
          width: 30px;
          height: 30px;
          margin-bottom: var(--space-2);
        }
        .file-dropzone-text {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.31px;
          text-align: center;
          margin-bottom: var(--space-1);
        }
        .file-dropzone-hint {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.15px;
          text-align: center;
        }
        .file-list {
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
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
        }
        .file-item-info {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }
        .file-item-icon {
          width: 20px;
          height: 20px;
        }
        .file-item-name {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
        }
        .file-item-size {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          margin-left: var(--space-2);
        }
        .file-item-remove {
          background: none;
          border: none;
          cursor: pointer;
          padding: var(--space-1);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .file-item-remove:hover {
          opacity: 0.7;
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4) var(--space-6);
          background: var(--color-secondary);
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: var(--space-6);
        }
        .wizard-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--space-3) var(--space-4);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s, opacity 0.15s;
        }
        .wizard-btn-secondary {
          background: var(--color-secondary);
          border: 1px solid var(--color-warning);
          color: var(--color-accent);
        }
        .wizard-btn-secondary:hover {
          background: rgba(70, 175, 184, 0.05);
        }
        .wizard-btn-primary {
          background: var(--color-warning);
          border: none;
          color: var(--color-secondary);
          min-width: 120px;
        }
        .wizard-btn-primary:hover {
          opacity: 0.9;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          border-left: 1px solid var(--color-border);
          background: var(--color-secondary);
          display: flex;
          flex-direction: column;
          height: calc(100vh - var(--topbar-height));
        }
        .chat-panel-header {
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-panel-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .chat-panel-action {
          background: none;
          border: none;
          cursor: pointer;
          padding: var(--space-1);
        }
        .chat-panel-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-message {
          font-size: 14px;
          font-weight: 400;
          line-height: 150%;
          letter-spacing: -0.15px;
          color: var(--color-accent);
          margin-bottom: var(--space-4);
        }
        .chat-panel-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          margin-top: var(--space-3);
        }
        .chat-panel-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-panel-meta-text {
          font-size: 11px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .chat-panel-input {
          padding: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .chat-input-box {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
        }
        .chat-input-field {
          width: 100%;
          border: none;
          outline: none;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          background: transparent;
          margin-bottom: var(--space-4);
        }
        .chat-input-field::placeholder {
          color: var(--color-primary);
        }
        .chat-input-actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .chat-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-1) var(--space-3);
          background: #F5F8F8;
          border-radius: 8px;
        }
        .chat-input-tag-text {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .chat-input-buttons {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .chat-input-btn:hover {
          background: rgba(0, 0, 0, 0.03);
        }
      `}</style>
      <div className="wizard-layout">
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-title">Create Agent</div>
          <div className="wizard-progress-text">{completedPercent}% completed</div>
          <div className="wizard-progress-bar">
            <div className="wizard-progress-fill" style={{ width: `${completedPercent}%` }} />
          </div>
          <div className="wizard-steps">
            {WIZARD_STEPS.map((step, index) => (
              <div key={step.key} className="wizard-step">
                <div
                  className={`wizard-step-indicator ${
                    step.completed ? 'completed' : step.current ? 'current' : 'pending'
                  }`}
                >
                  {step.completed && (
                    <img
                      src={`${BASE}/icons/check.svg`}
                      alt="check"
                      style={{ width: 10, height: 10 }}
                    />
                  )}
                </div>
                <span
                  className={`wizard-step-label ${
                    step.completed || step.current ? 'active' : ''
                  }`}
                >
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="wizard-content">
          <div className="wizard-header">
            <h1 className="wizard-title">Connect knowledge</h1>
            <p className="wizard-subtitle">Upload files to make your agent smarter.</p>
          </div>
          <div className="wizard-form">
            <label className="form-label">Upload Agent Knowledge Base</label>
            <div
              className={`file-dropzone ${isDragOver ? 'drag-over' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleFileDrop}
            >
              <img
                src={`${BASE}/icons/paragraph.svg`}
                alt="upload"
                className="file-dropzone-icon"
              />
              <div className="file-dropzone-text">Drop files here or click to upload</div>
              <div className="file-dropzone-hint">Supports: PDF, DOCX, CSV, TXT</div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.csv,.txt"
              multiple
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />
            {files.length > 0 && (
              <div className="file-list">
                {files.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="file-item">
                    <div className="file-item-info">
                      <img
                        src={`${BASE}/icons/clipboard-check.svg`}
                        alt="file"
                        className="file-item-icon"
                      />
                      <span className="file-item-name">{file.name}</span>
                      <span className="file-item-size">{formatFileSize(file.size)}</span>
                    </div>
                    <button
                      className="file-item-remove"
                      onClick={() => handleRemoveFile(index)}
                    >
                      <img
                        src={`${BASE}/icons/agent-creation-6.svg`}
                        alt="remove"
                        style={{ width: 16, height: 16 }}
                      />
                    </button>
                  </div>
                ))}
              </div>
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
        <div className="chat-panel">
          <div className="chat-panel-header">
            <span className="chat-panel-title">Chat</span>
            <div className="chat-panel-actions">
              <button className="chat-panel-action">
                <img
                  src={`${BASE}/icons/clock-fast-forward.svg`}
                  alt="history"
                  style={{ width: 18, height: 18 }}
                />
              </button>
              <button className="chat-panel-action">
                <img
                  src={`${BASE}/icons/agent-creation-7.svg`}
                  alt="expand"
                  style={{ width: 11, height: 11 }}
                />
              </button>
            </div>
          </div>
          <div className="chat-panel-content">
            <p className="chat-panel-message">
              Create an agent to automate tasks, generate insights, and support your workflows.
              Customize its behavior, knowledge, and capabilities to get consistent, goal-driven
              results
            </p>
            <div className="chat-panel-meta">
              <div className="chat-panel-meta-item">
                <img
                  src={`${BASE}/icons/clock.svg`}
                  alt="time"
                  style={{ width: 16, height: 16 }}
                />
                <span className="chat-panel-meta-text">2s</span>
              </div>
              <button className="chat-panel-action">
                <img
                  src={`${BASE}/icons/copy-06.svg`}
                  alt="copy"
                  style={{ width: 16, height: 16 }}
                />
              </button>
              <button className="chat-panel-action">
                <img
                  src={`${BASE}/icons/thumbs-up.svg`}
                  alt="thumbs up"
                  style={{ width: 16, height: 16 }}
                />
              </button>
              <button className="chat-panel-action">
                <img
                  src={`${BASE}/icons/thumbs-down.svg`}
                  alt="thumbs down"
                  style={{ width: 16, height: 16 }}
                />
              </button>
              <button className="chat-panel-action">
                <img
                  src={`${BASE}/icons/container-6.svg`}
                  alt="more"
                  style={{ width: 16, height: 16 }}
                />
              </button>
            </div>
          </div>
          <div className="chat-panel-input">
            <div className="chat-input-box">
              <input
                type="text"
                className="chat-input-field"
                placeholder="Type here"
              />
              <div className="chat-input-actions">
                <div className="chat-input-tags">
                  <div className="chat-input-tag">
                    <span className="chat-input-tag-text">Agent</span>
                    <img
                      src={`${BASE}/icons/chevron-down.svg`}
                      alt="dropdown"
                      style={{ width: 18, height: 18 }}
                    />
                  </div>
                  <div className="chat-input-tag">
                    <span className="chat-input-tag-text">Auto</span>
                    <img
                      src={`${BASE}/icons/chevron-down.svg`}
                      alt="dropdown"
                      style={{ width: 18, height: 18 }}
                    />
                  </div>
                </div>
                <div className="chat-input-buttons">
                  <button className="chat-input-btn">
                    <img
                      src={`${BASE}/icons/plus.svg`}
                      alt="add"
                      style={{ width: 18, height: 18 }}
                    />
                  </button>
                  <button className="chat-input-btn">
                    <img
                      src={`${BASE}/icons/microphone-01.svg`}
                      alt="mic"
                      style={{ width: 18, height: 18 }}
                    />
                  </button>
                  <button className="chat-input-btn">
                    <img
                      src={`${BASE}/icons/arrow-3-2.svg`}
                      alt="send"
                      style={{ width: 12, height: 12 }}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}