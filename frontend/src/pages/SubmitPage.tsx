import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_lead, submit_lead_for_review } from '../api-client';
import type { LeadCreate, Industry, LeadSource, BudgetRange, Timeline, ProductInterest, DecisionAuthority } from '../types';
import { INDUSTRY_OPTIONS, LEAD_SOURCE_OPTIONS, BUDGET_RANGE_OPTIONS, TIMELINE_OPTIONS, PRODUCT_INTEREST_OPTIONS, DECISION_AUTHORITY_OPTIONS } from '../types';
const calculateQualityScore = (form: LeadCreate): { total: number; breakdown: { field: number; budget: number; timeline: number; authority: number }; missing: string[] } => {
  const missing: string[] = [];
  let fieldScore = 0;
  if (form.full_name) fieldScore += 5; else missing.push('full_name');
  if (form.email) fieldScore += 5; else missing.push('email');
  if (form.phone) fieldScore += 5; else missing.push('phone');
  if (form.company_name) fieldScore += 5; else missing.push('company_name');
  if (form.industry) fieldScore += 5; else missing.push('industry');
  if (form.lead_source) fieldScore += 5; else missing.push('lead_source');
  if (form.product_interest) fieldScore += 5; else missing.push('product_interest');
  if (form.qualification_notes && form.qualification_notes.length >= 50) fieldScore += 5; else missing.push('qualification_notes');
  const budgetScores: Record<BudgetRange, number> = { under_10k: 5, '10k_50k': 10, '50k_100k': 15, '100k_500k': 20, over_500k: 25 };
  const budgetScore = form.budget_range ? budgetScores[form.budget_range] : 0;
  if (!form.budget_range) missing.push('budget_range');
  const timelineScores: Record<Timeline, number> = { immediate: 20, '1_3_months': 15, '3_6_months': 10, '6_12_months': 5, over_12_months: 2 };
  const timelineScore = form.timeline ? timelineScores[form.timeline] : 0;
  if (!form.timeline) missing.push('timeline');
  const authorityScores: Record<DecisionAuthority, number> = { decision_maker: 15, influencer: 10, evaluator: 5, end_user: 2 };
  const authorityScore = form.decision_authority ? authorityScores[form.decision_authority] : 0;
  if (!form.decision_authority) missing.push('decision_authority');
  return { total: fieldScore + budgetScore + timelineScore + authorityScore, breakdown: { field: fieldScore, budget: budgetScore, timeline: timelineScore, authority: authorityScore }, missing };
};
export default function SubmitPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<LeadCreate>({
    full_name: '', email: '', phone: '', company_name: '', industry: '' as Industry, lead_source: '' as LeadSource,
    budget_range: '' as BudgetRange, timeline: '' as Timeline, product_interest: '' as ProductInterest,
    decision_authority: '' as DecisionAuthority, qualification_notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const score = calculateQualityScore(form);
  const isValid = score.missing.length === 0 && form.qualification_notes.length >= 50;
  const handleChange = (key: keyof LeadCreate, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await create_lead(form);
      setToast({ message: 'Lead saved as draft', type: 'success' });
      setTimeout(() => navigate('/leads'), 1500);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleSubmitForReview = async () => {
    setSubmitting(true);
    try {
      const lead = await create_lead(form);
      await submit_lead_for_review(lead.id);
      setToast({ message: 'Lead submitted for review', type: 'success' });
      setTimeout(() => navigate('/leads'), 1500);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const getScoreClass = (s: number) => s >= 70 ? 'score-high' : s >= 50 ? 'score-medium' : 'score-low';
  const getBarColor = (s: number) => s >= 70 ? 'var(--success)' : s >= 50 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Lead</h1>
      </div>
      <div className="lead-form-container">
        <div className="card">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Full Name</label>
              <input type="text" className="form-input" value={form.full_name} onChange={(e) => handleChange('full_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label required">Email</label>
              <input type="email" className="form-input" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Phone</label>
              <input type="text" className="form-input" value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label required">Company Name</label>
              <input type="text" className="form-input" value={form.company_name} onChange={(e) => handleChange('company_name', e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Industry</label>
              <select className="form-select" value={form.industry} onChange={(e) => handleChange('industry', e.target.value)}>
                <option value="">Select industry</option>
                {INDUSTRY_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Lead Source</label>
              <select className="form-select" value={form.lead_source} onChange={(e) => handleChange('lead_source', e.target.value)}>
                <option value="">Select source</option>
                {LEAD_SOURCE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Budget Range</label>
              <select className="form-select" value={form.budget_range} onChange={(e) => handleChange('budget_range', e.target.value)}>
                <option value="">Select budget</option>
                {BUDGET_RANGE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Timeline</label>
              <select className="form-select" value={form.timeline} onChange={(e) => handleChange('timeline', e.target.value)}>
                <option value="">Select timeline</option>
                {TIMELINE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label required">Product Interest</label>
              <select className="form-select" value={form.product_interest} onChange={(e) => handleChange('product_interest', e.target.value)}>
                <option value="">Select product</option>
                {PRODUCT_INTEREST_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Decision Authority</label>
              <select className="form-select" value={form.decision_authority} onChange={(e) => handleChange('decision_authority', e.target.value)}>
                <option value="">Select authority</option>
                {DECISION_AUTHORITY_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label required">Qualification Notes</label>
            <textarea className="form-textarea" value={form.qualification_notes} onChange={(e) => handleChange('qualification_notes', e.target.value)} placeholder="Enter at least 50 characters..." />
            <div className="form-hint">{form.qualification_notes.length}/50 minimum characters</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <button className="btn btn-secondary" onClick={handleSaveDraft} disabled={saving || submitting}>
              {saving ? 'Saving...' : 'Save as Draft'}
            </button>
            <button className="btn btn-primary" onClick={handleSubmitForReview} disabled={!isValid || saving || submitting}>
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </button>
          </div>
        </div>
        <div>
          <div className="quality-panel">
            <div className="quality-header">
              <span className="quality-title">Quality Score</span>
              <span className={`quality-score-display ${getScoreClass(score.total)}`} style={{ color: getBarColor(score.total) }}>{score.total}</span>
            </div>
            <div className="quality-bar">
              <div className="quality-bar-fill" style={{ width: `${score.total}%`, background: getBarColor(score.total) }} />
            </div>
            <div className="quality-breakdown">
              <div className="quality-item"><span>Field Completeness</span><span>{score.breakdown.field}/40</span></div>
              <div className="quality-item"><span>Budget</span><span>{score.breakdown.budget}/25</span></div>
              <div className="quality-item"><span>Timeline</span><span>{score.breakdown.timeline}/20</span></div>
              <div className="quality-item"><span>Authority</span><span>{score.breakdown.authority}/15</span></div>
            </div>
            {score.missing.length > 0 && (
              <div style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
                <div style={{ color: 'var(--danger)', fontWeight: 500 }}>Missing fields:</div>
                <ul style={{ marginLeft: '1rem', color: 'var(--text-muted)' }}>
                  {score.missing.map((f) => <li key={f}>{f.replace(/_/g, ' ')}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}