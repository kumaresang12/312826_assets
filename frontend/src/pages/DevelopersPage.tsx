import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type {
  DeveloperResponse,
  DeveloperListParams,
  CreateDeveloperInput,
  UpdateDeveloperInput,
  Skill,
  ProjectResponse
} from '../types'
import { SKILL_OPTIONS } from '../types'
import {
  get_developers,
  create_developer,
  update_developer,
  delete_developer,
  get_projects
} from '../api-client'

interface MultiSelectProps {
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
}

function MultiSelect({ options, value, onChange, placeholder = 'Select...' }: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false)

  const toggleOption = (option: string) => {
    const newValue = value.includes(option)
      ? value.filter(v => v !== option)
      : [...value, option]
    onChange(newValue)
  }

  const removeOption = (option: string) => {
    onChange(value.filter(v => v !== option))
  }

  return (
    <div className="multiselect">
      <div className="multiselect-display" onClick={() => setIsOpen(!isOpen)}>
        {value.length === 0 ? (
          <span style={{ color: '#9ca3af' }}>{placeholder}</span>
        ) : (
          <div className="selected-tags">
            {value.map(v => (
              <span key={v} className="selected-tag">
                {v}
                <button type="button" onClick={(e) => {
                  e.stopPropagation()
                  removeOption(v)
                }}>×</button>
              </span>
            ))}
          </div>
        )}
      </div>
      {isOpen && (
        <div className="multiselect-dropdown">
          {options.map(option => (
            <div
              key={option}
              className="multiselect-option"
              onClick={() => toggleOption(option)}
            >
              <input
                type="checkbox"
                checked={value.includes(option)}
                readOnly
              />
              {option}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function DevelopersPage() {
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DeveloperListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingDeveloper, setEditingDeveloper] = useState<DeveloperResponse | null>(null)
  const [form, setForm] = useState<CreateDeveloperInput>({
    name: '',
    email: '',
    skills: [],
    available: true
  })
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: DeveloperListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_developers(params)
      setDevelopers(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadProjects = async () => {
    try {
      const response = await get_projects()
      setProjects(response.projects)
    } catch (err) {
      console.error('Failed to load projects:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DeveloperListParams, value: string | string[] | boolean) => {
    if (key === 'search' && typeof value === 'string') {
      if (debounce) clearTimeout(debounce)
      const timer = setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value || undefined }))
      }, 300)
      setDebounce(timer)
    } else {
      setFilters(prev => ({ 
        ...prev, 
        [key]: value === '' || (Array.isArray(value) && value.length === 0) ? undefined : value 
      }))
    }
  }

  const handleCreate = async () => {
    try {
      const newDeveloper = await create_developer(form)
      setDevelopers(prev => [newDeveloper, ...prev])
      setShowModal(false)
      setForm({
        name: '',
        email: '',
        skills: [],
        available: true
      })
      setToast('Developer created successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleEdit = (developer: DeveloperResponse) => {
    setEditingDeveloper(developer)
    setForm({
      name: developer.name,
      email: developer.email,
      skills: developer.skills,
      hourly_rate: developer.hourly_rate || undefined,
      available: developer.available,
      current_project_id: developer.current_project_id || undefined
    })
    setShowModal(true)
  }

  const handleUpdate = async () => {
    if (!editingDeveloper) return
    try {
      const updated = await update_developer(editingDeveloper.id, form)
      setDevelopers(prev => prev.map(d => d.id === updated.id ? updated : d))
      setShowModal(false)
      setEditingDeveloper(null)
      setToast('Developer updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this developer?')) return
    try {
      await delete_developer(id)
      setDevelopers(prev => prev.filter(d => d.id !== id))
      setToast('Developer deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleQuickAvailabilityToggle = async (developer: DeveloperResponse) => {
    try {
      const updateData: UpdateDeveloperInput = {
        name: developer.name,
        email: developer.email,
        skills: developer.skills,
        hourly_rate: developer.hourly_rate || undefined,
        available: !developer.available,
        current_project_id: developer.current_project_id || undefined
      }
      const updated = await update_developer(developer.id, updateData)
      setDevelopers(prev => prev.map(d => d.id === updated.id ? updated : d))
      setToast('Availability updated successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const columns: Column<DeveloperResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'skills',
      header: 'Skills',
      render: (value) => (
        <div>
          {(value as Skill[]).map(skill => (
            <span key={skill} className={`skill-chip skill-${skill}`}>
              {skill}
            </span>
          ))}
        </div>
      )
    },
    {
      key: 'available',
      header: 'Available',
      render: (value, row) => (
        <button
          className="btn-icon"
          onClick={() => handleQuickAvailabilityToggle(row)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <span className={`availability-dot availability-${value ? 'available' : 'unavailable'}`} />
          {value ? 'Available' : 'Unavailable'}
        </button>
      )
    },
    { key: 'active_tasks_count', header: 'Active Tasks' },
    { key: 'current_project_name', header: 'Current Project' },
    {
      key: 'hourly_rate',
      header: 'Rate',
      render: (value) => value ? `$${value}/hr` : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Developers</h1>
        <button className="btn btn-primary" onClick={() => {
          setEditingDeveloper(null)
          setForm({
            name: '',
            email: '',
            skills: [],
            available: true
          })
          setShowModal(true)
        }}>
          + Add Developer
        </button>
      </div>

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search developers..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Skills</label>
          <MultiSelect
            options={SKILL_OPTIONS}
            value={Array.isArray(filters.skill) ? filters.skill : []}
            onChange={(value) => handleFilterChange('skill', value.length > 0 ? value : [])}
            placeholder="Select skills..."
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Available</label>
          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={filters.available === true}
              onChange={(e) => handleFilterChange('available', e.target.checked ? true : undefined)}
            />
            Available only
          </label>
        </div>
      </div>

      <DataTable
        data={developers}
        columns={columns}
        loading={loading}
        emptyMessage="No developers found. Add your first developer to get started."
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingDeveloper ? 'Edit Developer' : 'Create Developer'}
              </h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Skills *</label>
                {SKILL_OPTIONS.map(skill => (
                  <label key={skill} className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={form.skills.includes(skill)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setForm(prev => ({ ...prev, skills: [...prev.skills, skill] }))
                        } else {
                          setForm(prev => ({ ...prev, skills: prev.skills.filter(s => s !== skill) }))
                        }
                      }}
                    />
                    {skill}
                  </label>
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">Hourly Rate</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={form.hourly_rate || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, hourly_rate: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => setForm(prev => ({ ...prev, available: e.target.checked }))}
                  />
                  Available
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Current Project</label>
                <select
                  className="form-select"
                  value={form.current_project_id || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, current_project_id: e.target.value || undefined }))}
                >
                  <option value="">No Project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingDeveloper ? handleUpdate : handleCreate}
                disabled={!form.name || !form.email || form.skills.length === 0}
              >
                {editingDeveloper ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DevelopersPage