import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_leave_balances, update_leave_balance } from '../api-client';
import type { LeaveBalance, LeaveBalanceListParams, UpdateLeaveBalance } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function LeaveBalancesPage() {
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LeaveBalanceListParams>({});
  const [departments, setDepartments] = useState<string[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<LeaveBalance | null>(null);
  const [editForm, setEditForm] = useState<UpdateLeaveBalance | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadBalances();
  }, [filters]);

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadBalances = async () => {
    try {
      setLoading(true);
      const response = await get_leave_balances(filters);
      setBalances(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await get_leave_balances({ page_size: 100 });
      const uniqueDepts = [...new Set(response.items.map(bal => bal.employee_department).filter(Boolean))].sort();
      setDepartments(uniqueDepts as string[]);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBalance || !editForm) return;
    try {
      const updatedBalance = await update_leave_balance(selectedBalance.employee_id, editForm);
      setBalances(balances.map(bal => bal.employee_id === updatedBalance.employee_id ? updatedBalance : bal));
      setShowEditModal(false);
      setSelectedBalance(null);
      setEditForm(null);
      setToast('Leave balance updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (balance: LeaveBalance) => {
    setSelectedBalance(balance);
    setEditForm({
      annual_opening: balance.annual_opening,
      annual_accrued_ytd: balance.annual_accrued_ytd,
      annual_used_ytd: balance.annual_used_ytd,
      sick_opening: balance.sick_opening,
      sick_accrued_ytd: balance.sick_accrued_ytd,
      sick_used_ytd: balance.sick_used_ytd,
      unpaid_used_ytd: balance.unpaid_used_ytd,
    });
    setShowEditModal(true);
  };

  const handleEmployeeClick = (balance: LeaveBalance) => {
    navigate(`/employees/${balance.employee_id}`);
  };

  const columns: Column<LeaveBalance>[] = [
    { 
      key: 'employee_name', 
      header: 'Employee',
      render: (value, balance) => (
        <button 
          className="btn btn-sm btn-secondary" 
          onClick={() => handleEmployeeClick(balance)}
        >
          {String(value) || 'Unknown'}
        </button>
      ),
    },
    { key: 'employee_department', header: 'Department' },
    { 
      key: 'annual_available', 
      header: 'Annual Available',
      render: (value) => (
        <span className={Number(value) < 0 ? 'text-negative' : ''}>
          {String(value)}
        </span>
      ),
    },
    { 
      key: 'sick_available', 
      header: 'Sick Available',
      render: (value) => (
        <span className={Number(value) < 0 ? 'text-negative' : ''}>
          {String(value)}
        </span>
      ),
    },
    { 
      key: 'annual_provisional_hold', 
      header: 'Annual Hold',
      render: (value) => (
        <span className={Number(value) > 0 ? 'text-negative' : ''}>
          {String(value)}
        </span>
      ),
    },
    { 
      key: 'sick_provisional_hold', 
      header: 'Sick Hold',
      render: (value) => (
        <span className={Number(value) > 0 ? 'text-negative' : ''}>
          {String(value)}
        </span>
      ),
    },
    { key: 'last_updated', header: 'Last Updated' },
    {
      key: 'employee_id',
      header: 'Actions',
      render: (_, balance) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(balance)}
          >
            Edit Balance
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Balances</h1>
        <p className="page-subtitle">HR view of all employee leave balances</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Department</label>
          <select
            className="form-select"
            value={filters.department || ''}
            onChange={(e) => setFilters({ ...filters, department: e.target.value || undefined })}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Employee ID</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by employee ID..."
            value={filters.employee_id || ''}
            onChange={(e) => setFilters({ ...filters, employee_id: e.target.value || undefined })}
          />
        </div>
      </div>

      <DataTable
        data={balances}
        columns={columns}
        loading={loading}
        emptyMessage="No leave balances found"
      />

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Leave Balance</h3>
            </div>
            <form onSubmit={handleEditBalance}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Annual Opening</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.annual_opening || ''}
                      onChange={(e) => setEditForm({ ...editForm, annual_opening: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Annual Accrued YTD</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.annual_accrued_ytd || ''}
                      onChange={(e) => setEditForm({ ...editForm, annual_accrued_ytd: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Annual Used YTD</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.annual_used_ytd || ''}
                      onChange={(e) => setEditForm({ ...editForm, annual_used_ytd: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sick Opening</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.sick_opening || ''}
                      onChange={(e) => setEditForm({ ...editForm, sick_opening: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sick Accrued YTD</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.sick_accrued_ytd || ''}
                      onChange={(e) => setEditForm({ ...editForm, sick_accrued_ytd: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sick Used YTD</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.sick_used_ytd || ''}
                      onChange={(e) => setEditForm({ ...editForm, sick_used_ytd: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unpaid Used YTD</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      value={editForm.unpaid_used_ytd || ''}
                      onChange={(e) => setEditForm({ ...editForm, unpaid_used_ytd: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Balance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}