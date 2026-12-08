import { ArrowRightIcon, RoleIcon } from './Icons';

export default function CareerCard({ card, onApply }) {
  return (
    <article className={`recruit-card ${card.theme}`}>
      <div className="recruit-card-header">
        <div className={`recruit-card-icon ${card.theme}`}>
          <RoleIcon type={card.icon} />
        </div>
        <div>
          <h3 className="recruit-card-title">{card.title}</h3>
          <p className="recruit-card-subtitle">{card.subtitle}</p>
        </div>
      </div>

      <div className="recruit-card-body">
        <ul>
          {card.items.map((item, idx) => (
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
        <p className="card-note">{card.note}</p>
      </div>

      <div className="recruit-card-footer">
        <button
          type="button"
          className={`apply-btn ${card.theme}`}
          onClick={() => onApply(card.id)}
        >
          Apply Now <ArrowRightIcon />
        </button>
      </div>
    </article>
  );
}
