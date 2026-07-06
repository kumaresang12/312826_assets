import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  CharacterResponse, 
  CharacterRequest, 
  CharacterListParams,
  Race,
  RACE_OPTIONS
} from '../types';
import { 
  get_characters, 
  create_character, 
  update_character, 
  delete_character 
} from '../api-client';

function CharactersPage() {
  const [characters, setCharacters] = useState<CharacterResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<CharacterListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<CharacterResponse | null>(null);
  const [form, setForm] = useState<CharacterRequest>({
    name: '',
    race: 'Hylian',
    level: 1,
    health: 100,
    stamina: 100,
    current_location: '',
    description: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadCharacters = async (params: CharacterListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_characters(params);
      setCharacters(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCharacters(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof CharacterListParams, value: string) => {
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
      const newCharacter = await create_character(form);
      setCharacters(prev => [...prev, newCharacter]);
      setShowModal(false);
      setForm({
        name: '',
        race: 'Hylian',
        level: 1,
        health: 100,
        stamina: 100,
        current_location: '',
        description: ''
      });
      setToast('Character created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (character: CharacterResponse) => {
    setEditingCharacter(character);
    setForm({
      name: character.name,
      race: character.race,
      level: character.level,
      health: character.health,
      stamina: character.stamina,
      current_location: character.current_location,
      description: character.description
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingCharacter) return;
    try {
      const updatedCharacter = await update_character(editingCharacter.id, form);
      setCharacters(prev => prev.map(c => c.id === editingCharacter.id ? updatedCharacter : c));
      setShowModal(false);
      setEditingCharacter(null);
      setToast('Character updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this character?')) return;
    try {
      await delete_character(id);
      setCharacters(prev => prev.filter(c => c.id !== id));
      setToast('Character deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getRacePillClass = (race: Race) => {
    switch (race) {
      case 'Hylian': return 'pill pill-blue';
      case 'Zora': return 'pill pill-cyan';
      case 'Goron': return 'pill pill-red';
      case 'Sheikah': return 'pill pill-purple';
      case 'Gerudo': return 'pill pill-orange';
      default: return 'pill pill-gray';
    }
  };

  const columns: Column<CharacterResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'race', 
      header: 'Race',
      render: (value) => <span className={getRacePillClass(value as Race)}>{value}</span>
    },
    { key: 'level', header: 'Level' },
    { key: 'health', header: 'Health' },
    { key: 'stamina', header: 'Stamina' },
    { key: 'current_location', header: 'Location' },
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
        <h1 className="page-title">Characters</h1>
        <p className="page-description">Manage your Zelda game characters</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Race</label>
          <select
            className="filter-select"
            onChange={(e) => handleFilterChange('race', e.target.value)}
          >
            <option value="">All</option>
            {RACE_OPTIONS.map(race => (
              <option key={race} value={race}>{race}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Location</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by location..."
            onChange={(e) => handleFilterChange('location', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary"
            onClick={() => loadCharacters(filters)}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingCharacter(null);
            setForm({
              name: '',
              race: 'Hylian',
              level: 1,
              health: 100,
              stamina: 100,
              current_location: '',
              description: ''
            });
            setShowModal(true);
          }}
        >
          + Add Character
        </button>
      </div>

      <DataTable data={characters} columns={columns} loading={loading} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCharacter ? 'Edit Character' : 'Create Character'}
              </h2>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Race *</label>
                <select
                  className="form-select"
                  value={form.race}
                  onChange={(e) => setForm(prev => ({ ...prev, race: e.target.value as Race }))}
                  required
                >
                  {RACE_OPTIONS.map(race => (
                    <option key={race} value={race}>{race}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Level *</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="form-input"
                  value={form.level}
                  onChange={(e) => setForm(prev => ({ ...prev, level: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Health</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={form.health}
                  onChange={(e) => setForm(prev => ({ ...prev, health: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Stamina</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={form.stamina}
                  onChange={(e) => setForm(prev => ({ ...prev, stamina: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Location</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.current_location}
                  onChange={(e) => setForm(prev => ({ ...prev, current_location: e.target.value }))}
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
                onClick={editingCharacter ? handleUpdate : handleCreate}
                disabled={!form.name || !form.race || !form.level}
              >
                {editingCharacter ? 'Update' : 'Create'}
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

export default CharactersPage;