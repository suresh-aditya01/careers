export default function JobDescriptionContent({ career }) {
  return (
    <div className="job-desc">
      <h4 className="jd-subhead">Role Overview</h4>
      <p className="detail-summary">{career.note}</p>

      <h4 className="jd-subhead">Eligibility &amp; Position Details</h4>
      <ul className="detail-bullets">
        {career.items.map((item, idx) => (
          <li key={idx}>
            {item.label ? (
              <>
                <strong>{item.label}</strong> {item.text}
              </>
            ) : (
              item.text
            )}
          </li>
        ))}
      </ul>

      {career.responsibilities?.length > 0 && (
        <>
          <h4 className="jd-subhead">Key Responsibilities</h4>
          <ul className="detail-bullets">
            {career.responsibilities.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

