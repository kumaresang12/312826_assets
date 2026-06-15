import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_task_attachments, create_task_attachment, delete_task_attachment, download_task_attachment } from '../api-client';
import type { TaskAttachmentResponse } from '../types';
const CURRENT_USER_ID = 'demo-user-id';
export default function AttachmentsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<TaskAttachmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadAttachments = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const data = await list_task_attachments(taskId);
      setAttachments(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadAttachments(); }, [taskId]);
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!taskId || !file) return;
    setUploading(true);
    try {
      await create_task_attachment(taskId, file, CURRENT_USER_ID);
      setToast('File uploaded');
      loadAttachments();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  const handleDownload = async (att: TaskAttachmentResponse) => {
    if (!taskId) return;
    try {
      const blob = await download_task_attachment(taskId, att.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = att.file_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (attId: string) => {
    if (!taskId) return;
    if (!window.confirm('Delete this attachment?')) return;
    try {
      await delete_task_attachment(taskId, attId);
      setToast('Attachment deleted');
      loadAttachments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Attachments</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/tasks/${taskId}`)}>← Back</button>
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? 'Uploading...' : '+ Upload File'}
          </button>
          <input ref={fileInputRef} type="file" style={{ display: 'none' }} onChange={handleUpload} />
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {attachments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📎</div>
              <div className="empty-title">No attachments</div>
            </div>
          ) : (
            <div className="attachment-list">
              {attachments.map(a => (
                <div key={a.id} className="attachment-item">
                  <div className="attachment-info">
                    <div className="attachment-icon">📄</div>
                    <div>
                      <div className="attachment-name">{a.file_name}</div>
                      <div className="attachment-meta">{formatSize(a.file_size)} • {a.uploaded_by_name}</div>
                    </div>
                  </div>
                  <div className="actions-cell">
                    <button className="action-btn" onClick={() => handleDownload(a)}>⬇️</button>
                    <button className="action-btn danger" onClick={() => handleDelete(a.id)}>🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}