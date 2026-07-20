import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_fines, get_members } from '../api-client'
import type { FineResponse, FineListParams, MemberResponse, FINE_STATUS_OPTIONS } from '../types'

export default function FinesPage() {
  const [fines, setFines] = useState<FineResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<FineListParams>({})
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [members, setMembers] = useState<MemberResponse[]>([])
  const [memberSearch, setMemberSearch] = useState('')

  useEffect(() => {
    loadFines(filters)
  }, [filters])

  useEffect(() => {
    loadMembers()
  }, [])

  const loadFines = async (params: FineListParams) => {
    try {
      setLoading(true)
      const response = await get_fines(params)
      setFines(response.fines)
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages,
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadMembers = async () => {
    try {
      const response = await get_members({ page_size: 100 })
      setMembers(response.members)
    } catch (err) {
      console.error('Failed to load members:', err)
    }
  }

  const filteredMembers = members.filter(member =>
    `${member.first_name} ${member.last_name} ${member.email} ${member.membership_id}`
      .toLowerCase()
      .includes(memberSearch.toLowerCase())
  )

  const columns: Column<FineResponse>[] = [
    { key: 'member_name', header: 'Member' },
    { key: 'book_title', header: 'Book Title' },
    { 
      key: 'fine_type', 
      header: 'Fine Type',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1),
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'created_date', header: 'Created Date' },
    { key: 'due_date', header: 'Due Date' },
    { 
      key: 'paid_date', 
      header: 'Paid Date',
      render: (value) => value || '-',
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Fines</h1>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search members..."
          className="filter-input"
          value={memberSearch}
          onChange={(e) => {
            setMemberSearch(e.target.value)
            const member = filteredMembers.find(m => 
              `${m.first_name} ${m.last_name} (${m.membership_id})`.includes(e.target.value)
            )
            if (member) {
              setFilters({ ...filters, member_id: member.id, page: 1 })
            } else if (!e.target.value) {
              setFilters({ ...filters, member_id: undefined, page: 1 })
            }
          }}
        />
        {memberSearch && filteredMembers.length > 0 && (
          <select
            className="filter-select"
            value={filters.member_id || ''}
            onChange={(e) => {
              const memberId = e.target.value
              setFilters({ ...filters, member_id: memberId || undefined, page: 1 })
              const member = members.find(m => m.id === memberId)
              if (member) {
                setMemberSearch(`${member.first_name} ${member.last_name} (${member.membership_id})`)
              }
            }}
          >
            <option value="">Select Member</option>
            {filteredMembers.slice(0, 10).map(member => (
              <option key={member.id} value={member.id}>
                {member.first_name} {member.last_name} ({member.membership_id})
              </option>
            ))}
          </select>
        )}
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as typeof FINE_STATUS_OPTIONS[number] || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="waived">Waived</option>
        </select>
      </div>

      {loading && <div className="loading">Loading fines...</div>}
      {error && <div className="toast error">{error}</div>}
      
      <DataTable data={fines} columns={columns} />

      <div className="pagination">
        <button 
          onClick={() => setFilters({ ...filters, page: Math.max(1, pagination.page - 1) })}
          disabled={pagination.page <= 1}
          className="btn btn-secondary"
        >
          Previous
        </button>
        <span className="pagination-info">
          Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
        </span>
        <button 
          onClick={() => setFilters({ ...filters, page: Math.min(pagination.total_pages, pagination.page + 1) })}
          disabled={pagination.page >= pagination.total_pages}
          className="btn btn-secondary"
        >
          Next
        </button>
      </div>
    </div>
  )
}