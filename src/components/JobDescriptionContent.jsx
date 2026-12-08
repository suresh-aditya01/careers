/**
 * Parses multiline section text into paragraphs, bullets (`* ` / `- `), and nested sub-bullets (`  * ` / `  - `).
 */
function parseDetailBlocks(rawContent) {
  const lines = String(rawContent || '').split(/\r?\n/);
  const blocks = [];
  let currentList = null;

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      blocks.push({ type: 'list', items: currentList.items });
    }
    currentList = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\t/g, '  ');
    if (!line.trim()) {
      flushList();
      continue;
    }

    const subMatch = line.match(/^(?:\s{2,}(?:\*|-|•)\s+|--\s+)(.+)$/);
    if (subMatch) {
      if (!currentList) currentList = { items: [] };
      const text = subMatch[1].trim();
      if (currentList.items.length === 0) {
        currentList.items.push({ text, children: [] });
      } else {
        currentList.items[currentList.items.length - 1].children.push(text);
      }
      continue;
    }

    const bulletMatch = line.match(/^\s*(?:\*|-|•)\s+(.+)$/);
    if (bulletMatch) {
      if (!currentList) currentList = { items: [] };
      currentList.items.push({ text: bulletMatch[1].trim(), children: [] });
      continue;
    }

    flushList();
    blocks.push({ type: 'paragraph', text: line.trim() });
  }

  flushList();
  return blocks;
}

function isFooterNoteSection(sec) {
  if (!sec) return false;
  if (sec.key === 'footer_note') return true;
  return /^footer\s*note$/i.test(String(sec.title || '').trim());
}

function renderParsedBlocks(blocks) {
  return blocks.map((blk, bIdx) => {
    if (blk.type === 'paragraph') {
      return (
        <p key={bIdx} className="detail-summary">
          {blk.text}
        </p>
      );
    }

    return (
      <ul key={bIdx} className="detail-bullets">
        {blk.items.map((item, iIdx) => (
          <li key={iIdx}>
            <span>{item.text}</span>
            {item.children?.length > 0 && (
              <ul className="detail-sub-bullets">
                {item.children.map((sub, subIdx) => (
                  <li key={subIdx}>{sub}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    );
  });
}

export default function JobDescriptionContent({ career }) {
  if (!career) return null;

  const customSections = Array.isArray(career.detailSections)
    ? [...career.detailSections]
        .filter((s) => String(s?.title || '').trim() || String(s?.content || '').trim())
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];

  if (customSections.length > 0) {
    return (
      <div className="jd-content">
        {career.subtitle && <p className="detail-division">{career.subtitle}</p>}

        {customSections.map((sec, sIdx) => {
          const headingText = String(sec.title || '').trim();
          const blocks = parseDetailBlocks(sec.content);

          if (isFooterNoteSection(sec)) {
            return (
              <div key={sec.id || sIdx} className="detail-custom-block">
                {renderParsedBlocks(blocks)}
              </div>
            );
          }

          if (sec.layout === 'inline' && blocks.length === 1 && blocks[0].type === 'paragraph') {
            return (
              <p key={sec.id || sIdx} className="detail-summary">
                {headingText && <strong>{headingText.endsWith(':') ? `${headingText} ` : `${headingText}: `}</strong>}
                {blocks[0].text}
              </p>
            );
          }

          return (
            <div key={sec.id || sIdx} className="detail-custom-block">
              {headingText && (
                <h4 className="detail-block-heading">
                  {headingText.endsWith(':') ? headingText : `${headingText}:`}
                </h4>
              )}
              {renderParsedBlocks(blocks)}
            </div>
          );
        })}
      </div>
    );
  }

  // Fallback for legacy cards created before detailSections
  const summaryText = career.description || career.note || '';
  const bullets =
    Array.isArray(career.highlights) && career.highlights.length > 0
      ? career.highlights
      : Array.isArray(career.items)
        ? career.items
        : [];

  return (
    <div className="jd-content">
      {career.subtitle && <p className="detail-division">{career.subtitle}</p>}

      {career.eligibility && (
        <p className="detail-summary">
          <strong>Eligibility:</strong> {career.eligibility}
        </p>
      )}

      {career.qualification && (
        <p className="detail-summary">
          <strong>Qualification:</strong> {career.qualification}
        </p>
      )}

      {career.skillsRequired && (
        <p className="detail-summary">
          <strong>Skills Required:</strong> {career.skillsRequired}
        </p>
      )}

      {career.preferredLanguage && (
        <p className="detail-summary">
          <strong>Preferred Language:</strong> {career.preferredLanguage}
        </p>
      )}

      {bullets.length > 0 && (
        <ul className="detail-bullets">
          {bullets.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}

      {summaryText && <p className="detail-summary">{summaryText}</p>}

      {career.footerNote && <p className="detail-footer-note">{career.footerNote}</p>}
    </div>
  );
}
