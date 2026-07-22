import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { LeaveForm } from '../components/leaves/LeaveForm';
import { leavesApi } from '../api-client';
import type { LeaveCreate } from '../types';

export function LeaveApplyPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (data: LeaveCreate) => {
    setIsSubmitting(true);
    try {
      await leavesApi.create(data);
      navigate('/leaves');
    } catch (error) {
      console.error('Failed to submit leave request:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="leave-apply-page">
      <Card className="leave-apply-card">
        <CardHeader>
          <CardTitle>Apply for Leave</CardTitle>
        </CardHeader>
        <CardContent>
          <LeaveForm
            onSubmit={handleSubmit}
            onCancel={() => navigate('/leaves')}
            isLoading={isSubmitting}
          />
        </CardContent>
      </Card>
    </div>
  );
}
