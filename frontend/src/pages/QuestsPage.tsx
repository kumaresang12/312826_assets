import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  QuestResponse, 
  QuestRequest, 
  QuestListParams,
  Status,
  Difficulty,
  STATUS_OPTIONS,
  DIFFICULTY_OPTIONS
} from '../types';
import { 
  get_quests, 
  create_quest, 
  update_quest, 
  delete_quest 
} from '../api-client';

function QuestsPage() {
  const [quests, setQuests] = useState<QuestResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<QuestListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingQuest, setEditingQuest] = useState<QuestResponse | null>(null);
  const [form, setForm] = useState<QuestRequest>({
    title: '',
    description: '',
    difficulty: 'easy',
    status: 'not_started',
    reward_rupees: 0,
    reward_items: [],
    location: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadQuests = async (params: QuestListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_quests(params);
      setQuests(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuests(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof QuestListParams, value: string) => {
    if (debounce) clearTimeout(debounce);
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value || undefined
      }));
    }, 300);
    setDebounce(newDebounce);
  };

  const handleCreate = async () => {
    try {
      const newQuest = await create_quest(form);
      setQuests(prev => [...prev, newQuest]);
      setShowModal(false);
      setForm({
        title: '',
        description: '',
        difficulty: 'easy',
        status: 'not_started',
        reward_rupees: 0,
        reward_items: [],
        location: ''
      });
      setToast('Quest created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (quest: QuestResponse) => {
    setEditingQuest(quest);
    setForm({
      title: quest.title,
      description: quest.description,
      difficulty: quest.difficulty,
      status: quest.status,
      reward_rupees: quest.reward_rupees,
      reward_items: quest.reward_items,
      location: quest.location
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingQuest) return;
    try {
      const updatedQuest = await update_quest(editingQuest.id, form);
      setQuests(prev => prev.map(q => q.id === editingQuest.id ? updatedQuest : q));
      setShowModal(false);
      setEditingQuest(null);
      setToast('Quest updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this quest?')) return;
    try {
      await delete_quest(id);
      setQuests(prev => prev.filter(q => q.id !== id));
      setToast('Quest deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getDifficultyPillClass = (difficulty: Difficulty) => {
    switch (difficulty) {
      case 'easy': return 'pill pill-green';
      case 'medium': return 'pill pill-yellow';
      case 'hard': return 'pill pill-orange';
      case 'legendary': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const getStatusPillClass = (status: Status) => {
    switch (status) {
      case 'not_started': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'completed': return 'pill pill-green';
      case 'failed': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const columns: Column<QuestResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'difficulty', 
      header: 'Difficulty',
      render: (value) => <span className={getDifficultyPillClass(value as Difficulty)}>{value}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={getStatusPillClass(value as Status)}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'reward_rupees', header: 'Rupees' },
    { key: 'location', header: 'Location' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-icon"
            onClick={() => handleEdit(row)}
          >
            ✏️
          </button>
          <button 
            className="btn btn-danger btn-icon"
            onClick={() => handleDelete(row.id)}
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quests</h1>
        <p className="page-description">Manage your adventure quests</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by title..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Difficulty</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('difficulty', e.target.value)}
          >
            <option value="">All</option>
            {DIFFICULTY_OPTIONS.map(difficulty => (
              <option key={difficulty} value={difficulty}>{difficulty}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary"
            onClick={() => loadQuests(filters)}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingQuest(null);
            setForm({
              title: '',
              description: '',
              difficulty: 'easy',
              status: 'not_started',
              reward_rupees: 0,
              reward_items: [],
              location: ''
            });
            setShowModal(true);
          }}
        >
          + Add Quest
        </button>
      </div>

      <DataTable data={quests} columns={columns} loading={loading} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingQuest ? 'Edit Quest' : 'Create Quest'}
              </h2>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Difficulty *</label>
                <select
                  className="form-select"
                  value={form.difficulty}
                  onChange={(e) => setForm(prev => ({ ...prev, difficulty: e.target.value as Difficulty }))}
                  required
                >
                  {DIFFICULTY_OPTIONS.map(difficulty => (
                    <option key={difficulty} value={difficulty}>{difficulty}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as Status }))}
                  required
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reward Rupees</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={form.reward_rupees}
                  onChange={(e) => setForm(prev => ({ ...prev, reward_rupees: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reward Items (JSON Array)</label>
                <textarea
                  className="form-textarea"
                  value={JSON.stringify(form.reward_items)}
                  onChange={(e) => {
                    try {
                      const items = JSON.parse(e.target.value);
                      setForm(prev => ({ ...prev, reward_items: Array.isArray(items) ? items : [] }));
                    } catch {
                      // Invalid JSON, don't update
                    }
                  }}
                  placeholder='["Master Sword", "Hylian Shield"]'
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.location}
                  onChange={(e) => setForm(prev => ({ ...prev, location: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={editingQuest ? handleUpdate : handleCreate}
                disabled={!form.title || !form.difficulty || !form.status}
              >
                {editingQuest ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default QuestsPage;