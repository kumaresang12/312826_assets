import { useState } from 'react';

export default function BulkPage() {
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  
  const mockStudents = [
    { id: '1', name: 'John Doe', email: 'john@example.com' },
    { id: '2', name: 'Jane Smith', email: 'jane@example.com' },
    { id: '3', name: 'Mike Johnson', email: 'mike@example.com' },
  ];

  const handleSelectStudent = (studentId: string, checked: boolean) => {
    if (checked) {
      setSelectedStudents(prev => [...prev, studentId]);
    } else {
      setSelectedStudents(prev => prev.filter(id => id !== studentId));
    }
  };

  const handleBulkAction = () => {
    alert(`Bulk action for ${selectedStudents.length} students`);
  };

  return (
    <div>
      <div className="page-header">
        <h1>Bulk Operations</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary"
            onClick={handleBulkAction}
            disabled={selectedStudents.length === 0}
          >
            Execute Bulk Action ({selectedStudents.length})
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Select Students</h2>
        </div>
        <div className="card-content">
          {mockStudents.map(student => (
            <div key={student.id} style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '1rem',
              padding: '1rem',
              borderBottom: '1px solid var(--gray-200)'
            }}>
              <input
                type="checkbox"
                checked={selectedStudents.includes(student.id)}
                onChange={(e) => handleSelectStudent(student.id, e.target.checked)}
              />
              <div>
                <div style={{ fontWeight: '500' }}>{student.name}</div>
                <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>{student.email}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}