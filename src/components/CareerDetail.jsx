import { useEffect, useState } from 'react';
import { fetchPublicCardBySlug, formatDisplayDate } from '../api/careersApi';
import { ArrowLeftIcon } from './Icons';
import JobDescriptionContent from './JobDescriptionContent';

export default function CareerDetail({ slug, initialCareer, onBack, onApply }) {
  const [career, setCareer] = useState(initialCareer || null);
  const [loading, setLoading] = useState(!initialCareer);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      if (!slug) return;
      if (!initialCareer) setLoading(true);
      setError('');
      try {
        const fresh = await fetchPublicCardBySlug(slug);
        if (active && fresh) {
          setCareer(fresh);
        }
      } catch (err) {
        if (active && !initialCareer) {
          setError(err.message || 'Unable to load job details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [slug, initialCareer]);

  const lastDateDisplay = formatDisplayDate(career?.lastDate);
  const isClosed = Boolean(career?.isExpired || career?.isApplicationClosed);

  return (
    <section className="career-detail-section">
      <div className="au-container">
        <div className="career-detail-card">
          {loading ? (
            <div className="portal-status-box">Loading opening details...</div>
          ) : error || !career ? (
            <div>
              <div className="portal-alert-error">{error || 'This opening is no longer available.'}</div>
              <div className="detail-actions">
                <button type="button" className="btn-back" onClick={onBack}>
                  <ArrowLeftIcon size={16} /> Back to Openings
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="job-heading">
                <h3>{career.title}</h3>
              </div>

              {isClosed && (
                <div className="detail-meta">
                  <span className="detail-closed-badge">
                    Applications Closed{lastDateDisplay ? ` (${lastDateDisplay})` : ''}
                  </span>
                </div>
              )}

              <JobDescriptionContent career={career} />

              <div className="detail-actions">
                <button
                  type="button"
                  className="apply_btn view-job"
                  disabled={isClosed}
                  onClick={() => onApply(career)}
                >
                  {isClosed ? 'Applications Closed' : 'Career Form'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
