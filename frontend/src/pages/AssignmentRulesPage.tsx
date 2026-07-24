import { useState, useEffect } from 'react'
import { get_assignment_rules, create_assignment_rule, update_assignment_rule, delete_assignment_rule, get_training_courses } from '../api-client'
import DataTable from '../components/DataTable'
import type { AssignmentRuleResponse, AssignmentRuleRequest, AssignmentRuleListParams, TrainingCourseResponse } from '../types'
import { RULE_STATUS_OPTIONS, RECURRENCE_OPTIONS } from '../types'

export default function AssignmentRulesPage() {
  const [rules, setRules] = useState<AssignmentRuleResponse[]>([])
  const [courses, setCourses] = useState<TrainingCourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AssignmentRuleListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingRule, setEditingRule] = useState<AssignmentRuleResponse | null>(null)
  const [form, setForm] = useState<AssignmentRuleRequest>({
    name: '',
    course_id: '',
    conditions: { operator: "AND", conditions: [] },
    due_date_offset_days: 30,
    recurrence: 'ONCE',
    priority: 50,
    status: 'ACTIVE'
  })
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null)

  const loadData = async (params: AssignmentRuleListParams) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_assignment_rules(params)
      setRules(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCourses = async () => {
    try {
      const response = await get_training_courses()
      setCourses(response.items)
    } catch (e) {
      console.error('Failed to load courses:', e)
    }
  }

  useEffect(() => {
    loadData(filters)
    loadCourses()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRule = await create_assignment_rule(form)
      setRules([...rules, newRule])
      setShowCreateModal(false)
      setForm({
        name: '',
        course_id: '',
        conditions: { operator: "AND", conditions: [] },
        due_date_offset_days: 30,
        recurrence: 'ONCE',
        priority: 50,
        status: 'ACTIVE'
      })
      setToast('Assignment rule created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (rule: AssignmentRuleResponse) => {
    setEditingRule(rule)
    setForm({
      name: rule.name,
      description: rule.description,
      course_id: rule.course_id,
      conditions: rule.conditions,
      due_date_offset_days: rule.due_date_offset_days,
      recurrence: rule.recurrence,
      priority: rule.priority,
      status: rule.status
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRule) return
    try {
      const updatedRule = await update_assignment_rule(editingRule.id, form)
      setRules(rules.map(rule => rule.id === editingRule.id ? updatedRule : rule))
      setEditingRule(null)
      setToast('Assignment rule updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this assignment rule?')) return
    try {
      await delete_assignment_rule(id)
      setRules(rules.filter(rule => rule.id !== id))
      setToast('Assignment rule deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusUpdate = async (rule: AssignmentRuleResponse, newStatus: string) => {
    try {
      const updatedRule = await update_assignment_rule(rule.id, {
        ...rule,
        status: newStatus as any
      })
      setRules(rules.map(r => r.id === rule.id ? updatedRule : r))
      setStatusDropdown(null)
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleRefresh = () => {
    loadData(filters)
  }

  const getCourseName = (courseId: string) => {
    const course = courses.find(c => c.id === courseId)
    return course ? course.name : courseId
  }

  const columns = [
    {
      key: 'name' as keyof AssignmentRuleResponse,
      header: 'Name'
    },
    {
      key: 'course_id' as keyof AssignmentRuleResponse,
      header: 'Course',
      render: (value: AssignmentRuleResponse[keyof AssignmentRuleResponse]) => getCourseName(String(value))
    },
    {
      key: 'priority' as keyof AssignmentRuleResponse,
      header: 'Priority'
    },
    {
      key: 'recurrence' as keyof AssignmentRuleResponse,
      header: 'Recurrence'
    },
    {
      key: 'status' as keyof AssignmentRuleResponse,
      header: 'Status',
      render: (value: AssignmentRuleResponse[keyof AssignmentRuleResponse], row: AssignmentRuleResponse) => (
        <div className="actions-dropdown">
          <span
            className={`pill pill-${String(value).toLowerCase()}`}
            onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}
          >
            {String(value)}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-content">
              {RULE_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusUpdate(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id' as keyof AssignmentRuleResponse,
      header: 'Actions',
      render: (value: AssignmentRuleResponse[keyof AssignmentRuleResponse], row: AssignmentRuleResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Rule Filters</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Rule
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Course</label>
              <select
                className="select"
                value={filters.course_id || ''}
                onChange={e => setFilters({ ...filters, course_id: e.target.value || undefined })}
              >
                <option value="">All Courses</option>
                {courses.map(course => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All Statuses</option>
                {RULE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Assignment Rules</h2>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading rules...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={rules} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Assignment Rule</h3>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="input"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value || undefined })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="select"
                  required
                  value={form.course_id}
                  onChange={e => setForm({ ...form, course_id: e.target.value })}
                >
                  <option value="">Select Course</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Conditions (JSON) *</label>
                <textarea
                  className="input"
                  required
                  value={JSON.stringify(form.conditions, null, 2)}
                  onChange={e => {
                    try {
                      setForm({ ...form, conditions: JSON.parse(e.target.value) })
                    } catch {}
                  }}
                  rows={5}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date Offset (days) *</label>
                <input
                  type="number"
                  className="input"
                  required
                  min="1"
                  value={form.due_date_offset_days}
                  onChange={e => setForm({ ...form, due_date_offset_days: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Recurrence *</label>
                <select
                  className="select"
                  required
                  value={form.recurrence}
                  onChange={e => setForm({ ...form, recurrence: e.target.value as any })}
                >
                  {RECURRENCE_OPTIONS.map(recurrence => (
                    <option key={recurrence} value={recurrence}>{recurrence}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <input
                  type="number"
                  className="input"
                  required
                  min="1"
                  max="100"
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {RULE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingRule && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Assignment Rule</h3>
              <button className="close-btn" onClick={() => setEditingRule(null)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="input"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value || undefined })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="select"
                  required
                  value={form.course_id}
                  onChange={e => setForm({ ...form, course_id: e.target.value })}
                >
                  <option value="">Select Course</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Conditions (JSON) *</label>
                <textarea
                  className="input"
                  required
                  value={JSON.stringify(form.conditions, null, 2)}
                  onChange={e => {
                    try {
                      setForm({ ...form, conditions: JSON.parse(e.target.value) })
                    } catch {}
                  }}
                  rows={5}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date Offset (days) *</label>
                <input
                  type="number"
                  className="input"
                  required
                  min="1"
                  value={form.due_date_offset_days}
                  onChange={e => setForm({ ...form, due_date_offset_days: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Recurrence *</label>
                <select
                  className="select"
                  required
                  value={form.recurrence}
                  onChange={e => setForm({ ...form, recurrence: e.target.value as any })}
                >
                  {RECURRENCE_OPTIONS.map(recurrence => (
                    <option key={recurrence} value={recurrence}>{recurrence}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <input
                  type="number"
                  className="input"
                  required
                  min="1"
                  max="100"
                  value={form.priority}
                  onChange={e => setForm({ ...form, priority: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {RULE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingRule(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}