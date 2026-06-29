import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_records, bulk_attendance_actions, get_classes } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AttendanceRecordResponse, BulkAttendanceRequest, ClassResponse } from '../types';
import { BULK_ACTION_OPTIONS } from '../types';

export default function BulkActionsPage() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedRecords, setSelectedRecords] = useState<string[]>([]);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [recordsResponse, classesResponse] = await Promise.all([
        get_attendance_records(),
        get_classes()
      ]);
      setRecords(recordsResponse.items);
      setClasses(classesResponse.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleBulkAction = async (action: string) => {
    if (selectedRecords.length === 0) {
      setToast('Please select at least one record');
      return;
    }

    try {
      setProcessing(action);
      let successCount = 0;
      
      for (const recordId of selectedRecords) {
        try {
          await bulk_attendance_actions({
            record_id: recordId,
            action: action as any
          });
          successCount++;
        } catch (err) {
          console.error(`Failed to process record ${recordId}:`, err);
        }
      }

      setToast(`Bulk action completed: ${successCount}/${selectedRecords.length} records processed`);
      setSelectedRecords([]);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const toggleRecordSelection = (recordId: string) => {
    setSelectedRecords(prev =>
      prev.includes(recordId)
        ? prev.filter(id => id !== recordId)
        : [...prev, recordId]
    );
  };

  const toggleSelectAll = () => {
    setSelectedRecords(prev =>
      prev.length === records.length ? [] : records.map(r => r.id)
    );
  };

  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.id === classId);
    return cls ? cls.name : 'Unknown Class';
  };

  const columns: Column<AttendanceRecordResponse>[] = [
    {
      key: 'id' as keyof AttendanceRecordResponse,
      header: 'Select All',
      render: (_, row) => (
        <input
          type="checkbox"
          checked={selectedRecords.includes(row.id)}
          onChange={() => toggleRecordSelection(row.id)}
        />
      )
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'class_id',
      header: 'Class',
      render: (value) => getClassName(String(value))
    },
    {
      key: 'attendance_details',
      header: 'Students',
      render: (value) => Array.isArray(value) ? value.length : 0
    },
    {
      key: 'submitted',
      header: 'Status',
      render: (value) => (
        <span className={`pill ${value ? 'pill-present' : 'pill-not-marked'}`}>
          {value ? 'Submitted' : 'Draft'}
        </span>
      )
    },
    {
      key: 'id' as keyof AttendanceRecordResponse,
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/attendance/records/${row.id}`)}
          >
            View
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Attendance Actions</h1>
        <p className="page-subtitle">Perform bulk operations on attendance records</p>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3>Bulk Actions</h3>
          <span className="pill pill-primary">
            {selectedRecords.length} selected
          </span>
          <input
            type="checkbox"
            checked={selectedRecords.length === records.length && records.length > 0}
            onChange={toggleSelectAll}
            style={{ marginLeft: '1rem' }}
          />
          <label style={{ marginLeft: '0.5rem' }}>Select All</label>
        </div>
        <div className="card-content">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {BULK_ACTION_OPTIONS.map(action => (
              <button
                key={action}
                className={`btn ${action.includes('present') ? 'btn-success' : 
                  action.includes('absent') ? 'btn-error' : 
                  action.includes('clear') ? 'btn-secondary' : 'btn-warning'}`}
                onClick={() => handleBulkAction(action)}
                disabled={processing !== null || selectedRecords.length === 0}
              >
                {processing === action ? 'Processing...' : action.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          Error: {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <DataTable
        data={records}
        columns={columns}
        loading={loading}
        emptyMessage="No attendance records found"
      />
    </div>
  );
}