import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_offer, get_application } from '../api-client';
import type { OfferResponse, ApplicationResponse } from '../types';

export default function OfferDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [offer, setOffer] = useState<OfferResponse | null>(null);
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadOffer(id);
    }
  }, [id]);

  const loadOffer = async (offerId: string) => {
    try {
      setLoading(true);
      const offerResponse = await get_offer(offerId);
      setOffer(offerResponse);
      
      if (offerResponse.application_id) {
        const appResponse = await get_application(offerResponse.application_id);
        setApplication(appResponse);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading offer...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="toast toast-error">Error: {error}</div>
        <button className="button" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }

  if (!offer) {
    return <div>Offer not found</div>;
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Offer Details</h1>
        <div>
          <button className="button" onClick={() => navigate(-1)}>Back</button>
          <button className="button button-primary" onClick={() => navigate(`/offers`)}>Edit</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h2 className="detail-section-title">Candidate Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Name</div>
            <div className="detail-field-value">{application ? application.candidate_name : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Email</div>
            <div className="detail-field-value">{application ? application.candidate_email : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Phone</div>
            <div className="detail-field-value">{application?.candidate_phone || 'Not provided'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Offer Details</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Status</div>
            <div className="detail-field-value">
              <span className={getStatusClass(offer.status)}>{offer.status}</span>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Salary</div>
            <div className="detail-field-value">{formatCurrency(offer.salary)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Bonus</div>
            <div className="detail-field-value">{offer.bonus ? formatCurrency(offer.bonus) : 'None'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Equity</div>
            <div className="detail-field-value">{offer.equity || 'None'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Start Date</div>
            <div className="detail-field-value">{formatDate(offer.start_date)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Offer Expires</div>
            <div className="detail-field-value">{formatDateTime(offer.offer_expires_at)}</div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Approval Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Approval Decision</div>
            <div className="detail-field-value">{offer.approval_decision || 'Pending'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Approved By</div>
            <div className="detail-field-value">{offer.approved_by || 'Not approved'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Approved At</div>
            <div className="detail-field-value">
              {offer.approved_at ? formatDateTime(offer.approved_at) : 'Not approved'}
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Extended At</div>
            <div className="detail-field-value">
              {offer.extended_at ? formatDateTime(offer.extended_at) : 'Not extended'}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Candidate Response</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Response</div>
            <div className="detail-field-value">{offer.candidate_response || 'Pending'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Responded At</div>
            <div className="detail-field-value">
              {offer.responded_at ? formatDateTime(offer.responded_at) : 'Not responded'}
            </div>
          </div>
        </div>

        {offer.benefits && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Benefits</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {offer.benefits}
              </div>
            </div>
          </div>
        )}

        {offer.notes && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Notes</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {offer.notes}
              </div>
            </div>
          </div>
        )}

        {offer.approval_comments && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Approval Comments</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {offer.approval_comments}
              </div>
            </div>
          </div>
        )}

        {offer.approval_conditions && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Approval Conditions</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {offer.approval_conditions}
              </div>
            </div>
          </div>
        )}

        {offer.candidate_comments && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Candidate Comments</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {offer.candidate_comments}
              </div>
            </div>
          </div>
        )}

        <div className="detail-section">
          <h2 className="detail-section-title">Metadata</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Created At</div>
            <div className="detail-field-value">{formatDateTime(offer.created_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Updated At</div>
            <div className="detail-field-value">{formatDateTime(offer.updated_at)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}