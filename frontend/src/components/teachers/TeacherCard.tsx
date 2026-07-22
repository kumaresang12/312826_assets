import React from 'react';
import { User, Mail, Phone, Briefcase } from 'lucide-react';
import type { Teacher, Subject } from '../../types';
import { Card, CardContent } from '../common/Card';

interface TeacherCardProps {
  teacher: Teacher;
  subjects?: Subject[];
  onClick?: () => void;
}

export function TeacherCard({
  teacher,
  subjects = [],
  onClick,
}: TeacherCardProps) {
  const teacherSubjects = subjects.filter((s) =>
    teacher.subject_ids.includes(s.id)
  );

  return (
    <Card
      className={`teacher-card ${onClick ? 'teacher-card--clickable' : ''}`}
    >
      <CardContent>
        <div className="teacher-card__content" onClick={onClick}>
          <div className="teacher-card__avatar">
            <User size={24} />
          </div>
          <div className="teacher-card__info">
            <h3 className="teacher-card__name">
              {teacher.first_name} {teacher.last_name}
            </h3>
            <p className="teacher-card__id">#{teacher.employee_id}</p>
          </div>
          <div className="teacher-card__details">
            <div className="teacher-card__detail">
              <Briefcase size={14} />
              <span>{teacher.department}</span>
            </div>
            <div className="teacher-card__detail">
              <Mail size={14} />
              <span>{teacher.email}</span>
            </div>
            {teacher.phone && (
              <div className="teacher-card__detail">
                <Phone size={14} />
                <span>{teacher.phone}</span>
              </div>
            )}
          </div>
          {teacherSubjects.length > 0 && (
            <div className="teacher-card__subjects">
              {teacherSubjects.map((subject) => (
                <span key={subject.id} className="teacher-card__subject-chip">
                  {subject.code}
                </span>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
