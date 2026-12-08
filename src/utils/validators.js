/**
 * Form field validators and application reference / printable summary helpers.
 */

export const isEmpty = (value) =>
  value === undefined || value === null || value.toString().trim() === '';

export const isValidDotsHyphens = (value) => /^[a-zA-Z\s.-]*$/.test(value);

export const isValidPan = (value) =>
  /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value ? value.trim() : '');

export const isValidPhone = (value) => /^[6-9]\d{9}$/.test(value ? value.trim() : '');

export const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value ? value.trim() : '');

export const isValidPincode = (value) => /^\d{6}$/.test(value ? value.trim() : '');

export function calculateAge(dobString) {
  if (!dobString) return null;
  const today = new Date();
  const birthDate = new Date(dobString);
  if (Number.isNaN(birthDate.getTime())) return null;

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

export function generateApplicationId(prefix = 'AU') {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  return `${prefix}${yy}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates and downloads a clean HTML application report for the submitted application.
 */
export function downloadApplicationReport(formData, roleTitle) {
  const rows = Object.entries(formData)
    .filter(([key, val]) => {
      if (key === 'attachment') return false;
      if (Array.isArray(val)) return val.length > 0;
      return !isEmpty(val);
    })
    .map(([key, val]) => {
      const displayVal = Array.isArray(val) ? val.join(', ') : val;
      return `<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(displayVal)}</td></tr>`;
    })
    .join('');

  const attachmentRow = formData.attachment?.name
    ? `<tr><th>Resume File</th><td>${escapeHtml(formData.attachment.name)}</td></tr>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Application_${escapeHtml(formData.Applicationid)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1f2937; margin: 32px; }
    .banner { background: rgb(11, 35, 59); color: #fff; padding: 20px 24px; border-radius: 8px; margin-bottom: 20px; }
    .banner h1 { margin: 0 0 4px; font-size: 20px; }
    .banner p { margin: 0; font-size: 13px; color: rgba(255, 255, 255, 0.9); }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; font-size: 13px; }
    th { background: #f4f6f9; width: 32%; color: rgb(11, 35, 59); text-transform: capitalize; }
    .footer { margin-top: 24px; font-size: 12px; color: #6b7280; text-align: center; }
  </style>
</head>
<body>
  <div class="banner">
    <h1>Aditya University — ${escapeHtml(roleTitle)}</h1>
    <p>Application Reference ID: ${escapeHtml(formData.Applicationid)}</p>
  </div>
  <table>
    ${rows}
    ${attachmentRow}
  </table>
  <p class="footer">Aditya University Careers Portal — Generated on ${escapeHtml(new Date().toLocaleString())}</p>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Application_${formData.Applicationid}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
