import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, FileSpreadsheet, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../../api-client';
import { useToast } from '../../context/ToastContext';

interface ImportResult {
  success_count: number;
  failed_count: number;
  errors: Array<{ row?: number; message: string }>;
}

export default function StudentImportPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv') && !selectedFile.name.endsWith('.xlsx')) {
        showToast('error', 'Invalid File', 'Please upload a CSV or Excel file');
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
      const response = await api.bulkImportStudents(file);
      const importResult: ImportResult = {
        success_count: response.success_count,
        failed_count: response.failed_count,
        errors: response.errors.map((e, i) => ({ row: i + 1, message: e.message })),
      };
      setResult(importResult);
      if (response.success_count > 0) {
        showToast('success', 'Import Complete', `Successfully imported ${response.success_count} students`);
      }
    } catch (error) {
      showToast('error', 'Import Failed', 'Failed to import students. Please check the file format.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/students')}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Import Students</h1>
            <p className="page-subtitle">Bulk import students from CSV or Excel file</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Upload size={20} />
            Upload File
          </h3>
        </div>
        <div className="card-body">
          <div className="alert alert-info mb-6">
            <FileSpreadsheet size={20} />
            <div>
              <strong>File Format Requirements:</strong>
              <ul style={{ margin: 'var(--space-2) 0 0', paddingLeft: 'var(--space-4)' }}>
                <li>Supported formats: CSV, XLSX</li>
                <li>Required columns: admission_number, name, class_name, section_name</li>
                <li>Optional columns: roll_number, gender, dob, email, parent_name, parent_contact, address</li>
              </ul>
            </div>
          </div>

          <div className="upload-area">
            <input
              type="file"
              id="file-upload"
              accept=".csv,.xlsx"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <label htmlFor="file-upload" className="upload-label">
              <Upload size={48} />
              <p className="mt-2">Click to upload or drag and drop</p>
              <p className="text-sm text-muted">CSV or Excel files up to 10MB</p>
            </label>
          </div>

          {file && (
            <div className="selected-file mt-4">
              <FileSpreadsheet size={20} />
              <span>{file.name}</span>
              <span className="text-sm text-muted">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
          )}

          <div className="mt-6">
            <button
              className="btn btn-primary"
              onClick={handleUpload}
              disabled={!file || isUploading}
            >
              <Upload size={16} />
              {isUploading ? 'Uploading...' : 'Import Students'}
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div className="card" style={{ marginTop: 'var(--space-6)' }}>
          <div className="card-header">
            <h3 className="card-title">Import Results</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="result-card success">
                <CheckCircle size={24} />
                <div>
                  <span className="result-value">{result.success_count}</span>
                  <span className="result-label">Successfully Imported</span>
                </div>
              </div>
              <div className="result-card danger">
                <AlertCircle size={24} />
                <div>
                  <span className="result-value">{result.failed_count}</span>
                  <span className="result-label">Failed</span>
                </div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div>
                <h4 className="mb-2">Errors:</h4>
                <div className="error-list">
                  {result.errors.map((error, index) => (
                    <div key={index} className="error-item">
                      {error.row && <span className="error-row">Row {error.row}:</span>}
                      <span className="error-message">{error.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <button className="btn btn-primary" onClick={() => navigate('/students')}>
                Go to Students List
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
