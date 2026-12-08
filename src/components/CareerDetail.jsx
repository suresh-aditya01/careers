import { useEffect, useState } from 'react';
import {
  fetchPublicCardBySlug,
  formatDisplayDate,
  getCachedPublicCard,
  prefetchPublicCardForm,
} from '../api/careersApi';
import { ArrowLeftIcon } from './Icons';
import JobDescriptionContent from './JobDescriptionContent';

export default function CareerDetail({ slug, initialCareer, onBack, onApply }) {
  const [career, setCareer] = useState(() => initialCareer || getCachedPublicCard(slug));
  const [resolved, setResolved] = useState(() => Boolean(initialCareer || getCachedPublicCard(slug)));
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      if (!slug) return;
      try {
        const fresh = await fetchPublicCardBySlug(slug);
        if (active && fresh) {
          setCareer(fresh);
          setError('');
          if (!fresh.isExpired && !fresh.isApplicationClosed) {
            prefetchPublicCardForm(fresh.slug);
          }
        }
      } catch (err) {
        if (active && !initialCareer && !getCachedPublicCard(slug)) {
          setError(err.message || 'Unable to load job details.');
        }
      } finally {
        if (active) setResolved(true);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [slug, initialCareer]);

  const displayedCareer = career || initialCareer || getCachedPublicCard(slug);
  const lastDateDisplay = formatDisplayDate(displayedCareer?.lastDate);
  const isClosed = Boolean(displayedCareer?.isExpired || displayedCareer?.isApplicationClosed);

  return (
    <section className="career-detail-section">
      <div className="au-container">
        <div className="career-detail-card">
          {!displayedCareer && !resolved && !error ? (
            <div className="portal-skeleton-detail" aria-hidden="true">
              <div className="portal-skeleton-line portal-skeleton-heading" />
              <div className="portal-skeleton-line portal-skeleton-para" />
              <div className="portal-skeleton-line portal-skeleton-para short" />
              <div className="portal-skeleton-line portal-skeleton-para" />
              <div className="portal-skeleton-btn" style={{ marginTop: 18 }} />
            </div>
          ) : !displayedCareer ? (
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
                <h3>{displayedCareer.title}</h3>
              </div>

              {isClosed && (
                <div className="detail-meta">
                  <span className="detail-closed-badge">
                    Applications Closed{lastDateDisplay ? ` (${lastDateDisplay})` : ''}
                  </span>
                </div>
              )}

              <JobDescriptionContent career={displayedCareer} />

              <div className="detail-actions">
                <button
                  type="button"
                  className="apply_btn view-job"
                  disabled={isClosed}
                  onMouseEnter={() => {
                    if (!isClosed) prefetchPublicCardForm(displayedCareer.slug);
                  }}
                  onFocus={() => {
                    if (!isClosed) prefetchPublicCardForm(displayedCareer.slug);
                  }}
                  onClick={() => onApply(displayedCareer)}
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
