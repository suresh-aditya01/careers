import { getPdfDownloadUrl } from '../api/careersApi';
import { downloadApplicationReport } from '../utils/validators';
import { ArrowLeftIcon, DownloadIcon } from './Icons';

export default function SuccessScreen({ refid, formData, roleTitle, pdfUrl, onBackToCareers }) {
  const handleDownload = () => {
    const resolvedPdfUrl = getPdfDownloadUrl(pdfUrl);
    if (resolvedPdfUrl) {
      window.open(resolvedPdfUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    downloadApplicationReport(formData, roleTitle);
  };

  return (
    <div style={{ padding: '44px 16px 72px', backgroundColor: '#e7f1f2' }}>
      <div
        className="au-container"
        style={{ maxWidth: 680, background: '#fff', boxShadow: '0 6px 24px rgba(11,35,59,0.06)' }}
      >
        <div className="su-hero">
          <div className="su-icon-wrap">
            <svg viewBox="0 0 80 80" width="80" height="80">
              <circle className="su-circle-anim" cx="40" cy="40" r="35" />
              <polyline className="su-tick" points="25,41 35,52 56,29" />
            </svg>
          </div>
          <h3
            className="su-fade su-d0"
            style={{ color: '#fff', fontSize: 22, fontWeight: 500, margin: '0 0 6px' }}
          >
            Application Submitted!
          </h3>
          <p className="su-fade su-d1" style={{ color: '#a8c0da', fontSize: 13.5, margin: 0 }}>
            Thank you for applying to Aditya University. Our recruitment team will review your profile.
          </p>
        </div>

        <div className="su-divider" />

        <div className="su-body">
          <div className="su-ref-box su-fade su-d2">
            <p className="su-ref-label">Application Reference ID</p>
            <p className="su-ref-value">{refid}</p>
          </div>

          <button type="button" className="su-btn-dl su-fade su-d3" onClick={handleDownload}>
            <DownloadIcon size={16} />
            Download Application Report
          </button>

          <button type="button" className="su-btn-home su-fade su-d4" onClick={onBackToCareers}>
            <ArrowLeftIcon size={15} />
            Back to Careers
          </button>

          <p
            className="su-fade su-d5"
            style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', margin: '14px 0 0' }}
          >
            Please keep your Application Reference ID safe for future correspondence.
          </p>
        </div>
      </div>
    </div>
  );
}
