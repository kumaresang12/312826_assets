import React from 'react';
import { User, Mail, Phone, BookOpen } from 'lucide-react';
import type { Student, Class, Section } from '../../types';
import { Card, CardContent } from '../common/Card';

interface StudentCardProps {
  student: Student;
  classData?: Class;
  sectionData?: Section;
  onClick?: () => void;
}

export function StudentCard({
  student,
  classData,
  sectionData,
  onClick,
}: StudentCardProps) {
  return (
    <Card
      className={`student-card ${onClick ? 'student-card--clickable' : ''}`}
    >
      <CardContent>
        <div className="student-card__content" onClick={onClick}>
          <div className="student-card__avatar">
            <User size={24} />
          </div>
          <div className="student-card__info">
            <h3 className="student-card__name">
              {student.first_name} {student.last_name}
            </h3>
            <p className="student-card__admission">#{student.admission_number}</p>
          </div>
          <div className="student-card__details">
            <div className="student-card__detail">
              <Mail size={14} />
              <span>{student.email}</span>
            </div>
            {student.phone && (
              <div className="student-card__detail">
                <Phone size={14} />
                <span>{student.phone}</span>
              </div>
            )}
            {classData && sectionData && (
              <div className="student-card__detail">
                <BookOpen size={14} />
                <span>{classData.name} - {sectionData.name}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
