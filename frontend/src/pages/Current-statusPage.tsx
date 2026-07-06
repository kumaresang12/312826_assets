import React, { useState, useEffect } from 'react';
import { get_current_status } from '../api-client';
import type { CurrentStatusResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CurrentStatusPage() {
  const [currentStudents, setCurrentStudents] = useState<CurrentStatusResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCurrentStatus = async () => {
    try {
      setLoading(true);
      const data = await get_current_status();
      setCurrentStudents(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentStatus();
    
    // Refresh every 30 seconds
    const interval = setInterval(loadCurrentStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const columns: Column<CurrentStatusResponse>[] = [
    {
      key: 'student',
      header: 'Student ID',
      render: (_, row) => row.student.student_id
    },
    {
      key: 'student',
      header: 'Student Name',
      render: (_, row) => `${row.student.first_name} ${row.student.last_name}`
    },
    {
      key: 'student',
      header: 'Email',
      render: (_, row) => row.student.email
    },
    {
      key: 'checkin_time',
      header: 'Check-in Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'duration_minutes',
      header: 'Duration (minutes)'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currently Checked In</h1>
        <p className="page-subtitle">Students currently in the system</p>
      </div>

      <div className="actions-bar">
        <div></div>
        <button 
          className="btn btn-secondary"
          onClick={loadCurrentStatus}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading current status...</div>
      ) : error ? (
        <div className="card"><p>Error: {error}</p></div>
      ) : currentStudents.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p>No students currently checked in</p>
          </div>
        </div>
      ) : (
        <DataTable data={currentStudents} columns={columns} />
      )}
    </div>
  );
}