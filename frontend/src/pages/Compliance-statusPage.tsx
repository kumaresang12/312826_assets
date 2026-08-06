import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_compliance_status, get_vendors } from '../api-client'
import { 
  ComplianceStatusResponse, 
  ComplianceStatusParams, 
  VendorResponse,
  DOCUMENT_CATEGORY_OPTIONS,
  DocumentCategory
} from '../types'

export default function ComplianceStatusPage() {
  const navigate = useNavigate()
  const [complianceData, setComplianceData] = useState<ComplianceStatusResponse | null>(null)
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ComplianceStatusParams>({})

  const loadComplianceStatus = async (params: ComplianceStatusParams = {}) => {
    try {
      setLoading(true)
      const response = await get_compliance_status(params)
      setComplianceData(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadVendors = async () => {
    try {
      const response = await get_vendors({ page_size: 100 })
      setVendors(response.data)
    } catch (err) {
      console.error('Failed to load vendors:', err)
    }
  }

  useEffect(() => {
    loadComplianceStatus(filters)
  }, [filters])

  useEffect(() => {
    loadVendors()
  }, [])

  if (loading) {
    return <div className="loading">Loading compliance data...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  if (!complianceData) {
    return <div className="error">No compliance data available</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Dashboard</h1>
        <button className="btn btn-sm btn-secondary" onClick={() => loadComplianceStatus(filters)}>
          ↻ Refresh
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
        </div>
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Vendor</label>
            <select
              className="form-select"
              value={filters.vendor_id || ''}
              onChange={(e) => setFilters({ ...filters, vendor_id: e.target.value || undefined })}
            >
              <option value="">All Vendors</option>
              {vendors.map(vendor => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.company_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value as DocumentCategory || undefined })}
            >
              <option value="">All Categories</option>
              {DOCUMENT_CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{complianceData.total_vendors}</div>
          <div className="stat-label">Total Vendors</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.pending_vendors}</div>
          <div className="stat-label">Pending Vendors</div>
          <button 
            className="link" 
            onClick={() => navigate('/vendors?status=pending')}
          >
            View Vendors
          </button>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.approved_vendors}</div>
          <div className="stat-label">Approved Vendors</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.rejected_vendors}</div>
          <div className="stat-label">Rejected Vendors</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.total_documents}</div>
          <div className="stat-label">Total Documents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.pending_documents}</div>
          <div className="stat-label">Pending Documents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.valid_documents}</div>
          <div className="stat-label">Valid Documents</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.expired_documents}</div>
          <div className="stat-label">Expired Documents</div>
          <button 
            className="link" 
            onClick={() => navigate('/documents?status=expired')}
          >
            View Documents
          </button>
        </div>
        <div className="stat-card">
          <div className="stat-value">{complianceData.expiring_soon}</div>
          <div className="stat-label">Expiring Soon</div>
          <button 
            className="link" 
            onClick={() => navigate('/documents?expiring_soon=true')}
          >
            View Expiring
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Document Categories Breakdown</h3>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{complianceData.category_breakdown.tax}</div>
              <div className="stat-label">Tax Documents</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{complianceData.category_breakdown.insurance}</div>
              <div className="stat-label">Insurance Documents</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{complianceData.category_breakdown.legal}</div>
              <div className="stat-label">Legal Documents</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{complianceData.category_breakdown.banking}</div>
              <div className="stat-label">Banking Documents</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{complianceData.category_breakdown.certification}</div>
              <div className="stat-label">Certification Documents</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}