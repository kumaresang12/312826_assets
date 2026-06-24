import { useState, useEffect } from 'react';
import { list_departments } from '../api-client';
import type { DepartmentResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadDepartments();
  }, []);
  const loadDepartments = async () => {
    setLoading(true);
    try {
      const data = await list_departments();
      setDepartments(data.departments);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const columns: Column<DepartmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'code', header: 'Code' },
    { key: 'description', header: 'Description', render: (v) => String(v || '-') }
  ];
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="card">
        <div className="card-body text-center">
          <p style={{ color: 'var(--color-danger)' }}>{error}</p>
          <button className="btn btn-secondary mt-1" onClick={loadDepartments}>Try Again</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Departments</h1>
      </div>
      <div className="card">
        <DataTable<DepartmentResponse> data={departments} columns={columns} keyField="id" />
      </div>
    </>
  );
}