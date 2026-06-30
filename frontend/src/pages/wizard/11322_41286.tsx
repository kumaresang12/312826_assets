import { useState, useRef, useCallback } from 'react';
import { useAgentCreation } from '../../contexts/AgentCreationContext';
import { update_agent, upload_knowledge_file, delete_knowledge_file, BASE } from '../../api-client';
interface Step4Props {
  onToast: (msg: string) => void;
}
export default function Step4Knowledge({ onToast }: Step4Props) {
  const { formData, updateFormData, nextStep, prevStep } = useAgentCreation();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const files = Array.from(e.dataTransfer.files);
      await uploadFiles(files);
    },
    [formData.agentId]
  );
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    await uploadFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  const uploadFiles = async (files: File[]) => {
    if (!formData.agentId) {
      onToast('Agent not created. Please go back to step 1.');
      return;
    }
    const validTypes = ['pdf', 'docx', 'csv', 'txt'];
    const validFiles = files.filter((f) => {
      const ext = f.name.split('.').pop()?.toLowerCase();
      return ext && validTypes.includes(ext);
    });
    if (validFiles.length !== files.length) {
      onToast('Some files were skipped. Supported: PDF, DOCX, CSV, TXT');
    }
    if (validFiles.length === 0) return;
    setUploading(true);
    try {
      const uploadedFiles = await Promise.all(
        validFiles.map((f) => upload_knowledge_file(formData.agentId!, f))
      );
      updateFormData({
        knowledgeFiles: [...formData.knowledgeFiles, ...uploadedFiles],
      });
      onToast(`${uploadedFiles.length} file(s) uploaded successfully`);
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setUploading(false);
    }
  };
  const handleDeleteFile = async (fileId: string) => {
    try {
      await delete_knowledge_file(fileId);
      updateFormData({
        knowledgeFiles: formData.knowledgeFiles.filter((f) => f.id !== fileId),
      });
      onToast('File deleted');
    } catch (e) {
      onToast((e as Error).message);
    }
  };
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  const handleNext = async () => {
    if (!formData.agentId) {
      onToast('Agent not created. Please go back to step 1.');
      return;
    }
    setLoading(true);
    try {
      await update_agent(formData.agentId, { current_step: 5 });
      nextStep();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <div className="wizard-header">
        <h1 className="wizard-title">Connect knowledge</h1>
        <p className="wizard-subtitle">Upload files to make your agent smarter.</p>
      </div>
      <div className="wizard-form">
        <div className="form-group">
          <label className="form-label">Upload Agent Knowledge Base</label>
          <div
            className={`file-upload ${dragOver ? 'drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.csv,.txt"
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />
            {uploading ? (
              <span className="loading-spinner" />
            ) : (
              <>
                <svg className="file-upload-icon" viewBox="0 0 48 48" fill="none">
                  <path
                    d="M24 32V16M24 16L18 22M24 16L30 22"
                    stroke="#74777A"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8 34V38C8 40.2 9.8 42 12 42H36C38.2 42 40 40.2 40 38V34"
                    stroke="#74777A"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <p className="file-upload-text">Drop files here or click to upload</p>
                <p className="file-upload-hint">Supports: PDF, DOCX, CSV, TXT</p>
              </>
            )}
          </div>
          {formData.knowledgeFiles.length > 0 && (
            <div className="file-list">
              {formData.knowledgeFiles.map((file) => (
                <div key={file.id} className="file-item">
                  <svg className="file-item-icon" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M14 2H6C5.5 2 5 2.5 5 3V21C5 21.5 5.5 22 6 22H18C18.5 22 19 21.5 19 21V7L14 2Z"
                      stroke="#74777A"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M14 2V7H19" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <div className="file-item-info">
                    <div className="file-item-name">{file.filename}</div>
                    <div className="file-item-size">{formatFileSize(file.file_size_bytes)}</div>
                  </div>
                  <span className={`file-item-status ${file.status}`}>{file.status}</span>
                  <svg
                    className="file-item-delete"
                    viewBox="0 0 24 24"
                    fill="none"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(file.id);
                    }}
                  >
                    <path d="M18 6L6 18M6 6L18 18" stroke="#74777A" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="wizard-footer">
        <button className="btn btn-secondary" onClick={prevStep}>
          Previous
        </button>
        <button className="btn btn-primary" onClick={handleNext} disabled={loading}>
          {loading ? <span className="loading-spinner" /> : 'Next'}
        </button>
      </div>
    </>
  );
}