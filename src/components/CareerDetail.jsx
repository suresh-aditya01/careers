import { ArrowLeftIcon } from './Icons';
import JobDescriptionContent from './JobDescriptionContent';

export default function CareerDetail({ career, onBack, onApply }) {
  return (
    <section className="career-detail-section">
      <div className="au-container">
        <div className="career-detail-card">
          <div className="job-heading">
            <div className="left-content">
              <h3>{career.title}</h3>
              <p className="detail-meta">
                <span>{career.subtitle}</span>
                <span className="detail-meta-sep">|</span>
                <span>
                  <strong>Posted Date : </strong>
                  {career.postedDate}
                </span>
                <span className="detail-meta-sep">|</span>
                <span className="job_openings">
                  <strong>Openings : </strong>
                  {career.openings}
                </span>
              </p>
            </div>
          </div>

          <JobDescriptionContent career={career} />

          <div className="detail-actions">
            <button type="button" className="apply_btn view-job" onClick={onBack}>
              <ArrowLeftIcon size={13} /> Back to Openings
            </button>
            <button type="button" className="apply_btn" onClick={() => onApply(career.id)}>
              Apply Now
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
