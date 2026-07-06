import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_gdpr_consents, update_gdpr_consent } from '../api-client'
import type { GdprConsentResponse, GdprConsentListParams } from '../types'
import { CONSENT_TYPE_OPTIONS, CONSENT_STATUS_OPTIONS } from '../types'

export default function ConsentsPage() {
  const [consents, setConsents] = useState<GdprConsentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  const [showConsentTypes, setShowConsentTypes] = useState(false)

  const [filters, setFilters] = useState<GdprConsentListParams>({
    page: 1,
    page_size: 20
  })

  const [selectedConsentTypes, setSelectedConsentTypes] = useState<string[]>([])

  const loadConsents = async (params: GdprConsentListParams = filters) => {
    setLoading(true)
    try {
      const response = await get_gdpr_consents(params)
      setConsents(response.consents)
      setTotalPages(response.total_pages)
      setTotal(response.total)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConsents()
  }, [])

  const handleFilterChange = (key: keyof GdprConsentListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    loadConsents(newFilters)
  }

  const handleConsentTypeChange = (consentType: string, checked: boolean) => {
    let newSelected: string[]
    if (checked) {
      newSelected = [...selectedConsentTypes, consentType]
    } else {
      newSelected = selectedConsentTypes.filter(t => t !== consentType)
    }
    setSelectedConsentTypes(newSelected)
    handleFilterChange('consent_type', newSelected.length > 0 ? newSelected : undefined)
  }

  const handleStatusToggle = async (consent: GdprConsentResponse) => {
    setLoadingAction(`toggle-${consent.id}`)
    try {
      const newStatus = consent.status === 'granted' ? 'withdrawn' : 'granted'
      await update_gdpr_consent(consent.id, {
        status: newStatus as 'granted' | 'withdrawn'
      })
      setToast(`Consent ${newStatus} successfully`)
      loadConsents()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  const columns: Column<GdprConsentResponse>[] = [
    {
      key: 'customer_id',
      header: 'Customer ID',
      render: (value) => (
        <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
          {String(value).slice(0, 8)}...
        </span>
      )
    },
    {
      key: 'consent_type',
      header: 'Consent Type',
      render: (value) => String(value).replace(/_/g, ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, consent) => (
        <button
          onClick={() => handleStatusToggle(consent)}
          disabled={loadingAction === `toggle-${consent.id}`}
          className={`status-pill status-${value}`}
          style={{ 
            cursor: 'pointer', 
            border: 'none', 
            background: 'transparent' 
          }}
        >
          {loadingAction === `toggle-${consent.id}` ? '...' : String(value)}
        </button>
      )
    },
    {
      key: 'version',
      header: 'Version'
    },
    {
      key: 'granted_at',
      header: 'Granted At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : '-'
    },
    {
      key: 'withdrawn_at',
      header: 'Withdrawn At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">GDPR Consents</h1>
        <p className="page-subtitle">Manage customer consent preferences</p>
      </div>

      <div className="filters-section">
        <div className="form-group">
          <label className="form-label">Customer ID</label>
          <input
            type="text"
            className="form-input"
            placeholder="Customer UUID..."
            value={filters.customer_id || ''}
            onChange={(e) => handleFilterChange('customer_id', e.target.value || undefined)}
          />
        </div>

        <div className="form-group multi-select">
          <label className="form-label">Consent Types</label>
          <input
            type="text"
            className="form-input"
            placeholder={selectedConsentTypes.length > 0 ? `${selectedConsentTypes.length} selected` : 'All types'}
            onClick={() => setShowConsentTypes(!showConsentTypes)}
            readOnly
            style={{ cursor: 'pointer' }}
          />
          {showConsentTypes && (
            <div className="multi-select-dropdown">
              {CONSENT_TYPE_OPTIONS.map(type => (
                <div
                  key={type}
                  className="multi-select-option"
                  onClick={() => handleConsentTypeChange(type, !selectedConsentTypes.includes(type))}
                >
                  <input
                    type="checkbox"
                    checked={selectedConsentTypes.includes(type)}
                    readOnly
                  />
                  {type.replace(/_/g, ' ')}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All</option>
            {CONSENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <button
            className="btn btn-secondary"
            onClick={() => {
              setFilters({ page: 1, page_size: 20 })
              setSelectedConsentTypes([])
              loadConsents({ page: 1, page_size: 20 })
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      <DataTable
        data={consents}
        columns={columns}
        loading={loading}
        emptyMessage="No consent records found"
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {consents.length} of {total} consent records
        </div>
        <div className="pagination-controls">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleFilterChange('page', Math.max(1, (filters.page || 1) - 1))}
            disabled={!filters.page || filters.page <= 1}
          >
            Previous
          </button>
          <span style={{ padding: '0 1rem', color: 'var(--text-secondary)' }}>
            Page {filters.page || 1} of {totalPages}
          </span>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
            disabled={!filters.page || filters.page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)} 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}