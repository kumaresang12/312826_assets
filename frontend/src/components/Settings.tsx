import { useState, useEffect } from 'react';
import {
  Tags,
  BookMarked,
  Bell,
  UserCircle,
  Plus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getInstructors,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  getReminderSettings,
  updateReminderSettings,
  getMandatoryCourses,
} from '../api-client';
import type {
  CategoryWithCount,
  InstructorWithCourseCount,
  ReminderSettings as ReminderSettingsType,
  MandatoryCoursesConfig,
} from '../types';

type SettingsTab = 'categories' | 'mandatory' | 'reminders' | 'instructors';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('categories');
  const [loading, setLoading] = useState(true);

  // Categories state
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryWithCount | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState('#3b82f6');

  // Instructors state
  const [instructors, setInstructors] = useState<InstructorWithCourseCount[]>([]);
  const [showInstructorModal, setShowInstructorModal] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<InstructorWithCourseCount | null>(null);
  const [instructorName, setInstructorName] = useState('');
  const [instructorEmail, setInstructorEmail] = useState('');
  const [instructorBio, setInstructorBio] = useState('');

  // Reminder settings state
  const [reminderSettings, setReminderSettings] = useState<ReminderSettingsType | null>(null);

  // Mandatory courses state
  const [mandatoryCourses, setMandatoryCourses] = useState<MandatoryCoursesConfig | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [catsData, instsData, remindersData, mandatoryData] = await Promise.all([
          getCategories(),
          getInstructors(),
          getReminderSettings(),
          getMandatoryCourses(),
        ]);
        setCategories(catsData);
        setInstructors(instsData);
        setReminderSettings(remindersData);
        setMandatoryCourses(mandatoryData);
      } catch (error) {
        console.error('Failed to fetch settings data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Category handlers
  const handleSaveCategory = async () => {
    if (!categoryName.trim()) return;

    try {
      if (editingCategory) {
        const updated = await updateCategory(editingCategory.id, {
          name: categoryName,
          color: categoryColor,
        });
        setCategories(prev => prev.map(c => c.id === updated.id ? updated : c));
      } else {
        const created = await createCategory({ name: categoryName, color: categoryColor });
        setCategories(prev => [...prev, created]);
      }
      closeCategoryModal();
    } catch (error) {
      console.error('Failed to save category:', error);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    const cat = categories.find(c => c.id === catId);
    if (cat && cat.course_count > 0) {
      alert(`Cannot delete category with ${cat.course_count} courses`);
      return;
    }
    if (!window.confirm('Are you sure you want to delete this category?')) return;

    try {
      await deleteCategory(catId);
      setCategories(prev => prev.filter(c => c.id !== catId));
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const openCategoryModal = (cat?: CategoryWithCount) => {
    if (cat) {
      setEditingCategory(cat);
      setCategoryName(cat.name);
      setCategoryColor(cat.color);
    } else {
      setEditingCategory(null);
      setCategoryName('');
      setCategoryColor('#3b82f6');
    }
    setShowCategoryModal(true);
  };

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    setEditingCategory(null);
    setCategoryName('');
    setCategoryColor('#3b82f6');
  };

  // Instructor handlers
  const handleSaveInstructor = async () => {
    if (!instructorName.trim() || !instructorEmail.trim()) return;

    try {
      if (editingInstructor) {
        const updated = await updateInstructor(editingInstructor.id, {
          name: instructorName,
          email: instructorEmail,
          bio: instructorBio || undefined,
        });
        setInstructors(prev => prev.map(i => i.id === updated.id ? updated : i));
      } else {
        const created = await createInstructor({
          name: instructorName,
          email: instructorEmail,
          bio: instructorBio || undefined,
        });
        setInstructors(prev => [...prev, created]);
      }
      closeInstructorModal();
    } catch (error) {
      console.error('Failed to save instructor:', error);
    }
  };

  const handleDeleteInstructor = async (instId: string) => {
    const inst = instructors.find(i => i.id === instId);
    if (inst && inst.course_count > 0) {
      alert(`Cannot delete instructor with ${inst.course_count} courses`);
      return;
    }
    if (!window.confirm('Are you sure you want to delete this instructor?')) return;

    try {
      await deleteInstructor(instId);
      setInstructors(prev => prev.filter(i => i.id !== instId));
    } catch (error) {
      console.error('Failed to delete instructor:', error);
    }
  };

  const openInstructorModal = (inst?: InstructorWithCourseCount) => {
    if (inst) {
      setEditingInstructor(inst);
      setInstructorName(inst.name);
      setInstructorEmail(inst.email);
      setInstructorBio(inst.bio || '');
    } else {
      setEditingInstructor(null);
      setInstructorName('');
      setInstructorEmail('');
      setInstructorBio('');
    }
    setShowInstructorModal(true);
  };

  const closeInstructorModal = () => {
    setShowInstructorModal(false);
    setEditingInstructor(null);
    setInstructorName('');
    setInstructorEmail('');
    setInstructorBio('');
  };

  // Reminder settings handlers
  const handleToggleReminders = async () => {
    if (!reminderSettings) return;
    try {
      const updated = await updateReminderSettings({ enabled: !reminderSettings.enabled });
      setReminderSettings(updated);
    } catch (error) {
      console.error('Failed to update reminder settings:', error);
    }
  };

  const handleUpdateReminderDays = async (field: string, value: number) => {
    if (!reminderSettings) return;
    try {
      const updated = await updateReminderSettings({ [field]: value });
      setReminderSettings(updated);
    } catch (error) {
      console.error('Failed to update reminder settings:', error);
    }
  };

  const settingsTabs = [
    { id: 'categories' as SettingsTab, label: 'Categories', icon: Tags },
    { id: 'mandatory' as SettingsTab, label: 'Mandatory Courses', icon: BookMarked },
    { id: 'reminders' as SettingsTab, label: 'Reminders', icon: Bell },
    { id: 'instructors' as SettingsTab, label: 'Instructors', icon: UserCircle },
  ];

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <span className="loading-text">Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure system settings and manage platform data</p>
      </div>

      <div className="settings-layout">
        {/* Settings Navigation */}
        <nav className="settings-nav">
          {settingsTabs.map(tab => (
            <button
              key={tab.id}
              className={`settings-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none' }}
            >
              <tab.icon size={18} />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Settings Content */}
        <div className="settings-content">
          {/* Categories */}
          {activeTab === 'categories' && (
            <div className="settings-section">
              <div className="settings-section-header">
                <h2 className="settings-section-title">Course Categories</h2>
                <button className="btn btn-primary btn-sm" onClick={() => openCategoryModal()}>
                  <Plus size={16} /> Add Category
                </button>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Color</th>
                      <th>Courses</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(cat => (
                      <tr key={cat.id}>
                        <td style={{ fontWeight: 500 }}>{cat.name}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div
                              className="color-preview"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                              {cat.color}
                            </span>
                          </div>
                        </td>
                        <td>{cat.course_count}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() => openCategoryModal(cat)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() => handleDeleteCategory(cat.id)}
                              disabled={cat.course_count > 0}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Mandatory Courses */}
          {activeTab === 'mandatory' && (
            <div className="settings-section">
              <div className="settings-section-header">
                <h2 className="settings-section-title">Mandatory Courses</h2>
              </div>
              <div className="settings-section-body">
                {mandatoryCourses && (
                  <>
                    <div style={{ marginBottom: '32px' }}>
                      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px' }}>By Role</h3>
                      {Object.entries(mandatoryCourses.by_role).length > 0 ? (
                        Object.entries(mandatoryCourses.by_role).map(([role, courses]) => (
                          <div key={role} style={{ marginBottom: '16px', padding: '16px', background: 'var(--color-gray-50)', borderRadius: '8px' }}>
                            <div style={{ fontWeight: 500, marginBottom: '8px', textTransform: 'capitalize' }}>{role}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {courses.map(mc => (
                                <span key={mc.id} className="badge badge-primary">{mc.course_title}</span>
                              ))}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p style={{ color: 'var(--text-secondary)' }}>No mandatory courses configured by role.</p>
                      )}
                    </div>

                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px' }}>By Department</h3>
                      {Object.entries(mandatoryCourses.by_department).length > 0 ? (
                        Object.entries(mandatoryCourses.by_department).map(([dept, courses]) => (
                          <div key={dept} style={{ marginBottom: '16px', padding: '16px', background: 'var(--color-gray-50)', borderRadius: '8px' }}>
                            <div style={{ fontWeight: 500, marginBottom: '8px' }}>{dept}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {courses.map(mc => (
                                <span key={mc.id} className="badge badge-primary">{mc.course_title}</span>
                              ))}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p style={{ color: 'var(--text-secondary)' }}>No mandatory courses configured by department.</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Reminders */}
          {activeTab === 'reminders' && reminderSettings && (
            <div className="settings-section">
              <div className="settings-section-header">
                <h2 className="settings-section-title">Completion Reminders</h2>
              </div>
              <div className="settings-section-body">
                <div className="reminder-setting">
                  <div>
                    <div className="reminder-setting-label">Enable Reminders</div>
                    <div className="reminder-setting-description">Send email reminders to employees about upcoming deadlines</div>
                  </div>
                  <div
                    className={`toggle ${reminderSettings.enabled ? 'active' : ''}`}
                    onClick={handleToggleReminders}
                  >
                    <div className="toggle-knob" />
                  </div>
                </div>

                <div className="reminder-setting">
                  <div>
                    <div className="reminder-setting-label">First Reminder</div>
                    <div className="reminder-setting-description">Days before due date</div>
                  </div>
                  <select
                    className="form-input form-select"
                    style={{ width: '100px' }}
                    value={reminderSettings.first_reminder_days}
                    onChange={(e) => handleUpdateReminderDays('first_reminder_days', parseInt(e.target.value))}
                    disabled={!reminderSettings.enabled}
                  >
                    <option value={7}>7 days</option>
                    <option value={14}>14 days</option>
                    <option value={21}>21 days</option>
                    <option value={30}>30 days</option>
                  </select>
                </div>

                <div className="reminder-setting">
                  <div>
                    <div className="reminder-setting-label">Second Reminder</div>
                    <div className="reminder-setting-description">Days before due date</div>
                  </div>
                  <select
                    className="form-input form-select"
                    style={{ width: '100px' }}
                    value={reminderSettings.second_reminder_days}
                    onChange={(e) => handleUpdateReminderDays('second_reminder_days', parseInt(e.target.value))}
                    disabled={!reminderSettings.enabled}
                  >
                    <option value={3}>3 days</option>
                    <option value={5}>5 days</option>
                    <option value={7}>7 days</option>
                  </select>
                </div>

                <div className="reminder-setting">
                  <div>
                    <div className="reminder-setting-label">Final Reminder</div>
                    <div className="reminder-setting-description">Days before due date</div>
                  </div>
                  <select
                    className="form-input form-select"
                    style={{ width: '100px' }}
                    value={reminderSettings.final_reminder_days}
                    onChange={(e) => handleUpdateReminderDays('final_reminder_days', parseInt(e.target.value))}
                    disabled={!reminderSettings.enabled}
                  >
                    <option value={1}>1 day</option>
                    <option value={2}>2 days</option>
                  </select>
                </div>

                <div className="reminder-setting" style={{ borderBottom: 'none' }}>
                  <div>
                    <div className="reminder-setting-label">Overdue Reminder Frequency</div>
                    <div className="reminder-setting-description">How often to remind about overdue courses</div>
                  </div>
                  <select
                    className="form-input form-select"
                    style={{ width: '130px' }}
                    value={reminderSettings.overdue_frequency}
                    onChange={(e) => handleUpdateReminderDays('overdue_frequency', e.target.value as any)}
                    disabled={!reminderSettings.enabled}
                  >
                    <option value="daily">Daily</option>
                    <option value="every_3_days">Every 3 days</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Instructors */}
          {activeTab === 'instructors' && (
            <div className="settings-section">
              <div className="settings-section-header">
                <h2 className="settings-section-title">Instructors</h2>
                <button className="btn btn-primary btn-sm" onClick={() => openInstructorModal()}>
                  <Plus size={16} /> Add Instructor
                </button>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Courses</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {instructors.map(inst => (
                      <tr key={inst.id}>
                        <td style={{ fontWeight: 500 }}>{inst.name}</td>
                        <td>{inst.email}</td>
                        <td>{inst.course_count}</td>
                        <td>
                          <span className={`badge ${inst.status === 'active' ? 'badge-success' : 'badge-gray'}`}>
                            {inst.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() => openInstructorModal(inst)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() => handleDeleteInstructor(inst.id)}
                              disabled={inst.course_count > 0}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={closeCategoryModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingCategory ? 'Edit Category' : 'Add Category'}</h3>
              <button className="modal-close" onClick={closeCategoryModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Category Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Enter category name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input
                    type="color"
                    value={categoryColor}
                    onChange={(e) => setCategoryColor(e.target.value)}
                    style={{ width: '48px', height: '48px', padding: '2px', border: '1px solid var(--color-gray-300)', borderRadius: '8px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    className="form-input"
                    value={categoryColor}
                    onChange={(e) => setCategoryColor(e.target.value)}
                    pattern="^#[0-9A-Fa-f]{6}$"
                    placeholder="#3b82f6"
                    style={{ flex: 1 }}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={closeCategoryModal}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveCategory} disabled={!categoryName.trim()}>
                {editingCategory ? 'Save Changes' : 'Add Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructor Modal */}
      {showInstructorModal && (
        <div className="modal-overlay" onClick={closeInstructorModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingInstructor ? 'Edit Instructor' : 'Add Instructor'}</h3>
              <button className="modal-close" onClick={closeInstructorModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={instructorName}
                  onChange={(e) => setInstructorName(e.target.value)}
                  placeholder="Enter instructor name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={instructorEmail}
                  onChange={(e) => setInstructorEmail(e.target.value)}
                  placeholder="instructor@company.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Bio (optional)</label>
                <textarea
                  className="form-input"
                  value={instructorBio}
                  onChange={(e) => setInstructorBio(e.target.value)}
                  placeholder="Brief biography..."
                  rows={3}
                  style={{ resize: 'vertical' }}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={closeInstructorModal}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSaveInstructor}
                disabled={!instructorName.trim() || !instructorEmail.trim()}
              >
                {editingInstructor ? 'Save Changes' : 'Add Instructor'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
