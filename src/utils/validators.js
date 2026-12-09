 /**
 * Form field validators, live input guards, and printable summary helpers.
 */

const NON_INPUT_TYPES = new Set(['heading', 'divider', 'paragraph']);

const PHONE_KEY_SET = new Set([
  'phone',
  'altphone',
  'alt_phone',
  'alternate_mobile',
  'alternate_phone',
  'mobile',
  'mobile_number',
  'phone_number',
  'contact_number',
  'whatsapp',
]);

const PAN_KEY_SET = new Set(['panno', 'pan', 'pan_number', 'pan_no', 'pancard']);
const PIN_KEY_SET = new Set(['pincode', 'pin_code', 'postal_code', 'zip', 'zipcode']);
const YEAR_KEY_SET = new Set(['ugpass', 'pgpass', 'phdpassyear', 'passing_year', 'year_of_passing']);
const CGPA_KEY_SET = new Set(['ugcgpa', 'cgpa', 'percentage', 'ug_percentage', 'pg_percentage']);

const NAME_KEY_SET = new Set([
  'fullname',
  'full_name',
  'first_name',
  'last_name',
  'middle_name',
  'name',
  'applicant_name',
  'candidate_name',
  'father_name',
  'mother_name',
  'spouse_name',
  'guardian_name',
]);

const LETTERS_ONLY_KEY_SET = new Set([
  ...NAME_KEY_SET,
  'nationality',
  'city',
  'dist',
  'district',
  'state',
  'country',
  'place',
  'ugspecialization',
  'specialization',
  'branch_pg',
  'branch_pg_ma',
  'pg_other',
  'ug_other',
  'institution_ug',
  'university_ug',
  'institution_pg',
  'university_pg',
  'phddept',
  'phduniversity',
  'seldepspc',
  'designation',
  'designation_held',
  'role_held',
]);

const ALLOW_DIGITS_TEXT_HINT =
  /address|street|door|flat|pan|pin|zip|code|year|pass|cgpa|pct|percent|score|marks|rank|package|ctc|salary|stipend|count|no_of|students|recruiters|drives|exp|duration|period|date|url|link|linkedin|github|portfolio|email|mail|phone|mobile|skill|certif|award|project|remark|note|reason|summary|desc|\bid\b/i;

export const isEmpty = (value) => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return !String(value.url || '').trim();
  return false;
};

export const isValidDotsHyphens = (value) => /^[a-zA-Z\s.-]*$/.test(value);

export const isValidPan = (value) =>
  /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value ? value.trim().toUpperCase() : '');

export const isValidPhone = (value) => /^[6-9]\d{9}$/.test(value ? value.trim() : '');

export const isValidEmail = (value) =>
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value ? value.trim() : '');

export const isValidPincode = (value) => /^[1-9][0-9]{5}$/.test(value ? value.trim() : '');

export function calculateAge(dobString) {
  if (!dobString) return '';
  const today = new Date();
  const birthDate = new Date(dobString);
  if (Number.isNaN(birthDate.getTime())) return '';

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age >= 0 ? String(age) : '';
}

export function detectSemanticKind(field) {
  const type = String(field?.type || 'text').toLowerCase();
  const key = String(field?.name || '').trim().toLowerCase();
  const label = String(field?.label || '').trim();

  if (type === 'phone' || PHONE_KEY_SET.has(key) || /\b(mobile|phone|whatsapp|contact\s*no)\b/i.test(label)) {
    return 'phone';
  }
  if (type === 'email' || key === 'email' || key === 'applicant_email' || key === 'mail') {
    return 'email';
  }
  if (PAN_KEY_SET.has(key) || /\bpan(\s*card|\s*no|\s*number)?\b/i.test(label)) {
    return 'pan';
  }
  if (PIN_KEY_SET.has(key) || /\bpin\s*code|\bpostal\s*code\b/i.test(label)) {
    return 'pincode';
  }
  if (type === 'url' || key === 'linkedin' || /\b(linkedin|portfolio|website|github)\s*(url|link|profile)?\b/i.test(label)) {
    return 'url';
  }
  if (YEAR_KEY_SET.has(key) || (type === 'text' && /\byear\s*of\s*passing\b|\bpassing\s*year\b/i.test(label))) {
    return 'year';
  }
  if (CGPA_KEY_SET.has(key) || (type === 'text' && /\b(cgpa|percentage)\b/i.test(label) && !/placed|placement/i.test(label))) {
    return 'cgpa';
  }
  if (type === 'date' || key === 'dob') {
    return key === 'dob' || /date\s*of\s*birth|\bdob\b/i.test(label) ? 'dob' : 'date';
  }
  if (
    (type === 'number' || type === 'text') &&
    (/(^|_)exp$|experience/i.test(key) || /\bexperience\b/i.test(label)) &&
    !/expected|salary|ctc|pay|stipend|package|mnc|detail|certificate/i.test(`${key} ${label}`)
  ) {
    return 'experience';
  }
  if (type === 'number') {
    return 'number';
  }
  if (type === 'text') {
    if (NAME_KEY_SET.has(key)) {
      return 'person_name';
    }
    if (LETTERS_ONLY_KEY_SET.has(key)) {
      return 'letters_only';
    }
    if (
      !ALLOW_DIGITS_TEXT_HINT.test(key) &&
      !ALLOW_DIGITS_TEXT_HINT.test(label) &&
      /\b(name|nationality|city|district|state|country|specialization|university|institution|designation)\b/i.test(
        label
      )
    ) {
      return /\b(full\s*name|candidate\s*name|applicant\s*name|father'?s?\s*name|mother'?s?\s*name)\b/i.test(label)
        ? 'person_name'
        : 'letters_only';
    }
  }
  return type;
}

/**
 * Enforces real-time character restrictions (digits-only on phone/PIN/year, no digits on names/letters fields, uppercase PAN).
 */
export function sanitizeFieldInput(field, rawValue) {
  if (typeof rawValue !== 'string') return rawValue;
  const kind = detectSemanticKind(field);

  if (kind === 'experience') {
    const cleaned = rawValue.replace(/[^0-9.]/g, '');
    const dotIdx = cleaned.indexOf('.');
    if (dotIdx !== -1) {
      const intPart = cleaned.slice(0, dotIdx).slice(0, 2);
      const decPart = cleaned.slice(dotIdx + 1).replace(/\./g, '').slice(0, 1);
      return `${intPart}.${decPart}`;
    }
    return cleaned.slice(0, 2);
  }
  if (kind === 'phone') {
    return rawValue.replace(/\D/g, '').slice(0, 10);
  }
  if (kind === 'pan') {
    return rawValue.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  }
  if (kind === 'pincode') {
    return rawValue.replace(/\D/g, '').slice(0, 6);
  }
  if (kind === 'year') {
    return rawValue.replace(/\D/g, '').slice(0, 4);
  }
  if (kind === 'email') {
    return rawValue.replace(/\s+/g, '');
  }
  if (kind === 'person_name' || kind === 'letters_only') {
    return rawValue.replace(/\d/g, '');
  }
  return rawValue;
}

export function validateSingleField(field, rawVal) {
  const label = field?.label || field?.name || 'This field';
  const kind = detectSemanticKind(field);

  if (field?.type === 'dynamic_department' && field?.hasDepartments === false) {
    return '';
  }

  if (isEmpty(rawVal)) {
    return field?.required ? `${label} is required.` : '';
  }

  if (field?.type === 'checkbox') {
    const hasOpts = Array.isArray(field.options) && field.options.length > 0;
    if (field.required && hasOpts && (!Array.isArray(rawVal) || rawVal.length === 0)) {
      return `Please select at least one option for ${label}.`;
    }
    if (field.required && !hasOpts && rawVal !== true) {
      return `${label} must be accepted.`;
    }
    return '';
  }

  if (field?.type === 'file') {
    return '';
  }

  const strVal = String(rawVal).trim();

  if (kind === 'phone') {
    const digits = strVal.replace(/[\s\-()+]/g, '');
    if (/[a-zA-Z]/.test(strVal) || !/^\d+$/.test(digits)) {
      return `${label} must contain numbers only (no text or symbols).`;
    }
    if (digits.length !== 10) {
      return `${label} must be exactly 10 digits.`;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return `Enter a valid 10-digit ${label} starting with 6, 7, 8, or 9.`;
    }
  } else if (kind === 'email') {
    if (!isValidEmail(strVal)) {
      return 'Enter a valid email address (e.g., name@example.com).';
    }
  } else if (kind === 'pan') {
    if (!isValidPan(strVal)) {
      return 'Enter a valid 10-character PAN number (e.g., ABCDE1234F).';
    }
  } else if (kind === 'pincode') {
    if (!isValidPincode(strVal)) {
      return 'Enter a valid 6-digit Indian PIN code.';
    }
  } else if (kind === 'person_name') {
    if (/\d/.test(strVal)) {
      return `Numbers are not allowed in ${label}.`;
    }
    if (!/^[A-Za-z][A-Za-z\s.'-]{1,}$/.test(strVal)) {
      return `Enter a valid ${label} using letters only (minimum 2 characters, no numbers).`;
    }
  } else if (kind === 'letters_only') {
    if (/\d/.test(strVal)) {
      return `Numbers are not allowed in ${label}.`;
    }
    if (!/[A-Za-z]/.test(strVal) || !/^[A-Za-z\s.,'&()/-]+$/.test(strVal)) {
      return `Enter valid text in ${label} (letters only, no numbers).`;
    }
  } else if (kind === 'year') {
    const yr = Number(strVal);
    const maxYear = new Date().getFullYear() + 1;
    if (!/^\d{4}$/.test(strVal) || yr < 1960 || yr > maxYear) {
      return `Enter a valid 4-digit year (1960–${maxYear}).`;
    }
  } else if (kind === 'cgpa') {
    const cleanNum = strVal.replace(/%$/, '').trim();
    if (!/^\d+(\.\d{1,2})?$/.test(cleanNum)) {
      return 'Enter a valid numeric CGPA (0–10) or Percentage (0–100).';
    }
    const num = Number(cleanNum);
    if (num <= 0 || num > 100) {
      return 'Value must be greater than 0 and at most 100 (CGPA 0–10 or % 0–100).';
    }
  } else if (kind === 'url') {
    try {
      const candidate = /^https?:\/\//i.test(strVal) ? strVal : `https://${strVal}`;
      const parsed = new URL(candidate);
      if (/\s/.test(strVal) || !parsed.hostname || !parsed.hostname.includes('.')) {
        return `Enter a valid ${label} URL (e.g., https://www.example.com).`;
      }
      if (String(field?.name || '').toLowerCase() === 'linkedin' && !/linkedin\.com/i.test(parsed.hostname)) {
        return 'Enter a valid LinkedIn profile URL (e.g., https://www.linkedin.com/in/username).';
      }
    } catch {
      return `Enter a valid ${label} URL (e.g., https://www.example.com).`;
    }
  } else if (kind === 'dob' || kind === 'date') {
    const parsed = new Date(strVal);
    if (Number.isNaN(parsed.getTime())) {
      return `Enter a valid date for ${label}.`;
    }
    if (kind === 'dob') {
      const today = new Date();
      if (parsed > today) {
        return 'Date of birth cannot be in the future.';
      }
      const ageNum = Number(calculateAge(strVal));
      if (Number.isNaN(ageNum) || ageNum < 18) {
        return 'Applicant must be at least 18 years old.';
      }
      if (ageNum > 80) {
        return 'Please enter a valid date of birth.';
      }
    }
  } else if (kind === 'experience') {
    if (!/^\d{1,2}(\.\d)?$/.test(strVal)) {
      return `${label} must be up to 2 digits and 1 decimal place (e.g., 2 or 2.5).`;
    }
    const num = Number(strVal);
    if (num > 60) {
      return 'Experience cannot exceed 60 years.';
    }
    if (field.max !== undefined && field.max !== null && field.max !== '' && num > Number(field.max)) {
      return `${label} cannot be greater than ${field.max}.`;
    }
  } else if (kind === 'number') {
    const num = Number(strVal);
    if (Number.isNaN(num) || !Number.isFinite(num)) {
      return `${label} must be a valid number.`;
    }
    const effectiveMin =
      field.min !== undefined && field.min !== null && field.min !== '' ? Number(field.min) : 0;
    if (num < effectiveMin) {
      return `${label} cannot be less than ${effectiveMin}.`;
    }
    if (field.max !== undefined && field.max !== null && field.max !== '' && num > Number(field.max)) {
      return `${label} cannot be greater than ${field.max}.`;
    }
  }

  if (field?.type === 'text' || field?.type === 'textarea') {
    if (field.minLength && strVal.length < Number(field.minLength)) {
      return `Minimum length is ${field.minLength} characters.`;
    }
    if (field.maxLength && strVal.length > Number(field.maxLength)) {
      return `Maximum length is ${field.maxLength} characters.`;
    }
  }

  if (field?.validationRule && String(field.validationRule).trim()) {
    try {
      const regex = new RegExp(field.validationRule);
      if (!regex.test(strVal)) {
        return field.errorMessage || `Invalid format for ${label}.`;
      }
    } catch {
      // Ignore malformed admin regex
    }
  }

  return '';
}

export function isOtherOptionValue(val) {
  return /^(other|others)(\s*\(.*\))?$/i.test(String(val ?? '').trim());
}

export function isOtherOptionSelected(field, val) {
  const fieldName = String(field?.name || '').trim().toLowerCase();
  const fieldLabel = String(field?.label || '').trim().toLowerCase();
  if (fieldName === 'gender' || /\bgender\b/i.test(fieldLabel)) return false;

  const type = String(field?.type || '').toLowerCase();
  const isChoiceField =
    type === 'select' ||
    type === 'radio' ||
    type.startsWith('dynamic_') ||
    (type === 'checkbox' && Array.isArray(field?.options) && field.options.length > 0);
  if (!isChoiceField) return false;
  if (Array.isArray(val)) return val.some(isOtherOptionValue);
  return isOtherOptionValue(val);
}

export function isConditionalRuleMatched(rule, values) {
  if (!rule || !rule.enabled || !rule.dependsOn || !Array.isArray(rule.values) || rule.values.length === 0) {
    return true;
  }
  const actual = values ? values[rule.dependsOn] : undefined;
  if (actual === undefined || actual === null || actual === '') {
    return false;
  }
  const expectedSet = new Set(
    rule.values.map((v) => String(v ?? '').trim().toLowerCase()).filter(Boolean)
  );
  if (expectedSet.size === 0) return true;
  if (Array.isArray(actual)) {
    return actual.some((v) => expectedSet.has(String(v ?? '').trim().toLowerCase()));
  }
  return expectedSet.has(String(actual).trim().toLowerCase());
}

export function isSectionVisible(section, values) {
  return section?.isActive !== false && isConditionalRuleMatched(section?.conditionalDisplay, values);
}

export function isFieldVisible(field, values) {
  return !field?.hidden && field?.isActive !== false && isConditionalRuleMatched(field?.conditionalDisplay, values);
}

export function resolveFormValuesWithOther(sections, values, otherValues = {}) {
  const resolved = { ...(values || {}) };
  for (const sec of sections || []) {
    const secVisible = isSectionVisible(sec, values);
    for (const fld of sec.fields || []) {
      if (NON_INPUT_TYPES.has(fld.type) || fld.hidden || fld.isActive === false) continue;
      if (!secVisible || !isConditionalRuleMatched(fld.conditionalDisplay, values)) {
        if (fld.name) delete resolved[fld.name];
        continue;
      }
      if (fld.readOnly) continue;
      const curVal = resolved[fld.name];
      if (!isOtherOptionSelected(fld, curVal)) continue;
      const customText = String(otherValues?.[fld.name] || '').trim();
      if (!customText) continue;
      if (Array.isArray(curVal)) {
        const mapped = curVal.map((item) => (isOtherOptionValue(item) ? customText : item));
        resolved[fld.name] = [...new Set(mapped)];
      } else {
        resolved[fld.name] = customText;
      }
    }
  }
  return resolved;
}

export function validateDynamicFormValues(sections, values, otherValues = {}) {
  const errors = {};
  const activeFieldNames = new Set();

  for (const sec of sections || []) {
    if (!isSectionVisible(sec, values)) continue;
    for (const fld of sec.fields || []) {
      if (NON_INPUT_TYPES.has(fld.type) || !isFieldVisible(fld, values)) continue;
      if (fld.name) activeFieldNames.add(fld.name);

      const err = validateSingleField(fld, values[fld.name]);
      if (err) {
        errors[fld.name] = err;
      } else if (
        !fld.readOnly &&
        isOtherOptionSelected(fld, values[fld.name]) &&
        !String(otherValues?.[fld.name] || '').trim()
      ) {
        errors[fld.name] = `Please specify ${fld.label || fld.name}.`;
      }
    }
  }

  // Cross-field corner cases
  const primaryPhone = String(values?.phone || '').replace(/\D/g, '');
  const altPhone = String(values?.altphone || '').replace(/\D/g, '');
  if (activeFieldNames.has('altphone') && primaryPhone && altPhone && primaryPhone === altPhone) {
    errors.altphone = 'Alternate mobile number must be different from primary mobile number.';
  }

  const ugYear = Number(values?.ugpass || 0);
  const pgYear = Number(values?.pgpass || 0);
  const phdYear = Number(values?.phdpassyear || 0);
  if (activeFieldNames.has('ugpass') && activeFieldNames.has('pgpass') && ugYear && pgYear && pgYear < ugYear) {
    errors.pgpass = 'PG passing year cannot be earlier than UG passing year.';
  }
  if (activeFieldNames.has('pgpass') && activeFieldNames.has('phdpassyear') && pgYear && phdYear && phdYear < pgYear) {
    errors.phdpassyear = 'Ph.D. passing year cannot be earlier than PG passing year.';
  }

  return errors;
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

export function downloadApplicationReport(formData, roleTitle) {
  const rows = Object.entries(formData)
    .filter(([key, val]) => {
      if (
        /^(attachment|resume|resumeurl|resume_url|cv|cv_url|nis_attachment|exp_attachment)$/i.test(
          key
        )
      ) {
        return false;
      }
      if (typeof val === 'string' && val.startsWith('/uploads/careers/')) return false;
      if (Array.isArray(val)) return val.length > 0;
      return !isEmpty(val);
    })
    .map(([key, val]) => {
      const displayVal = Array.isArray(val) ? val.join(', ') : val;
      return `<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(displayVal)}</td></tr>`;
    })
    .join('');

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
  </style>
</head>
<body>
  <div class="banner">
    <h1>Aditya University — ${escapeHtml(roleTitle)}</h1>
    <p>Application Reference ID: ${escapeHtml(formData.Applicationid)}</p>
  </div>
  <table>
    ${rows}
  </table>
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
