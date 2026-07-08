import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { upload_document, get_submission_checklist, finalize_submission } from '../api-client';
import type { DocumentType, ChecklistResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';

const DOCUMENT_LABELS: Record<DocumentType, string> = {
  government_id: 'Government ID',
  proof_of_address: 'Proof of Address',
  academic_transcript: 'Academic Transcript',
  emergency_contact_form: 'Emergency Contact Form',
  health_insurance_info: 'Health Insurance Info',
  proof_of_enrollment: 'Proof of Enrollment'
};

export default function UploadPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const [checklist, setChecklist] = useState<ChecklistResponse | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (studentId) {
      loadChecklist();
    }
  }, [studentId]);

  const loadChecklist = async () => {
    if (!studentId) return;
    try {
      const data = await get_submission_checklist(studentId);
      setChecklist(data);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleFileUpload = async (documentType: DocumentType, file: File) => {
    if (!studentId) return;
    setUploading(documentType);
    try {
      await upload_document(studentId, { file, document_type: documentType });
      setToast('Document uploaded successfully');
      await loadChecklist();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploading(null);
    }
  };

  const handleFinalize = async () => {
    if (!studentId) return;
    setFinalizing(true);
    try {
      await finalize_submission(studentId);
      setToast('Application submitted for review successfully!');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setFinalizing(false);
    }
  };

  const handleDrop = (e: React.DragEvent, documentType: DocumentType) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(documentType, files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  if (!checklist) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Loading document checklist...</p>
      </div>
    );
  }

  const allRequiredDocuments = checklist.required_documents.every(doc => doc.uploaded && doc.status === 'clean');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', padding: '2rem 0' }}>
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Document Upload</h1>
          <p className="page-subtitle">Upload required documents to complete your application</p>
        </div>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h3>Completion Progress</h3>
          </div>
          <div className="card-content">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${checklist.completion_percentage}%` }}
              />
            </div>
            <p style={{ textAlign: 'center', marginTop: '0.5rem' }}>
              {checklist.completion_percentage}% Complete
            </p>
          </div>
        </div>

        <div className="document-types">
          {DOCUMENT_TYPE_OPTIONS.map((docType) => {
            const isRequired = checklist.required_documents.some(d => d.document_type === docType);
            const isOptional = checklist.optional_documents.some(d => d.document_type === docType);
            const docStatus = isRequired 
              ? checklist.required_documents.find(d => d.document_type === docType)
              : checklist.optional_documents.find(d => d.document_type === docType);

            if (!isRequired && !isOptional) return null;

            return (
              <div key={docType} className="document-type">
                <div className="document-type-title">
                  {DOCUMENT_LABELS[docType]} {isRequired && <span style={{ color: 'var(--error)' }}>*</span>}
                </div>
                
                <div 
                  className={`upload-zone ${uploading === docType ? 'dragover' : ''}`}
                  onDrop={(e) => handleDrop(e, docType)}
                  onDragOver={handleDragOver}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.pdf,.doc,.docx,.jpg,.jpeg,.png';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) handleFileUpload(docType, file);
                    };
                    input.click();
                  }}
                >
                  {uploading === docType ? (
                    <p>Uploading...</p>
                  ) : docStatus?.uploaded ? (
                    <div>
                      <div 
                        className={`checklist-icon ${docStatus.status === 'clean' ? 'complete' : 'pending'}`}
                        style={{ margin: '0 auto 0.5rem' }}
                      >
                        ✓
                      </div>
                      <p>Document uploaded</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Status: {docStatus.status}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p>Drop file here or click to browse</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Supported formats: PDF, DOC, DOCX, JPG, PNG
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {allRequiredDocuments && (
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <button 
              className="btn btn-success" 
              onClick={handleFinalize}
              disabled={finalizing}
              style={{ fontSize: '1.125rem', padding: '1rem 2rem' }}
            >
              {finalizing ? 'Submitting...' : 'Submit for Review'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}