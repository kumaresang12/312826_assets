import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import type { LeaveType, LeaveTypeCreate, LeaveTypeUpdate, Holiday, HolidayCreate, GenderApplicability } from '../types';
import {
  getLeaveTypes,
  createLeaveType,
  updateLeaveType,
  deleteLeaveType,
  getHolidays,
  createHoliday,
  deleteHoliday,
} from '../api-client';

type TabType = 'leave-types' | 'holidays';

export function LeavePoliciesPage() {
  const [activeTab, setActiveTab] = useState<TabType>('leave-types');
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Leave Type Modal State
  const [showLeaveTypeModal, setShowLeaveTypeModal] = useState(false);
  const [editingLeaveType, setEditingLeaveType] = useState<LeaveType | null>(null);
  const [leaveTypeForm, setLeaveTypeForm] = useState<LeaveTypeCreate>({
    name: '',
    description: '',
    default_entitlement: 0,
    is_active: true,
    is_paid: true,
    requires_attachment: false,
    max_consecutive_days: undefined,
    min_notice_days: 0,
    gender_applicability: 'all',
    carry_forward_max: 0,
    carry_forward_expiry_months: 0,
  });
  
  // Holiday Modal State
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [holidayForm, setHolidayForm] = useState<HolidayCreate>({
    name: '',
    date: '',
    description: '',
    is_recurring: false,
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [leaveTypesData, holidaysData] = await Promise.all([
        getLeaveTypes(),
        getHolidays(),
      ]);
      setLeaveTypes(leaveTypesData);
      setHolidays(holidaysData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Leave Type handlers
  const handleOpenLeaveTypeModal = (leaveType?: LeaveType) => {
    if (leaveType) {
      setEditingLeaveType(leaveType);
      setLeaveTypeForm({
        name: leaveType.name,
        description: leaveType.description || '',
        default_entitlement: leaveType.default_entitlement,
        is_active: leaveType.is_active,
        is_paid: leaveType.is_paid,
        requires_attachment: leaveType.requires_attachment,
        max_consecutive_days: leaveType.max_consecutive_days || undefined,
        min_notice_days: leaveType.min_notice_days,
        gender_applicability: leaveType.gender_applicability,
        carry_forward_max: leaveType.carry_forward_max,
        carry_forward_expiry_months: leaveType.carry_forward_expiry_months,
      });
    } else {
      setEditingLeaveType(null);
      setLeaveTypeForm({
        name: '',
        description: '',
        default_entitlement: 0,
        is_active: true,
        is_paid: true,
        requires_attachment: false,
        max_consecutive_days: undefined,
        min_notice_days: 0,
        gender_applicability: 'all',
        carry_forward_max: 0,
        carry_forward_expiry_months: 0,
      });
    }
    setErrors({});
    setShowLeaveTypeModal(true);
  };

  const handleSaveLeaveType = async () => {
    const newErrors: Record<string, string> = {};
    if (!leaveTypeForm.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (leaveTypeForm.default_entitlement < 0) {
      newErrors.default_entitlement = 'Entitlement must be 0 or greater';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingLeaveType) {
        const updateData: LeaveTypeUpdate = { ...leaveTypeForm };
        const updated = await updateLeaveType(editingLeaveType.id, updateData);
        setLeaveTypes((prev) =>
          prev.map((lt) => (lt.id === editingLeaveType.id ? updated : lt))
        );
      } else {
        const created = await createLeaveType(leaveTypeForm);
        setLeaveTypes((prev) => [...prev, created]);
      }
      setShowLeaveTypeModal(false);
    } catch (error) {
      console.error('Failed to save leave type:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLeaveType = async (leaveType: LeaveType) => {
    if (!confirm(`Are you sure you want to delete "${leaveType.name}"?`)) {
      return;
    }

    try {
      await deleteLeaveType(leaveType.id);
      setLeaveTypes((prev) => prev.filter((lt) => lt.id !== leaveType.id));
    } catch (error) {
      console.error('Failed to delete leave type:', error);
    }
  };

  const handleToggleLeaveTypeActive = async (leaveType: LeaveType) => {
    try {
      const updated = await updateLeaveType(leaveType.id, {
        is_active: !leaveType.is_active,
      });
      setLeaveTypes((prev) =>
        prev.map((lt) => (lt.id === leaveType.id ? updated : lt))
      );
    } catch (error) {
      console.error('Failed to toggle leave type:', error);
    }
  };

  // Holiday handlers
  const handleOpenHolidayModal = () => {
    setHolidayForm({
      name: '',
      date: '',
      description: '',
      is_recurring: false,
    });
    setErrors({});
    setShowHolidayModal(true);
  };

  const handleSaveHoliday = async () => {
    const newErrors: Record<string, string> = {};
    if (!holidayForm.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (!holidayForm.date) {
      newErrors.date = 'Date is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createHoliday(holidayForm);
      setHolidays((prev) => [...prev, created].sort((a, b) => a.date.localeCompare(b.date)));
      setShowHolidayModal(false);
    } catch (error) {
      console.error('Failed to save holiday:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteHoliday = async (holiday: Holiday) => {
    if (!confirm(`Are you sure you want to delete "${holiday.name}"?`)) {
      return;
    }

    try {
      await deleteHoliday(holiday.id);
      setHolidays((prev) => prev.filter((h) => h.id !== holiday.id));
    } catch (error) {
      console.error('Failed to delete holiday:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Filtering
  const filteredLeaveTypes = leaveTypes.filter((lt) =>
    lt.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredHolidays = holidays.filter((h) =>
    h.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        {/* Tabs */}
        <div className="tabs" style={{ padding: '0 16px' }}>
          <button
            className={`tab ${activeTab === 'leave-types' ? 'active' : ''}`}
            onClick={() => setActiveTab('leave-types')}
          >
            Leave Types ({leaveTypes.length})
          </button>
          <button
            className={`tab ${activeTab === 'holidays' ? 'active' : ''}`}
            onClick={() => setActiveTab('holidays')}
          >
            Company Holidays ({holidays.length})
          </button>
        </div>

        {/* Toolbar */}
        <div className="card-body" style={{ borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div className="search-input-wrapper" style={{ minWidth: '250px', flex: 1, maxWidth: '400px' }}>
              <Search size={20} className="search-icon" />
              <input
                type="text"
                className="form-input search-input"
                placeholder={`Search ${activeTab === 'leave-types' ? 'leave types' : 'holidays'}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={() =>
                activeTab === 'leave-types'
                  ? handleOpenLeaveTypeModal()
                  : handleOpenHolidayModal()
              }
            >
              <Plus size={20} />
              Add {activeTab === 'leave-types' ? 'Leave Type' : 'Holiday'}
            </button>
          </div>
        </div>

        {/* Leave Types Table */}
        {activeTab === 'leave-types' && (
          <>
            {filteredLeaveTypes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <AlertCircle size={32} />
                </div>
                <h3 className="empty-state-title">No leave types found</h3>
                <p className="empty-state-description">
                  Create your first leave type to get started.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Entitlement</th>
                      <th>Max Consecutive</th>
                      <th>Notice Days</th>
                      <th>Carry Forward</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLeaveTypes.map((leaveType) => (
                      <tr key={leaveType.id}>
                        <td>
                          <div>
                            <div style={{ fontWeight: 500 }}>{leaveType.name}</div>
                            {leaveType.description && (
                              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                                {leaveType.description}
                              </div>
                            )}
                          </div>
                        </td>
                        <td>{leaveType.default_entitlement} days</td>
                        <td>{leaveType.max_consecutive_days || '-'}</td>
                        <td>{leaveType.min_notice_days}</td>
                        <td>
                          {leaveType.carry_forward_max > 0
                            ? `${leaveType.carry_forward_max} days`
                            : 'None'}
                        </td>
                        <td>
                          <button
                            className={`badge ${leaveType.is_active ? 'badge-active' : 'badge-inactive'}`}
                            onClick={() => handleToggleLeaveTypeActive(leaveType)}
                            style={{ cursor: 'pointer', border: 'none' }}
                          >
                            {leaveType.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleOpenLeaveTypeModal(leaveType)}
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDeleteLeaveType(leaveType)}
                              style={{ color: 'var(--color-error-500)' }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Holidays Table */}
        {activeTab === 'holidays' && (
          <>
            {filteredHolidays.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Calendar size={32} />
                </div>
                <h3 className="empty-state-title">No holidays found</h3>
                <p className="empty-state-description">
                  Add company holidays to exclude them from leave calculations.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Recurring</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHolidays.map((holiday) => (
                      <tr key={holiday.id}>
                        <td style={{ fontWeight: 500 }}>{holiday.name}</td>
                        <td>{formatDate(holiday.date)}</td>
                        <td>{holiday.description || '-'}</td>
                        <td>
                          <span className={`badge ${holiday.is_recurring ? 'badge-active' : 'badge-inactive'}`}>
                            {holiday.is_recurring ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteHoliday(holiday)}
                            style={{ color: 'var(--color-error-500)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Leave Type Modal */}
      {showLeaveTypeModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingLeaveType ? 'Edit Leave Type' : 'Add Leave Type'}
              </h3>
              <button className="modal-close" onClick={() => setShowLeaveTypeModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-label-required">Name</label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  value={leaveTypeForm.name}
                  onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Annual Leave"
                />
                {errors.name && (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={leaveTypeForm.description}
                  onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Brief description of this leave type"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label form-label-required">Default Entitlement (days)</label>
                  <input
                    type="number"
                    className={`form-input ${errors.default_entitlement ? 'error' : ''}`}
                    value={leaveTypeForm.default_entitlement}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, default_entitlement: parseInt(e.target.value) || 0 }))}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Max Consecutive Days</label>
                  <input
                    type="number"
                    className="form-input"
                    value={leaveTypeForm.max_consecutive_days || ''}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, max_consecutive_days: e.target.value ? parseInt(e.target.value) : undefined }))}
                    min="1"
                    placeholder="No limit"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Min Notice Days</label>
                  <input
                    type="number"
                    className="form-input"
                    value={leaveTypeForm.min_notice_days}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, min_notice_days: parseInt(e.target.value) || 0 }))}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Gender Applicability</label>
                  <select
                    className="form-input form-select"
                    value={leaveTypeForm.gender_applicability}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, gender_applicability: e.target.value as GenderApplicability }))}
                  >
                    <option value="all">All</option>
                    <option value="male">Male Only</option>
                    <option value="female">Female Only</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Carry Forward Max (days)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={leaveTypeForm.carry_forward_max}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, carry_forward_max: parseInt(e.target.value) || 0 }))}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Carry Forward Expiry (months)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={leaveTypeForm.carry_forward_expiry_months}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, carry_forward_expiry_months: parseInt(e.target.value) || 0 }))}
                    min="0"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={leaveTypeForm.is_active}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  />
                  Active
                </label>
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={leaveTypeForm.is_paid}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, is_paid: e.target.checked }))}
                  />
                  Paid Leave
                </label>
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={leaveTypeForm.requires_attachment}
                    onChange={(e) => setLeaveTypeForm((prev) => ({ ...prev, requires_attachment: e.target.checked }))}
                  />
                  Requires Attachment
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowLeaveTypeModal(false)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveLeaveType}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" />
                    Saving...
                  </>
                ) : (
                  'Save Leave Type'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Holiday Modal */}
      {showHolidayModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add Holiday</h3>
              <button className="modal-close" onClick={() => setShowHolidayModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-label-required">Name</label>
                <input
                  type="text"
                  className={`form-input ${errors.name ? 'error' : ''}`}
                  value={holidayForm.name}
                  onChange={(e) => setHolidayForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Independence Day"
                />
                {errors.name && (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label form-label-required">Date</label>
                <input
                  type="date"
                  className={`form-input ${errors.date ? 'error' : ''}`}
                  value={holidayForm.date}
                  onChange={(e) => setHolidayForm((prev) => ({ ...prev, date: e.target.value }))}
                />
                {errors.date && (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    {errors.date}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={holidayForm.description}
                  onChange={(e) => setHolidayForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description"
                />
              </div>

              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={holidayForm.is_recurring}
                  onChange={(e) => setHolidayForm((prev) => ({ ...prev, is_recurring: e.target.checked }))}
                />
                Recurring (repeats every year)
              </label>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowHolidayModal(false)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveHoliday}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" />
                    Saving...
                  </>
                ) : (
                  'Add Holiday'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
