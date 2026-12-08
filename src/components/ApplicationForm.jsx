import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchPublicCardForm,
  formatDisplayDate,
  getCachedPublicCard,
  getCachedPublicCardForm,
  submitPublicCardApplication,
  uploadCareerFile,
} from '../api/careersApi';
import { calculateAge } from '../utils/validators';
import { ArrowLeftIcon } from './Icons';
import SuccessScreen from './SuccessScreen';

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

function isEmptyValue(val) {
  return (
    val === undefined ||
    val === null ||
    val === '' ||
    (Array.isArray(val) && val.length === 0)
  );
}

function buildInitialValues(sections, existingValues = {}) {
  const next = { ...existingValues };
  for (const sec of sections || []) {
    for (const fld of sec.fields || []) {
      if (NON_INPUT_TYPES.has(fld.type) || fld.hidden || fld.isActive === false) continue;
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

function validateDynamicForm(sections, values) {
  const errors = {};
  for (const sec of sections || []) {
    if (sec.isActive === false) continue;
    for (const fld of sec.fields || []) {
      if (NON_INPUT_TYPES.has(fld.type) || fld.hidden || fld.isActive === false) continue;

      // Skip disabled dynamic_department when school has no departments
      if (fld.type === 'dynamic_department' && fld.hasDepartments === false) continue;

      const val = values[fld.name];
      if (fld.required && isEmptyValue(val)) {
        errors[fld.name] = `${fld.label || fld.name} is required.`;
        continue;
      }

      if (!isEmptyValue(val)) {
        const strVal = String(val).trim();
        if (fld.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
          errors[fld.name] = 'Please enter a valid email address.';
        } else if (fld.type === 'phone') {
          const clean = strVal.replace(/[\s\-()+]/g, '');
          if (clean.length < 7 || clean.length > 15 || !/^\d+$/.test(clean)) {
            errors[fld.name] = 'Please enter a valid phone number.';
          }
        } else if (fld.type === 'url') {
          try {
            const parsed = new URL(/^https?:\/\//i.test(strVal) ? strVal : `https://${strVal}`);
            if (!parsed.hostname) errors[fld.name] = 'Please enter a valid URL.';
          } catch {
            errors[fld.name] = 'Please enter a valid URL.';
          }
        } else if (fld.type === 'number') {
          const num = Number(val);
          if (Number.isNaN(num)) {
            errors[fld.name] = 'Please enter a valid number.';
          } else {
            if (fld.min !== undefined && fld.min !== null && fld.min !== '' && num < Number(fld.min)) {
              errors[fld.name] = `Value cannot be less than ${fld.min}.`;
            }
            if (fld.max !== undefined && fld.max !== null && fld.max !== '' && num > Number(fld.max)) {
              errors[fld.name] = `Value cannot be greater than ${fld.max}.`;
            }
          }
        } else if ((fld.type === 'text' || fld.type === 'textarea') && fld.minLength && strVal.length < Number(fld.minLength)) {
          errors[fld.name] = `Minimum length is ${fld.minLength} characters.`;
        } else if ((fld.type === 'text' || fld.type === 'textarea') && fld.maxLength && strVal.length > Number(fld.maxLength)) {
          errors[fld.name] = `Maximum length is ${fld.maxLength} characters.`;
        }

        if (!errors[fld.name] && fld.validationRule && String(fld.validationRule).trim()) {
          try {
            const regex = new RegExp(fld.validationRule);
            if (!regex.test(strVal)) {
              errors[fld.name] = fld.errorMessage || 'Invalid input format.';
            }
          } catch {
            // Ignore malformed regex from admin template
          }
        }
      }
    }
  }
  return errors;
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
  const [errors, setErrors] = useState({});
  const [uploadingFiles, setUploadingFiles] = useState({});
  const [uploadedNames, setUploadedNames] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitAlert, setSubmitAlert] = useState(null);
  const [submittedResult, setSubmittedResult] = useState(null);

  const formTopRef = useRef(null);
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
    let nextValue = rawValue;
    if (field.name.toLowerCase() === 'panno' && typeof rawValue === 'string') {
      nextValue = rawValue.toUpperCase();
    }

    setErrors((prev) => {
      if (!prev[field.name]) return prev;
      const copy = { ...prev };
      delete copy[field.name];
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

  const handleCheckboxGroupChange = (fieldName, optionValue, checked) => {
    setErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const copy = { ...prev };
      delete copy[fieldName];
      return copy;
    });
    setValues((prev) => {
      const current = Array.isArray(prev[fieldName]) ? prev[fieldName] : [];
      const next = checked
        ? [...new Set([...current, optionValue])]
        : current.filter((v) => v !== optionValue);
      return { ...prev, [fieldName]: next };
    });
  };

  const handleFileChange = async (field, file) => {
    if (!file) return;

    if (field.accept && field.accept.includes('pdf') && file.type && !file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrors((prev) => ({ ...prev, [field.name]: 'Only PDF files are allowed.' }));
      return;
    }

    if (field.maxSizeKb && file.size > Number(field.maxSizeKb) * 1024) {
      setErrors((prev) => ({
        ...prev,
        [field.name]: `File size must be under ${field.maxSizeKb} KB.`,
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

    const clientErrors = validateDynamicForm(sortedSections, values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitAlert({
        type: 'error',
        message: 'Please review and complete the highlighted required fields.',
      });
      formTopRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    setSubmitAlert(null);

    try {
      const payload = {
        ...values,
        rectype: card?.rectype ?? values.rectype,
      };
      const res = await submitPublicCardApplication(slug, payload);
      setSubmittedResult({
        Applicationid: res.Applicationid,
        pdfUrl: res.pdfUrl || '',
        formData: payload,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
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
                  <h2>
                    {formDef?.title
                      ? `${formDef.title} — ${activeCard?.title || ''}`
                      : `Apply for ${activeCard?.title || 'this job'}`}
                  </h2>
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

              {sortedSections.map((sec, sIdx) => {
                const sectionFields = [...(sec.fields || [])]
                  .filter((f) => f.isActive !== false && !f.hidden)
                  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

                return (
                  <div key={sec.id || `sec_${sIdx}`} className="form-section-block">
                    <h4 className="form-section-heading">{sec.title}</h4>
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
                        const options = normalizeOptions(fld.options, fld.type);
                        const isDeptDisabled =
                          fld.type === 'dynamic_department' && fld.hasDepartments === false;
                        const isSchoolEmpty =
                          fld.type === 'dynamic_school' && options.length === 0;
                        const optional =
                          !fld.required ||
                          (fld.type === 'dynamic_department' && fld.departmentRequired === false);

                        return (
                          <DynamicFieldWrapper
                            key={fld.id || fld.name || `f_${fIdx}`}
                            field={fld}
                            optional={isDeptDisabled ? false : optional}
                            error={errors[fld.name]}
                            spanClass={spanClass}
                          >
                            {fld.type === 'textarea' ? (
                              <textarea
                                id={`fld_${fld.name}`}
                                name={fld.name}
                                className="form-control"
                                rows={3}
                                placeholder={fld.placeholder || fld.label}
                                value={val}
                                readOnly={Boolean(fld.readOnly)}
                                onChange={(e) => handleFieldChange(fld, e.target.value)}
                              />
                            ) : fld.type === 'select' ||
                              fld.type === 'dynamic_school' ||
                              fld.type === 'dynamic_department' ||
                              fld.type === 'dynamic_position' ? (
                              <select
                                id={`fld_${fld.name}`}
                                name={fld.name}
                                className="form-select"
                                value={isDeptDisabled ? '' : val}
                                disabled={isDeptDisabled || isSchoolEmpty}
                                onChange={(e) => handleFieldChange(fld, e.target.value)}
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
                            ) : fld.type === 'radio' || fld.type === 'yesno' ? (
                              <div className="radio-row" id={`fld_${fld.name}`}>
                                {options.map((opt) => (
                                  <label key={opt.value} className="radio-item">
                                    <input
                                      type="radio"
                                      name={fld.name}
                                      value={opt.value}
                                      checked={String(val) === String(opt.value)}
                                      onChange={(e) => handleFieldChange(fld, e.target.value)}
                                    />
                                    <span>{opt.label}</span>
                                  </label>
                                ))}
                              </div>
                            ) : fld.type === 'checkbox' ? (
                              options.length > 0 ? (
                                <div className="checkbox-row" id={`fld_${fld.name}`}>
                                  {options.map((opt) => (
                                    <label key={opt.value} className="checkbox-item">
                                      <input
                                        type="checkbox"
                                        checked={Array.isArray(val) && val.includes(opt.value)}
                                        onChange={(e) =>
                                          handleCheckboxGroupChange(fld.name, opt.value, e.target.checked)
                                        }
                                      />
                                      <span>{opt.label}</span>
                                    </label>
                                  ))}
                                </div>
                              ) : (
                                <label className="checkbox-item" style={{ paddingTop: 6 }}>
                                  <input
                                    id={`fld_${fld.name}`}
                                    type="checkbox"
                                    checked={Boolean(val)}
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
                                  className="form-control"
                                  accept={fld.accept || '.pdf,.doc,.docx'}
                                  disabled={Boolean(uploadingFiles[fld.name])}
                                  onChange={(e) => handleFileChange(fld, e.target.files?.[0])}
                                />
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
                                  fld.type === 'phone'
                                    ? 'tel'
                                    : ['email', 'number', 'date', 'url'].includes(fld.type)
                                      ? fld.type
                                      : 'text'
                                }
                                className="form-control"
                                placeholder={fld.placeholder || fld.label}
                                value={val}
                                min={fld.type === 'number' ? fld.min : undefined}
                                max={fld.type === 'number' ? fld.max : undefined}
                                step={fld.type === 'number' ? 'any' : undefined}
                                readOnly={Boolean(fld.readOnly)}
                                onChange={(e) => handleFieldChange(fld, e.target.value)}
                              />
                            )}
                          </DynamicFieldWrapper>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={onBack}>
                  <ArrowLeftIcon size={15} /> Back to Openings
                </button>
                <button
                  type="submit"
                  className="apply_btn"
                  disabled={submitting || Object.values(uploadingFiles).some(Boolean)}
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
