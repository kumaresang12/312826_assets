import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Download, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { bulkImportStudents } from '../../api-client';
import { useNotification } from '../../context/NotificationContext';

interface ImportResult {
  success_count: number;
  error_count: number;
  errors: Array<{ row: number; admission_number: string; error: string }>;
}

export function StudentImportPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
        showNotification('Please select a CSV file', 'error');
        return;
      }
      setFile(selectedFile);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').filter((line) => line.trim());
      
      if (lines.length < 2) {
        showNotification('CSV file is empty or has no data rows', 'error');
        setIsUploading(false);
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const students: Record<string, string>[] = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map((v) => v.trim());
        const student: Record<string, string> = {};
        headers.forEach((header, index) => {
          student[header] = values[index] || '';
        });
        students.push(student);
      }

      const importResult = await bulkImportStudents(students as any);
      setResult(importResult);
      
      if (importResult.success_count > 0) {
        showNotification(`Successfully imported ${importResult.success_count} students`, 'success');
      }
    } catch (error) {
      showNotification('Failed to import students', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = `name,admission_number,class_id,section,date_of_birth,gender,parent_name,parent_email,parent_phone,address
John Doe,STU001,class_id_here,A,2010-05-15,male,Jane Doe,jane.doe@email.com,1234567890,123 Main St`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/students')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Bulk Import Students</h1>
            <p className="page-subtitle">Import multiple students from a CSV file</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="mb-6">
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Instructions</h3>
            <ol style={{ paddingLeft: 'var(--space-6)', color: 'var(--color-text-secondary)' }}>
              <li>Download the CSV template below</li>
              <li>Fill in student data (one student per row)</li>
              <li>Save the file as CSV format</li>
              <li>Upload the file here</li>
            </ol>
          </div>

          <button className="btn btn-secondary mb-6" onClick={downloadTemplate}>
            <Download size={16} />
            Download Template
          </button>

          <div
            className="upload-zone"
            style={{
              border: '2px dashed var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-8)',
              textAlign: 'center',
              backgroundColor: 'var(--color-gray-50)',
            }}
          >
            <FileText size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-4)' }} />
            <p style={{ marginBottom: 'var(--space-4)' }}>
              {file ? file.name : 'Select a CSV file to upload'}
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
              id="file-upload"
            />
            <label htmlFor="file-upload" className="btn btn-secondary">
              <Upload size={16} />
              Choose File
            </label>
          </div>

          {file && !result && (
            <div className="mt-6 flex justify-end">
              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={isUploading}
              >
                {isUploading ? 'Importing...' : 'Import Students'}
              </button>
            </div>
          )}

          {result && (
            <div className="mt-6">
              <div className="flex gap-4 mb-4">
                <div className="alert alert-success" style={{ flex: 1 }}>
                  <CheckCircle size={20} />
                  <div className="alert-content">
                    <strong>{result.success_count}</strong> students imported successfully
                  </div>
                </div>
                {result.error_count > 0 && (
                  <div className="alert alert-error" style={{ flex: 1 }}>
                    <AlertCircle size={20} />
                    <div className="alert-content">
                      <strong>{result.error_count}</strong> students failed to import
                    </div>
                  </div>
                )}
              </div>

              {result.errors.length > 0 && (
                <div className="card">
                  <div className="card-header">
                    <h4 className="card-title">Import Errors</h4>
                  </div>
                  <div className="card-body">
                    <ul style={{ paddingLeft: 'var(--space-4)' }}>
                      {result.errors.map((error, index) => (
                        <li key={index} style={{ color: 'var(--color-error-600)' }}>
                          Row {error.row}: {error.error}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <button
                  className="btn btn-primary"
                  onClick={() => navigate('/students')}
                >
                  Go to Students List
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
