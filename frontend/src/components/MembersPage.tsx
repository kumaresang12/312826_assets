import { useState, useEffect } from 'react';
import { Plus, Edit2, X, Search } from 'lucide-react';
import * as api from '../api-client';
import type { Member, MemberCreate, MemberUpdate, MemberStatus } from '../types';

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<MemberStatus | ''>('');
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [formData, setFormData] = useState<MemberCreate>({
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    phone: '',
    address: '',
    id_proof_type: '',
    id_proof_number: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const data = await api.getMembers(statusFilter || undefined);
      setMembers(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [statusFilter]);

  const filteredMembers = members.filter((member) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const userName = member.user
      ? `${member.user.first_name} ${member.user.last_name}`.toLowerCase()
      : '';
    const userEmail = member.user?.email?.toLowerCase() || '';
    return (
      member.member_code.toLowerCase().includes(query) ||
      userName.includes(query) ||
      userEmail.includes(query) ||
      member.phone.includes(query)
    );
  });

  const handleOpenModal = (member?: Member) => {
    if (member) {
      setEditingMember(member);
      setFormData({
        email: member.user?.email || '',
        first_name: member.user?.first_name || '',
        last_name: member.user?.last_name || '',
        password: '',
        phone: member.phone,
        address: member.address,
        id_proof_type: member.id_proof_type,
        id_proof_number: member.id_proof_number,
      });
    } else {
      setEditingMember(null);
      setFormData({
        email: '',
        first_name: '',
        last_name: '',
        password: '',
        phone: '',
        address: '',
        id_proof_type: '',
        id_proof_number: '',
      });
    }
    setFormError('');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingMember(null);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      if (editingMember) {
        const updateData: MemberUpdate = {
          phone: formData.phone,
          address: formData.address,
        };
        await api.updateMember(editingMember.id, updateData);
      } else {
        if (!formData.password || formData.password.length < 8) {
          setFormError('Password must be at least 8 characters');
          setSaving(false);
          return;
        }
        await api.createMember(formData);
      }
      handleCloseModal();
      fetchMembers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadgeClass = (status: MemberStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'badge-success';
      case 'SUSPENDED':
        return 'badge-warning';
      case 'EXPIRED':
        return 'badge-danger';
      default:
        return 'badge-gray';
    }
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Member Management</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={16} />
            Register Member
          </button>
        </div>
      </div>

      <div className="page-content">
        {error && <div className="alert alert-danger">{error}</div>}

        {/* Search & Filters */}
        <div className="search-bar">
          <div className="search-input-wrapper">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search by name, email, member code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="form-select filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as MemberStatus | '')}
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>

        {/* Members Table */}
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Member Code</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Borrowing</th>
                  <th>Outstanding Fines</th>
                  <th>Expiry</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8}>
                      <div className="loading">
                        <div className="spinner"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-gray-500">
                      No members found
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="user-avatar" style={{ width: '36px', height: '36px', fontSize: '12px' }}>
                            {member.user?.first_name?.charAt(0)}
                            {member.user?.last_name?.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium">
                              {member.user?.first_name} {member.user?.last_name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {member.user?.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="font-medium">{member.member_code}</td>
                      <td className="text-sm">{member.phone}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(member.status)}`}>
                          {member.status}
                        </span>
                      </td>
                      <td className="text-sm">
                        Limit: {member.borrowing_limit}
                      </td>
                      <td>
                        {member.outstanding_fines > 0 ? (
                          <span className="badge badge-danger">
                            ${Number(member.outstanding_fines).toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>
                      <td className="text-sm">
                        {member.membership_expiry
                          ? new Date(member.membership_expiry).toLocaleDateString()
                          : '-'}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenModal(member)}
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Member Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingMember ? 'Edit Member' : 'Register New Member'}
              </h3>
              <button className="modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <div className="alert alert-danger">{formError}</div>}

                {!editingMember && (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">First Name *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={formData.first_name}
                          onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Last Name *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={formData.last_name}
                          onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Email *</label>
                      <input
                        type="email"
                        className="form-input"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Password *</label>
                      <input
                        type="password"
                        className="form-input"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Min 8 characters"
                        required
                      />
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    rows={2}
                    required
                  />
                </div>

                {!editingMember && (
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">ID Proof Type *</label>
                      <select
                        className="form-select"
                        value={formData.id_proof_type}
                        onChange={(e) => setFormData({ ...formData, id_proof_type: e.target.value })}
                        required
                      >
                        <option value="">Select...</option>
                        <option value="Driver's License">Driver's License</option>
                        <option value="Passport">Passport</option>
                        <option value="State ID">State ID</option>
                        <option value="Student ID">Student ID</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">ID Proof Number *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.id_proof_number}
                        onChange={(e) => setFormData({ ...formData, id_proof_number: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingMember ? 'Update Member' : 'Register Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
