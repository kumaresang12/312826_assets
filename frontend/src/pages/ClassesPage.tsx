import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { PageLoading } from '../components/common/LoadingSpinner';
import { classesApi, sectionsApi } from '../api-client';
import type { Class, ClassCreate, Section, SectionCreate } from '../types';

export function ClassesPage() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [className, setClassName] = useState('');
  const [classCode, setClassCode] = useState('');
  const [sectionName, setSectionName] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, sectionsData] = await Promise.all([
          classesApi.list(),
          sectionsApi.list(),
        ]);
        setClasses(classesData);
        setSections(sectionsData);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAddClass = async () => {
    if (!className.trim() || !classCode.trim()) return;
    setIsSubmitting(true);
    try {
      const newClass = await classesApi.create({ name: className, code: classCode });
      setClasses((prev) => [...prev, newClass]);
      setClassName('');
      setClassCode('');
      setShowAddClassModal(false);
    } catch (error) {
      console.error('Failed to create class:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateClass = async () => {
    if (!editingClass || !className.trim() || !classCode.trim()) return;
    setIsSubmitting(true);
    try {
      const updated = await classesApi.update(editingClass.id, {
        name: className,
        code: classCode,
      });
      setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setClassName('');
      setClassCode('');
      setEditingClass(null);
    } catch (error) {
      console.error('Failed to update class:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClass = async (classId: string) => {
    if (!confirm('Are you sure you want to delete this class?')) return;
    try {
      await classesApi.delete(classId);
      setClasses((prev) => prev.filter((c) => c.id !== classId));
      setSections((prev) => prev.filter((s) => s.class_id !== classId));
    } catch (error) {
      console.error('Failed to delete class:', error);
    }
  };

  const handleAddSection = async () => {
    if (!sectionName.trim() || !selectedClassId) return;
    setIsSubmitting(true);
    try {
      const newSection = await sectionsApi.create({
        name: sectionName,
        class_id: selectedClassId,
      });
      setSections((prev) => [...prev, newSection]);
      setSectionName('');
      setShowAddSectionModal(false);
    } catch (error) {
      console.error('Failed to create section:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!confirm('Are you sure you want to delete this section?')) return;
    try {
      await sectionsApi.delete(sectionId);
      setSections((prev) => prev.filter((s) => s.id !== sectionId));
    } catch (error) {
      console.error('Failed to delete section:', error);
    }
  };

  const openEditClassModal = (cls: Class) => {
    setEditingClass(cls);
    setClassName(cls.name);
    setClassCode(cls.code);
  };

  const openAddSectionModal = (classId: string) => {
    setSelectedClassId(classId);
    setSectionName('');
    setShowAddSectionModal(true);
  };

  if (loading) {
    return <PageLoading message="Loading classes..." />;
  }

  return (
    <div className="classes-page">
      <div className="page-header">
        <h2>Classes & Sections Management</h2>
        <Button onClick={() => setShowAddClassModal(true)}>
          <Plus size={18} />
          Add Class
        </Button>
      </div>

      <div className="classes-grid">
        {classes.map((cls) => {
          const classSections = sections.filter((s) => s.class_id === cls.id);
          return (
            <Card key={cls.id} className="class-card">
              <CardHeader>
                <CardTitle>
                  {cls.name}
                  <span className="class-code">({cls.code})</span>
                </CardTitle>
                <div className="class-card__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => openEditClassModal(cls)}
                    title="Edit class"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    onClick={() => handleDeleteClass(cls.id)}
                    title="Delete class"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="sections-list">
                  <h4>Sections</h4>
                  {classSections.length > 0 ? (
                    <ul>
                      {classSections.map((section) => (
                        <li key={section.id} className="section-item">
                          <span>Section {section.name}</span>
                          <button
                            type="button"
                            className="icon-btn icon-btn--sm icon-btn--danger"
                            onClick={() => handleDeleteSection(section.id)}
                            title="Delete section"
                          >
                            <Trash2 size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="no-sections">No sections added yet.</p>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openAddSectionModal(cls.id)}
                  >
                    <Plus size={16} />
                    Add Section
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Add Class Modal */}
      <Modal
        isOpen={showAddClassModal}
        onClose={() => setShowAddClassModal(false)}
        title="Add New Class"
        size="sm"
      >
        <div className="form-stack">
          <Input
            label="Class Name"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g., Grade 10"
          />
          <Input
            label="Class Code"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value)}
            placeholder="e.g., G10"
          />
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setShowAddClassModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddClass} disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Class'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Class Modal */}
      <Modal
        isOpen={!!editingClass}
        onClose={() => {
          setEditingClass(null);
          setClassName('');
          setClassCode('');
        }}
        title="Edit Class"
        size="sm"
      >
        <div className="form-stack">
          <Input
            label="Class Name"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g., Grade 10"
          />
          <Input
            label="Class Code"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value)}
            placeholder="e.g., G10"
          />
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setEditingClass(null);
                setClassName('');
                setClassCode('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateClass} disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Section Modal */}
      <Modal
        isOpen={showAddSectionModal}
        onClose={() => setShowAddSectionModal(false)}
        title="Add Section"
        size="sm"
      >
        <div className="form-stack">
          <Input
            label="Section Name"
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            placeholder="e.g., A"
          />
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setShowAddSectionModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddSection} disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Section'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
