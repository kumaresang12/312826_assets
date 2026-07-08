import { useState } from 'react'

export default function SubmitPage() {
  const [submitted, setSubmitted] = useState(false)

  if (submitted) {
    return (
      <div className="page-header" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <h1 className="page-title">Application Submitted!</h1>
        <p className="page-subtitle">
          Your loan application has been successfully submitted. 
          We will review your application and contact you within 2-3 business days.
        </p>
        <div style={{ marginTop: '2rem' }}>
          <a href="/loan-applications" className="btn">
            View Applications
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="page-header" style={{ textAlign: 'center', paddingTop: '4rem' }}>
      <h1 className="page-title">Submit Application</h1>
      <p className="page-subtitle">
        Please review your application and submit when ready.
      </p>
      <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <a href="/loan-applications" className="btn btn-secondary">
          Back to Applications
        </a>
        <button 
          onClick={() => setSubmitted(true)}
          className="btn btn-success"
        >
          Submit Application
        </button>
      </div>
    </div>
  )
}