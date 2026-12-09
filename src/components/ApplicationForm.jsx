import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchPublicCardForm,
  formatDisplayDate,
  getCachedPublicCard,
  getCachedPublicCardForm,
  submitPublicCardApplication,
  uploadCareerFile,
} from '../api/careersApi';
import {
  calculateAge,
  detectSemanticKind,
  isFieldVisible,
  isOtherOptionSelected,
  isSectionVisible,
  resolveFormValuesWithOther,
  sanitizeFieldInput,
  validateDynamicFormValues,
  validateSingleField,
} from '../utils/validators';
import GoogleRecaptcha from './GoogleRecaptcha';
import { ArrowLeftIcon } from './Icons';
import SuccessScreen from './SuccessScreen';

const RECAPTCHA_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY || '6LcwN0MuAAAAAAxEX1v5Kkg2iLovnRcMwGNRzloO';
const MAX_RESUME_SIZE_KB = 200;
const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf']);

function getDobBoundsIso() {
  const now = new Date();
  const maxDt = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
  const minDt = new Date(now.getFullYear() - 80, now.getMonth(), now.getDate());
  const toIso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { min: toIso(minDt), max: toIso(maxDt) };
}

function stripSectionNumber(title) {
  return String(title || '').replace(/^\s*\d+[.)]\s*/, '').trim();
}

function getFormHeadingText(formTitle, cardTitle) {
  const f = String(formTitle || '').trim();
  const c = String(cardTitle || '').trim();
  if (!f && !c) return 'Apply for this job';
  if (!f) return c;
  if (!c) return f;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (norm(f) === norm(c) || norm(f).includes(norm(c)) || norm(c).includes(norm(f))) {
    return c.length >= f.length ? c : f;
  }
  return `${f} — ${c}`;
}

const NON_INPUT_TYPES = new Set(['heading', 'divider', 'paragraph']);

const EXP_PART_KEYS = [
  'teaching_exp',
  'industry_exp',
  'research_exp',
  'admin_exp',
  'corp_relations_exp',
  'higher_ed_exp',
  'other_exp',
];

function getColSpanClass(width, type) {
  if (NON_INPUT_TYPES.has(type)) return 'col-span-12';
  const w = String(width || '').toLowerCase().trim();
  if (w === 'full' || w === '100%' || w === '12') return 'col-span-12';
  if (w === 'two-thirds' || w === '66%' || w === '8') return 'col-span-8';
  if (w === 'half' || w === '50%' || w === '6') return 'col-span-6';
  if (w === 'quarter' || w === '25%' || w === '3') return 'col-span-3';
  return 'col-span-4';
}

function normalizeOptions(options, type) {
  if (type === 'yesno' && (!Array.isArray(options) || options.length === 0)) {
    return [
      { label: 'Yes', value: 'Yes' },
      { label: 'No', value: 'No' },
    ];
  }
  if (!Array.isArray(options)) return [];
  return options.map((opt) =>
    typeof opt === 'string'
      ? { label: opt, value: opt }
      : { label: opt?.label ?? opt?.value ?? '', value: opt?.value ?? opt?.label ?? '' }
  );
}

function isPositionField(fld) {
  const key = String(fld?.name || '').trim().toLowerCase();
  const label = String(fld?.label || '').trim();
  return (
    fld?.type === 'dynamic_position' ||
    key === 'selectpost' ||
    /post\s*applying|job\s*position|position\s*applied/i.test(label)
  );
}

function buildInitialValues(sections, existingValues = {}) {
  const next = { ...existingValues };
  for (const sec of sections || []) {
    for (const fld of sec.fields || []) {
      if (NON_INPUT_TYPES.has(fld.type) || fld.hidden || fld.isActive === false) continue;

      if (
        (fld.type === 'dynamic_position' || (fld.type === 'select' && fld.name === 'selectpost')) &&
        Array.isArray(fld.options) &&
        fld.options.length === 1
      ) {
        const onlyOpt =
          typeof fld.options[0] === 'string'
            ? fld.options[0]
            : (fld.options[0]?.value ?? fld.options[0]?.label ?? '');
        if (onlyOpt) {
          next[fld.name] = onlyOpt;
          continue;
        }
      }

      if (next[fld.name] !== undefined) continue;
      if (fld.type === 'checkbox') {
        const hasOpts = Array.isArray(fld.options) && fld.options.length > 0;
        next[fld.name] = hasOpts
          ? Array.isArray(fld.defaultValue)
            ? fld.defaultValue
            : []
          : Boolean(fld.defaultValue);
      } else {
        next[fld.name] = fld.defaultValue !== undefined && fld.defaultValue !== null ? fld.defaultValue : '';
      }
    }
  }
  return next;
}

function DynamicFieldWrapper({ field, optional, error, spanClass, children }) {
  return (
    <div className={`form-group ${spanClass}`}>
      <label className="form-label" htmlFor={`fld_${field.name}`}>
        {field.label}
        {optional && <small className="form-label-muted"> (Optional)</small>}
        {!optional && field.required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>
      {children}
      {error && <p className="field-error">{error}</p>}
      {field.helpText && <p className="text-small">{field.helpText}</p>}
    </div>
  );
}

export default function ApplicationForm({ slug, initialCard, onBack }) {
  const [loadError, setLoadError] = useState(null);
  const [card, setCard] = useState(
    () => getCachedPublicCardForm(slug)?.card || initialCard || getCachedPublicCard(slug) || null
  );
  const [formDef, setFormDef] = useState(() => getCachedPublicCardForm(slug)?.form || null);

  const [values, setValues] = useState(() =>
    buildInitialValues(getCachedPublicCardForm(slug)?.form?.sections || [])
  );
  const [otherValues, setOtherValues] = useState({});
  const [errors, setErrors] = useState({});
  const [uploadingFiles, setUploadingFiles] = useState({});
  const [uploadedNames, setUploadedNames] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitAlert, setSubmitAlert] = useState(null);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaError, setCaptchaError] = useState('');

  const formTopRef = useRef(null);
  const captchaRef = useRef(null);
  const captchaSectionRef = useRef(null);
  const dobBounds = useMemo(() => getDobBoundsIso(), []);
  const requestSeqRef = useRef(0);

  const loadForm = useCallback(
    async ({ school = '', position = '', force = false } = {}) => {
      const seq = ++requestSeqRef.current;
      const cached = getCachedPublicCardForm(slug, { school, position });
      if (cached?.form && !force) {
        setCard(cached.card);
        setFormDef(cached.form);
        setValues((prev) => buildInitialValues(cached.form?.sections || [], prev));
        setLoadError(null);
      }

      try {
        const data = await fetchPublicCardForm(slug, { school, position, force });
        if (requestSeqRef.current !== seq) return;
        setCard(data.card);
        setFormDef(data.form);
        setValues((prev) => buildInitialValues(data.form?.sections || [], prev));
        setLoadError(null);
      } catch (err) {
        if (requestSeqRef.current !== seq) return;
        if (!cached?.form) {
          setLoadError({
            code: err.code || '',
            message: err.message || 'Unable to load the application form.',
          });
        }
      }
    },
    [slug]
  );

  useEffect(() => {
    let active = true;
    const seq = ++requestSeqRef.current;
    const cached = getCachedPublicCardForm(slug);

    fetchPublicCardForm(slug, { force: Boolean(cached?.form) })
      .then((data) => {
        if (!active || requestSeqRef.current !== seq || !data) return;
        setCard(data.card);
        setFormDef(data.form);
        setValues((prev) => buildInitialValues(data.form?.sections || [], prev));
        setLoadError(null);
      })
      .catch((err) => {
        if (!active || requestSeqRef.current !== seq) return;
        if (!cached?.form) {
          setLoadError({
            code: err.code || '',
            message: err.message || 'Unable to load the application form.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const sortedSections = useMemo(() => {
    const raw = formDef?.sections || [];
    return [...raw]
      .filter((s) => s.isActive !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [formDef]);

  const allFieldNames = useMemo(() => {
    const set = new Set();
    for (const sec of sortedSections) {
      for (const fld of sec.fields || []) {
        if (fld.name) set.add(fld.name);
      }
    }
    return set;
  }, [sortedSections]);

  const handleFieldChange = (field, rawValue) => {
    if (field?.readOnly) return;
    const nextValue = sanitizeFieldInput(field, rawValue);

    setErrors((prev) => {
      if (!prev[field.name]) return prev;
      const errMsg = validateSingleField(field, nextValue);
      const copy = { ...prev };
      if (errMsg) {
        copy[field.name] = errMsg;
      } else {
        delete copy[field.name];
      }
      return copy;
    });
    setSubmitAlert(null);

    if (field.type === 'dynamic_school') {
      setValues((prev) => ({
        ...prev,
        [field.name]: nextValue,
        ...(allFieldNames.has('selDep') ? { selDep: '' } : {}),
        ...(allFieldNames.has('selectpost') ? { selectpost: '' } : {}),
      }));
      loadForm({ school: nextValue, position: '' });
      return;
    }

    if (field.type === 'dynamic_position') {
      const selectedSchool = values.selcollege || '';
      setValues((prev) => ({ ...prev, [field.name]: nextValue }));
      loadForm({ school: selectedSchool, position: nextValue });
      return;
    }

    if (!isOtherOptionSelected(field, nextValue)) {
      setOtherValues((prev) => {
        if (prev[field.name] === undefined) return prev;
        const copy = { ...prev };
        delete copy[field.name];
        return copy;
      });
    }

    setValues((prev) => {
      const updated = { ...prev, [field.name]: nextValue };

      // Auto-calculate Age from DOB when an age field exists in the template
      if (field.name === 'dob' && allFieldNames.has('age')) {
        updated.age = calculateAge(nextValue);
      }

      // Auto-calculate total experience when total_exp + part fields exist
      if (EXP_PART_KEYS.includes(field.name) && allFieldNames.has('total_exp')) {
        const sum = EXP_PART_KEYS.reduce((acc, k) => acc + (parseFloat(updated[k]) || 0), 0);
        updated.total_exp = Number.isFinite(sum) ? String(Number(sum.toFixed(1))) : '';
      }

      return updated;
    });
  };

  const handleFieldBlur = (field, currentVal) => {
    const errMsg = validateSingleField(field, currentVal);
    setErrors((prev) => {
      const copy = { ...prev };
      if (errMsg) {
        copy[field.name] = errMsg;
      } else if (
        !field.readOnly &&
        isOtherOptionSelected(field, currentVal) &&
        prev[field.name] &&
        !String(otherValues[field.name] || '').trim()
      ) {
        copy[field.name] = `Please specify ${field.label || field.name}.`;
      } else {
        delete copy[field.name];
      }
      return copy;
    });
  };

  const handleOtherTextChange = (field, rawText) => {
    const nextText = typeof rawText === 'string' ? rawText : '';
    setOtherValues((prev) => ({ ...prev, [field.name]: nextText }));
    setSubmitAlert(null);
    setErrors((prev) => {
      if (!prev[field.name]) return prev;
      if (!nextText.trim()) return prev;
      const copy = { ...prev };
      delete copy[field.name];
      return copy;
    });
  };

  const handleOtherTextBlur = (field) => {
    if (!String(otherValues[field.name] || '').trim()) {
      setErrors((prev) => ({
        ...prev,
        [field.name]: `Please specify ${field.label || field.name}.`,
      }));
    }
  };

  const handleCheckboxGroupChange = (field, optionValue, checked) => {
    const fieldName = field.name;
    const current = Array.isArray(values[fieldName]) ? values[fieldName] : [];
    const next = checked
      ? [...new Set([...current, optionValue])]
      : current.filter((v) => v !== optionValue);
    setValues((prev) => ({ ...prev, [fieldName]: next }));
    if (!isOtherOptionSelected(field, next)) {
      setOtherValues((ov) => {
        if (ov[fieldName] === undefined) return ov;
        const copy = { ...ov };
        delete copy[fieldName];
        return copy;
      });
    }
    setErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const copy = { ...prev };
      delete copy[fieldName];
      return copy;
    });
  };

  const handleFileChange = async (field, file, inputEl = null) => {
    if (!file) return;

    const ext = file.name ? `.${file.name.split('.').pop().toLowerCase()}` : '';
    const isMimePdf =
      !file.type ||
      file.type.toLowerCase() === 'application/pdf' ||
      file.type.toLowerCase() === 'application/x-pdf';
    if (!ALLOWED_RESUME_EXTENSIONS.has(ext) || !isMimePdf) {
      if (inputEl) inputEl.value = '';
      setErrors((prev) => ({
        ...prev,
        [field.name]: 'Only PDF files are allowed (max 200 KB).',
      }));
      return;
    }

    const effectiveMaxKb =
      field.maxSizeKb && Number(field.maxSizeKb) > 0
        ? Math.min(Number(field.maxSizeKb), MAX_RESUME_SIZE_KB)
        : MAX_RESUME_SIZE_KB;

    if (file.size > effectiveMaxKb * 1024) {
      if (inputEl) inputEl.value = '';
      setErrors((prev) => ({
        ...prev,
        [field.name]: `File size must not exceed ${effectiveMaxKb} KB (PDF only).`,
      }));
      return;
    }

    setUploadingFiles((prev) => ({ ...prev, [field.name]: true }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[field.name];
      return copy;
    });

    try {
      const res = await uploadCareerFile(file);
      setValues((prev) => ({ ...prev, [field.name]: res.url }));
      setUploadedNames((prev) => ({
        ...prev,
        [field.name]: res.filename || file.name,
      }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [field.name]: err.message || 'File upload failed.',
      }));
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [field.name]: false }));
    }
  };

  const handleClearFile = (fieldName) => {
    setValues((prev) => ({ ...prev, [fieldName]: '' }));
    setUploadedNames((prev) => {
      const copy = { ...prev };
      delete copy[fieldName];
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Object.values(uploadingFiles).some(Boolean)) {
      setSubmitAlert({
        type: 'warning',
        message: 'Please wait for file uploads to complete before submitting.',
      });
      return;
    }

    const clientErrors = validateDynamicFormValues(sortedSections, values, otherValues);
    const errKeys = Object.keys(clientErrors);
    if (errKeys.length > 0) {
      setErrors(clientErrors);
      setSubmitAlert({
        type: 'error',
        message: `Please fix the ${errKeys.length} highlighted field ${errKeys.length === 1 ? 'error' : 'errors'} below before submitting.`,
      });
      const firstEl = document.getElementById(`fld_${errKeys[0]}`);
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (typeof firstEl.focus === 'function') {
          firstEl.focus();
        }
      } else {
        formTopRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (!captchaToken) {
      const msg = 'Please verify that you are not a robot (complete reCAPTCHA) before submitting.';
      setCaptchaError(msg);
      setSubmitAlert({
        type: 'error',
        message: msg,
      });
      captchaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);
    setSubmitAlert(null);
    setCaptchaError('');

    try {
      const resolvedValues = resolveFormValuesWithOther(sortedSections, values, otherValues);
      const payload = {
        ...resolvedValues,
        rectype: card?.rectype ?? resolvedValues.rectype,
      };
      const res = await submitPublicCardApplication(slug, payload, captchaToken);
      setSubmittedResult({
        Applicationid: res.Applicationid,
        pdfUrl: res.pdfUrl || '',
        formData: payload,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      captchaRef.current?.reset();
      if (err.errors && typeof err.errors === 'object') {
        setErrors(err.errors);
      }
      setSubmitAlert({
        type: err.code === 'REAPPLICATION_COOLDOWN' ? 'warning' : 'error',
        code: err.code,
        message: err.message || 'Unable to submit application. Please verify your entries.',
      });
      formTopRef.current?.scrollIntoView({ behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const activeCard = card || initialCard || getCachedPublicCard(slug);

  if (submittedResult) {
    return (
      <SuccessScreen
        refid={submittedResult.Applicationid}
        formData={submittedResult.formData}
        roleTitle={activeCard?.title || 'Aditya University Position'}
        pdfUrl={submittedResult.pdfUrl}
        onBackToCareers={onBack}
      />
    );
  }

  return (
    <section className="career-main form-section">
      <div className="au-container">
        <div className="form-block" ref={formTopRef}>
          {loadError && !formDef ? (
            <div>
              <div
                className={
                  loadError.code === 'APPLICATION_CLOSED' ? 'portal-alert-warning' : 'portal-alert-error'
                }
              >
                <strong>
                  {loadError.code === 'APPLICATION_CLOSED'
                    ? 'Applications Closed: '
                    : 'Form Unavailable: '}
                </strong>
                {loadError.message}
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={onBack}>
                  <ArrowLeftIcon size={15} /> Back to Openings
                </button>
              </div>
            </div>
          ) : !formDef ? (
            <div>
              {activeCard && (
                <div className="career-head">
                  <div>
                    <h2>{`Apply for ${activeCard.title}`}</h2>
                    {(activeCard.subtitle || activeCard.lastDate) && (
                      <p className="form-subtitle-text">
                        {activeCard.subtitle ? `${activeCard.subtitle}` : ''}
                        {activeCard.subtitle && activeCard.lastDate ? ' • ' : ''}
                        {activeCard.lastDate ? `Last Date: ${formatDisplayDate(activeCard.lastDate)}` : ''}
                      </p>
                    )}
                  </div>
                </div>
              )}
              <div className="portal-skeleton-form" aria-hidden="true">
                <div className="portal-skeleton-line portal-skeleton-heading" />
                <div className="form-row">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <div key={idx} className="form-group col-span-4">
                      <div className="portal-skeleton-line portal-skeleton-label" />
                      <div className="portal-skeleton-input" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="career-head">
                <div>
                  <h2>{getFormHeadingText(formDef?.title, activeCard?.title)}</h2>
                  {(activeCard?.subtitle || activeCard?.lastDate) && (
                    <p className="form-subtitle-text">
                      {activeCard?.subtitle ? `${activeCard.subtitle}` : ''}
                      {activeCard?.subtitle && activeCard?.lastDate ? ' • ' : ''}
                      {activeCard?.lastDate ? `Last Date: ${formatDisplayDate(activeCard.lastDate)}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {submitAlert && (
                <div
                  className={
                    submitAlert.type === 'warning' ? 'portal-alert-warning' : 'portal-alert-error'
                  }
                >
                  {submitAlert.message}
                </div>
              )}

              {sortedSections
                .filter(
                  (sec) =>
                    isSectionVisible(sec, values) &&
                    (sec.fields || []).some((f) => isFieldVisible(f, values))
                )
                .map((sec, sIdx) => {
                  const sectionFields = [...(sec.fields || [])]
                    .filter((f) => isFieldVisible(f, values))
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

                return (
                  <div key={sec.id || `sec_${sIdx}`} className="form-section-block">
                    <h4 className="form-section-heading">
                      {sIdx + 1}. {stripSectionNumber(sec.title) || `Section ${sIdx + 1}`}
                    </h4>
                    {sec.description && (
                      <p className="text-small" style={{ marginBottom: 14 }}>
                        {sec.description}
                      </p>
                    )}

                    <div className="form-row">
                      {sectionFields.map((fld, fIdx) => {
                        const spanClass = getColSpanClass(fld.width, fld.type);

                        if (fld.type === 'heading') {
                          return (
                            <div key={fld.id || `h_${fIdx}`} className="form-subsection-wrap col-span-12">
                              <h5 className="form-subsection-heading">{fld.label}</h5>
                            </div>
                          );
                        }

                        if (fld.type === 'divider') {
                          return (
                            <div key={fld.id || `div_${fIdx}`} className="col-span-12">
                              <hr className="form-divider-line" />
                            </div>
                          );
                        }

                        if (fld.type === 'paragraph') {
                          return (
                            <div key={fld.id || `p_${fIdx}`} className="col-span-12">
                              <p className="detail-summary" style={{ marginBottom: 4 }}>
                                {fld.helpText || fld.label}
                              </p>
                            </div>
                          );
                        }

                        const val = values[fld.name] ?? '';
                        const semanticKind = detectSemanticKind(fld);
                        const hasFieldError = Boolean(errors[fld.name]);
                        const options = normalizeOptions(fld.options, fld.type);
                        const isDeptDisabled =
                          fld.type === 'dynamic_department' && fld.hasDepartments === false;
                        const isSchoolEmpty =
                          fld.type === 'dynamic_school' && options.length === 0;
                        const isSinglePositionSelect =
                          isPositionField(fld) &&
                          (fld.type === 'select' || fld.type === 'dynamic_position') &&
                          options.length === 1;
                        const isSinglePositionText =
                          fld.type === 'text' &&
                          isPositionField(fld) &&
                          String(fld.defaultValue || val || '').trim() !== '';
                        const isSelectFrozen = isSinglePositionSelect || Boolean(fld.readOnly);
                        const showOtherSpecify =
                          !isSelectFrozen &&
                          !isDeptDisabled &&
                          !isSchoolEmpty &&
                          isOtherOptionSelected(fld, val);
                        const optional =
                          !fld.required ||
                          (fld.type === 'dynamic_department' && fld.departmentRequired === false);

                        const displayField =
                          fld.type === 'file' && /pdf\/doc|pdf or docx|doc\/docx/i.test(fld.helpText || '')
                            ? { ...fld, helpText: 'Note: Only PDF allowed (max 200 KB).' }
                            : fld;

                        return (
                          <DynamicFieldWrapper
                            key={fld.id || fld.name || `f_${fIdx}`}
                            field={displayField}
                            optional={isDeptDisabled ? false : optional}
                            error={errors[fld.name]}
                            spanClass={spanClass}
                          >
                            {fld.type === 'textarea' ? (
                              <textarea
                                id={`fld_${fld.name}`}
                                name={fld.name}
                                className={`form-control${hasFieldError ? ' is-invalid' : ''}${fld.readOnly ? ' is-frozen' : ''}`}
                                rows={3}
                                placeholder={fld.placeholder || fld.label}
                                value={val}
                                readOnly={Boolean(fld.readOnly)}
                                onChange={(e) => handleFieldChange(fld, e.target.value)}
                                onBlur={(e) => handleFieldBlur(fld, e.target.value)}
                              />
                            ) : fld.type === 'select' ||
                              fld.type === 'dynamic_school' ||
                              fld.type === 'dynamic_department' ||
                              fld.type === 'dynamic_position' ? (
                              <>
                                <select
                                  id={`fld_${fld.name}`}
                                  name={fld.name}
                                  className={`form-select${hasFieldError && !showOtherSpecify ? ' is-invalid' : ''}${isSelectFrozen ? ' is-frozen' : ''}`}
                                  value={isDeptDisabled ? '' : isSinglePositionSelect ? options[0].value : val}
                                  disabled={isDeptDisabled || isSchoolEmpty || isSelectFrozen}
                                  onChange={(e) => handleFieldChange(fld, e.target.value)}
                                  onBlur={(e) => handleFieldBlur(fld, e.target.value)}
                                >
                                  <option value="">
                                    {isDeptDisabled
                                      ? 'Not applicable for selected division'
                                      : isSchoolEmpty
                                        ? 'Not configured'
                                        : fld.placeholder || 'Select'}
                                  </option>
                                  {options.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                                {showOtherSpecify && (
                                  <input
                                    id={`fld_${fld.name}__other`}
                                    type="text"
                                    className={`form-control${hasFieldError ? ' is-invalid' : ''}`}
                                    style={{ marginTop: 8 }}
                                    placeholder={`Please specify ${fld.label || 'details'}`}
                                    value={otherValues[fld.name] || ''}
                                    onChange={(e) => handleOtherTextChange(fld, e.target.value)}
                                    onBlur={() => handleOtherTextBlur(fld)}
                                  />
                                )}
                              </>
                            ) : fld.type === 'radio' || fld.type === 'yesno' ? (
                              <>
                                <div className="radio-row" id={`fld_${fld.name}`}>
                                  {options.map((opt) => (
                                    <label key={opt.value} className="radio-item">
                                      <input
                                        type="radio"
                                        name={fld.name}
                                        value={opt.value}
                                        checked={String(val) === String(opt.value)}
                                        disabled={Boolean(fld.readOnly)}
                                        onChange={(e) => handleFieldChange(fld, e.target.value)}
                                      />
                                      <span>{opt.label}</span>
                                    </label>
                                  ))}
                                </div>
                                {showOtherSpecify && (
                                  <input
                                    id={`fld_${fld.name}__other`}
                                    type="text"
                                    className={`form-control${hasFieldError ? ' is-invalid' : ''}`}
                                    style={{ marginTop: 8 }}
                                    placeholder={`Please specify ${fld.label || 'details'}`}
                                    value={otherValues[fld.name] || ''}
                                    onChange={(e) => handleOtherTextChange(fld, e.target.value)}
                                    onBlur={() => handleOtherTextBlur(fld)}
                                  />
                                )}
                              </>
                            ) : fld.type === 'checkbox' ? (
                              options.length > 0 ? (
                                <>
                                  <div className="checkbox-row" id={`fld_${fld.name}`}>
                                    {options.map((opt) => (
                                      <label key={opt.value} className="checkbox-item">
                                        <input
                                          type="checkbox"
                                          checked={Array.isArray(val) && val.includes(opt.value)}
                                          disabled={Boolean(fld.readOnly)}
                                          onChange={(e) =>
                                            handleCheckboxGroupChange(fld, opt.value, e.target.checked)
                                          }
                                        />
                                        <span>{opt.label}</span>
                                      </label>
                                    ))}
                                  </div>
                                  {showOtherSpecify && (
                                    <input
                                      id={`fld_${fld.name}__other`}
                                      type="text"
                                      className={`form-control${hasFieldError ? ' is-invalid' : ''}`}
                                      style={{ marginTop: 8 }}
                                      placeholder={`Please specify ${fld.label || 'details'}`}
                                      value={otherValues[fld.name] || ''}
                                      onChange={(e) => handleOtherTextChange(fld, e.target.value)}
                                      onBlur={() => handleOtherTextBlur(fld)}
                                    />
                                  )}
                                </>
                              ) : (
                                <label className="checkbox-item" style={{ paddingTop: 6 }}>
                                  <input
                                    id={`fld_${fld.name}`}
                                    type="checkbox"
                                    checked={Boolean(val)}
                                    disabled={Boolean(fld.readOnly)}
                                    onChange={(e) => handleFieldChange(fld, e.target.checked)}
                                  />
                                  <span>{fld.placeholder || fld.label}</span>
                                </label>
                              )
                            ) : fld.type === 'file' ? (
                              <div>
                                <input
                                  id={`fld_${fld.name}`}
                                  type="file"
                                  className={`form-control${hasFieldError ? ' is-invalid' : ''}${fld.readOnly ? ' is-frozen' : ''}`}
                                  accept=".pdf,application/pdf"
                                  disabled={Boolean(uploadingFiles[fld.name])}
                                  onChange={(e) => handleFileChange(fld, e.target.files?.[0], e.target)}
                                />
                                {!displayField.helpText && (
                                  <p className="text-small" style={{ color: '#64748b' }}>
                                    Allowed format: PDF only · Max size: 200 KB
                                  </p>
                                )}
                                {uploadingFiles[fld.name] && (
                                  <p className="text-small">Uploading file...</p>
                                )}
                                {val && !uploadingFiles[fld.name] && (
                                  <div className="file-upload-meta">
                                    <span>Uploaded: {uploadedNames[fld.name] || 'File ready'}</span>
                                    <button
                                      type="button"
                                      className="file-clear-btn"
                                      onClick={() => handleClearFile(fld.name)}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <input
                                id={`fld_${fld.name}`}
                                name={fld.name}
                                type={
                                  semanticKind === 'phone'
                                    ? 'tel'
                                    : semanticKind === 'experience'
                                      ? 'text'
                                      : ['email', 'number', 'date', 'url'].includes(fld.type)
                                        ? fld.type
                                        : 'text'
                                }
                                inputMode={
                                  semanticKind === 'phone'
                                    ? 'tel'
                                    : semanticKind === 'pincode' || semanticKind === 'year'
                                      ? 'numeric'
                                      : semanticKind === 'number' ||
                                        semanticKind === 'cgpa' ||
                                        semanticKind === 'experience'
                                        ? 'decimal'
                                        : semanticKind === 'email'
                                          ? 'email'
                                          : undefined
                                }
                                maxLength={
                                  semanticKind === 'phone' || semanticKind === 'pan'
                                    ? 10
                                    : semanticKind === 'pincode'
                                      ? 6
                                      : semanticKind === 'experience'
                                        ? 4
                                        : semanticKind === 'year'
                                          ? 4
                                          : fld.maxLength || undefined
                                }
                                className={`form-control${hasFieldError ? ' is-invalid' : ''}${fld.readOnly || isSinglePositionText || (fld.name === 'age' && allFieldNames.has('dob')) ? ' is-frozen' : ''}`}
                                placeholder={fld.placeholder || fld.label}
                                value={val}
                                min={
                                  semanticKind === 'dob'
                                    ? dobBounds.min
                                    : fld.type === 'number'
                                      ? (fld.min !== undefined && fld.min !== '' ? fld.min : 0)
                                      : undefined
                                }
                                max={
                                  semanticKind === 'dob'
                                    ? dobBounds.max
                                    : fld.type === 'number'
                                      ? fld.max
                                      : undefined
                                }
                                step={fld.type === 'number' ? 'any' : undefined}
                                readOnly={Boolean(
                                  fld.readOnly ||
                                  isSinglePositionText ||
                                  (fld.name === 'age' && allFieldNames.has('dob'))
                                )}
                                onKeyDown={(e) => {
                                  if (fld.type === 'number' && ['e', 'E', '+'].includes(e.key)) {
                                    e.preventDefault();
                                  }
                                }}
                                onChange={(e) => handleFieldChange(fld, e.target.value)}
                                onBlur={(e) => handleFieldBlur(fld, e.target.value)}
                              />
                            )}
                          </DynamicFieldWrapper>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Google reCAPTCHA Verification */}
              <div
                ref={captchaSectionRef}
                className={`recaptcha-section${captchaError ? ' is-invalid' : ''}`}
              >
                <GoogleRecaptcha
                  ref={captchaRef}
                  sitekey={RECAPTCHA_SITE_KEY}
                  onChange={(token) => {
                    setCaptchaToken(token);
                    if (token) setCaptchaError('');
                  }}
                  onExpired={() => {
                    setCaptchaToken(null);
                    setCaptchaError('reCAPTCHA expired. Please verify again.');
                  }}
                />
                <button
                  type="button"
                  className="recaptcha-reset-btn"
                  onClick={() => {
                    captchaRef.current?.reset();
                    setCaptchaToken(null);
                    setCaptchaError('');
                  }}
                >
                  Reset Captcha
                </button>
                {captchaError && <p className="field-error">{captchaError}</p>}
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={onBack}>
                  <ArrowLeftIcon size={15} /> Back to Openings
                </button>
                <button
                  type="submit"
                  className="apply_btn"
                  disabled={submitting || Object.values(uploadingFiles).some(Boolean)}
                  title={!captchaToken ? 'Complete Google reCAPTCHA before submitting' : undefined}
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
