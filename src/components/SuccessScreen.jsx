import { ArrowLeftIcon, DownloadIcon } from './Icons';
import { downloadApplicationReport } from '../utils/validators';

export default function SuccessScreen({ refid, formData, roleTitle, onBack }) {
  return (
    <div>
      <div className="su-hero">
        <div className="su-icon-wrap">
          <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="3"
            />
            <circle className="su-circle-anim" cx="40" cy="40" r="34" />
            <polyline className="su-tick" points="24,41 35,53 56,28" />
          </svg>
        </div>
        <h2
          className="su-fade su-d0"
          style={{ color: '#fff', fontSize: 19, fontWeight: 500, margin: '0 0 5px' }}
        >
          Application Submitted!
        </h2>
        <p className="su-fade su-d1" style={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: 13, margin: 0 }}>
          Our HR team will get back to you shortly
        </p>
      </div>

      <div className="su-divider" />

      <div className="su-body">
        <div className="su-fade su-d2 su-ref-box">
          <p className="su-ref-label">Application Reference ID</p>
          <p className="su-ref-value">{refid}</p>
        </div>

        <p
          className="su-fade su-d3"
          style={{
            fontSize: 12.5,
            color: '#6b7a90',
            textAlign: 'center',
            lineHeight: 1.6,
            marginBottom: '1.2rem',
          }}
        >
          Please save your reference ID — you&apos;ll need it to track your application status.
        </p>

        <div className="su-fade su-d4">
          <button
            type="button"
            className="su-btn-dl"
            onClick={() => downloadApplicationReport(formData, roleTitle)}
          >
            <DownloadIcon /> Download Application Report
          </button>
        </div>

        <div className="su-fade su-d5">
          <button type="button" className="su-btn-home" onClick={onBack}>
            <ArrowLeftIcon size={13} /> Back to Careers
          </button>
        </div>
      </div>
    </div>
  );
}
