import { useState } from 'react';
import {
  ELECTRICAL_AREAS,
  LANGUAGES_LIST,
  MA_BRANCHES,
  MSC_BRANCHES,
  RESERVATION_CATEGORIES,
  ROLE_CONFIGS,
  TEACHING_DEPARTMENTS,
  UG_DEGREES,
} from '../data/careersData';
import {
  calculateAge,
  generateApplicationId,
  isEmpty,
  isValidDotsHyphens,
  isValidEmail,
  isValidPan,
  isValidPhone,
  isValidPincode,
} from '../utils/validators';
import { ArrowLeftIcon } from './Icons';
import SuccessScreen from './SuccessScreen';

function Field({
  label,
  optional = false,
  note,
  name,
  error,
  span = 'col-span-4',
  children,
  hint,
}) {
  return (
    <div className={`form-group ${span}`}>
      <label className="form-label" htmlFor={name}>
        {label}
        {optional && <small className="form-label-muted"> (Optional)</small>}
        {note && <small className="form-label-muted"> {note}</small>}
      </label>
      {children}
      {error && <p className="field-error">{error}</p>}
      {hint && <p className="text-small">{hint}</p>}
    </div>
  );
}

function getInitialState(rectype, config) {
  return {
    Applicationid: generateApplicationId(config.idPrefix),
    rectype,
    selcollege: config.defaultDivision || '',
    selDep: '',
    selDepSpc: '',
    selectpost: config.defaultPost || (config.postOptions?.length === 1 ? config.postOptions[0] : ''),
    fullname: '',
    panno: '',
    reservation_category: '',
    email: '',
    phone: '',
    altphone: '',
    dob: '',
    age: '',
    gender: config.genders?.length === 1 ? config.genders[0] : '',
    nationality: '',
    linkedin: '',
    address: '',
    city: '',
    dist: '',
    state: '',
    pincode: '',
    qualification: '',
    selectug: '',
    ug_other: '',
    ugspecialization: '',
    ugCGPA: '',
    ugpass: '',
    institution_ug: '',
    university_ug: '',
    selectpg: '',
    branch_pg: '',
    branch_pg_ma: '',
    pg_other: '',
    specialization: '',
    CGPA: '',
    pgpass: '',
    institution_pg: '',
    university_pg: '',
    phdstatus: '',
    phdpassyear: '',
    phdDept: '',
    phdthesis: '',
    phduniversity: '',
    certifications: '',
    preferred_languages: [],
    worked_in: [],
    typing_proficiency: '',
    ms_word_proficiency: '',
    ms_excel_proficiency: '',
    technology: '',
    njournals_count: '',
    nconference_count: '',
    injournals_count: '',
    inconference_count: '',
    scopus_id: '',
    orcid_id: '',
    books_published: '',
    patents: '',
    industrial_exp: '0',
    academic_exp: '0',
    exp_corporate_relations: '0',
    exp_higher_edu: '0',
    total_exp: '0',
    prev_org: '',
    designation_held: '',
    duration_service: '',
    students_placed_annually: '',
    highest_package: '',
    average_package: '',
    recruiters_brought: '',
    internships_facilitated: '',
    placement_percentage: '',
    existing_network: '',
    experience_mncs: '',
    industry_collaborations: '',
    internship_partnerships: '',
    corporate_partnerships: '',
    campus_planning: '',
    mass_hiring: '',
    virtual_recruitment: '',
    assessment_coordination: '',
    interview_scheduling: '',
    student_db_management: '',
    current_sal: '0',
    expected_sal: '',
    attachment: null,
  };
}

export default function ApplicationForm({ rectype, onBack }) {
  const config = ROLE_CONFIGS[rectype] || ROLE_CONFIGS['placement-coordinator'];
  const [formData, setFormData] = useState(() => getInitialState(rectype, config));
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  const today = new Date();
  const currentYear = today.getFullYear();
  const maxDate = today.toISOString().split('T')[0];
  const minDateObj = new Date(today);
  minDateObj.setFullYear(currentYear - 60);
  const minDate = minDateObj.toISOString().split('T')[0];

  const updateField = (name, value) => {
    setFormData((prev) => {
      const next = { ...prev, [name]: value };

      if (name === 'selcollege' && config.isTeaching) {
        next.selDep = '';
        next.selDepSpc = '';
      }

      if (name === 'selDep' && value !== 'Computer Science and Engineering') {
        next.selDepSpc = '';
      }

      if (
        ['industrial_exp', 'academic_exp', 'exp_corporate_relations', 'exp_higher_edu'].includes(name)
      ) {
        const ind = parseFloat(next.industrial_exp) || 0;
        const acad = parseFloat(next.academic_exp) || 0;
        const corp = parseFloat(next.exp_corporate_relations) || 0;
        const edu = parseFloat(next.exp_higher_edu) || 0;
        const total = Math.round((ind + acad + corp + edu) * 100) / 100;
        next.total_exp = String(total);
        next.current_sal = total === 0 ? '0' : prev.current_sal === '0' ? '' : prev.current_sal;
      }

      return next;
    });

    setErrors((prev) => {
      if (!prev[name]) return prev;
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  };

  const handleDobChange = (value) => {
    if (!value) {
      setFormData((prev) => ({ ...prev, dob: '', age: '' }));
      return;
    }
    const age = calculateAge(value);
    if (age === null || age < 18 || age > 60) {
      setErrors((prev) => ({
        ...prev,
        dob: 'Candidates must be between 18 and 60 years of age.',
      }));
      setFormData((prev) => ({ ...prev, dob: '', age: '' }));
      return;
    }
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.dob;
      return copy;
    });
    setFormData((prev) => ({ ...prev, dob: value, age: String(age) }));
  };

  const toggleArrayField = (name, item) => {
    const current = formData[name] || [];
    const updated = current.includes(item)
      ? current.filter((v) => v !== item)
      : [...current, item];
    updateField(name, updated);
  };

  const validateAll = () => {
    const nextErrors = {};

    if (config.isTeaching) {
      if (isEmpty(formData.selcollege)) nextErrors.selcollege = 'Select Apply';
      if (isEmpty(formData.selDep)) nextErrors.selDep = 'Select Department';
      if (formData.selDep === 'Computer Science and Engineering' && isEmpty(formData.selDepSpc)) {
        nextErrors.selDepSpc = 'Select Specialization';
      }
      if (isEmpty(formData.selectpost)) nextErrors.selectpost = 'Select Post';
    } else if (!config.showLinkedin && config.postOptions?.length > 1 && isEmpty(formData.selectpost)) {
      nextErrors.selectpost = 'Select Post';
    }

    if (isEmpty(formData.fullname)) {
      nextErrors.fullname = 'Full Name is required';
    } else if (formData.fullname.trim().length < 4) {
      nextErrors.fullname = 'Full Name must be at least 4 characters';
    } else if (!isValidDotsHyphens(formData.fullname.trim())) {
      nextErrors.fullname = 'Only letters, spaces, dots, or hyphens allowed';
    }

    if (isEmpty(formData.panno)) {
      nextErrors.panno = 'PAN Number is required';
    } else if (!isValidPan(formData.panno)) {
      nextErrors.panno = 'Enter a valid 10-character PAN (e.g. ABCDE1234F)';
    }

    if (config.showReservation && isEmpty(formData.reservation_category)) {
      nextErrors.reservation_category = 'Reservation Category is required';
    }

    if (isEmpty(formData.email)) {
      nextErrors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      nextErrors.email = 'Valid email is required';
    }

    if (isEmpty(formData.phone)) {
      nextErrors.phone = 'Mobile number is required';
    } else if (!isValidPhone(formData.phone)) {
      nextErrors.phone = 'Valid 10-digit Indian mobile number is required';
    }

    if (formData.altphone && !/^\d{10}$/.test(formData.altphone)) {
      nextErrors.altphone = 'Alternate Mobile Number must be 10 digits';
    }

    if (isEmpty(formData.dob)) nextErrors.dob = 'Date of Birth is required';
    if (isEmpty(formData.gender)) nextErrors.gender = 'Gender is required';
    if (config.showLinkedin && isEmpty(formData.nationality)) {
      nextErrors.nationality = 'Nationality is required';
    }

    if (isEmpty(formData.address) || formData.address.trim().length < 10) {
      nextErrors.address = 'Address must be at least 10 characters';
    }

    if (!config.showLinkedin) {
      if (isEmpty(formData.city) || formData.city.trim().length < 3) {
        nextErrors.city = 'City must be at least 3 characters';
      }
      if (isEmpty(formData.dist) || formData.dist.trim().length < 3) {
        nextErrors.dist = 'District must be at least 3 characters';
      }
      if (isEmpty(formData.state) || formData.state.trim().length < 2) {
        nextErrors.state = 'State must be at least 2 characters';
      }
      if (!isValidPincode(formData.pincode)) {
        nextErrors.pincode = 'Pincode must be a valid 6-digit number';
      }
    }

    if (config.qualificationOptions) {
      if (isEmpty(formData.qualification)) nextErrors.qualification = 'Select Qualification';
      if (isEmpty(formData.specialization) || formData.specialization.trim().length < 2) {
        nextErrors.specialization = 'Specialization is required';
      }
      if (
        isEmpty(formData.CGPA) ||
        Number.isNaN(Number(formData.CGPA)) ||
        Number(formData.CGPA) < 0 ||
        Number(formData.CGPA) > 100
      ) {
        nextErrors.CGPA = 'Enter a valid number between 0 and 100';
      }
      if (!/^\d{4}$/.test(formData.ugpass) || Number(formData.ugpass) > currentYear || Number(formData.ugpass) < 1940) {
        nextErrors.ugpass = 'Enter a valid 4-digit passing year';
      }
      if (isEmpty(formData.institution_ug) || formData.institution_ug.trim().length < 3) {
        nextErrors.institution_ug = 'Institution is required';
      }
      if (isEmpty(formData.university_ug) || formData.university_ug.trim().length < 2) {
        nextErrors.university_ug = 'University / Board is required';
      }
    }

    if (config.ugRequired) {
      if (isEmpty(formData.selectug)) nextErrors.selectug = 'Select UG Degree';
      if (formData.selectug === 'Other' && isEmpty(formData.ug_other)) {
        nextErrors.ug_other = 'Specify Other UG Degree';
      }
      if (isEmpty(formData.ugspecialization) || formData.ugspecialization.trim().length < 2) {
        nextErrors.ugspecialization = 'Specialization is required';
      }
      if (
        isEmpty(formData.ugCGPA) ||
        Number.isNaN(Number(formData.ugCGPA)) ||
        Number(formData.ugCGPA) < 0 ||
        Number(formData.ugCGPA) > 100
      ) {
        nextErrors.ugCGPA = 'Enter a valid number between 0 and 100';
      }
      if (!/^\d{4}$/.test(formData.ugpass) || Number(formData.ugpass) > currentYear || Number(formData.ugpass) < 1940) {
        nextErrors.ugpass = 'Enter a valid 4-digit passing year';
      }
      if (isEmpty(formData.institution_ug) || formData.institution_ug.trim().length < 3) {
        nextErrors.institution_ug = 'Institution is required';
      }
      if (isEmpty(formData.university_ug) || formData.university_ug.trim().length < 2) {
        nextErrors.university_ug = 'University is required';
      }
    }

    const validatePg = config.pgRequired || !isEmpty(formData.selectpg);
    if (validatePg) {
      if (isEmpty(formData.selectpg)) nextErrors.selectpg = 'Select PG Degree';
      if (formData.selectpg === 'M.Sc' && isEmpty(formData.branch_pg)) {
        nextErrors.branch_pg = 'Select Branch';
      }
      if (formData.selectpg === 'MA' && isEmpty(formData.branch_pg_ma)) {
        nextErrors.branch_pg_ma = 'Select Branch';
      }
      if (formData.selectpg === 'Other' && isEmpty(formData.pg_other)) {
        nextErrors.pg_other = 'Specify Other PG Degree';
      }
      if (isEmpty(formData.specialization) || formData.specialization.trim().length < 2) {
        nextErrors.specialization = 'Specialization is required';
      }
      if (
        isEmpty(formData.CGPA) ||
        Number.isNaN(Number(formData.CGPA)) ||
        Number(formData.CGPA) < 0 ||
        Number(formData.CGPA) > 100
      ) {
        nextErrors.CGPA = 'Enter a valid number between 0 and 100';
      }
      if (!/^\d{4}$/.test(formData.pgpass) || Number(formData.pgpass) > currentYear || Number(formData.pgpass) < 1940) {
        nextErrors.pgpass = 'Enter a valid 4-digit passing year';
      }
      if (
        formData.ugpass &&
        formData.pgpass &&
        Number(formData.ugpass) >= Number(formData.pgpass)
      ) {
        nextErrors.ugpass = 'UG Passing Year must be earlier than PG Passing Year';
      }
      if (isEmpty(formData.institution_pg) || formData.institution_pg.trim().length < 3) {
        nextErrors.institution_pg = 'Institution is required';
      }
      if (isEmpty(formData.university_pg) || formData.university_pg.trim().length < 2) {
        nextErrors.university_pg = 'University is required';
      }
    }

    if (config.showPlacementMetrics) {
      if (isEmpty(formData.prev_org)) nextErrors.prev_org = 'Previous Employer Details required';
      if (isEmpty(formData.designation_held)) nextErrors.designation_held = 'Designation Held required';
      if (isEmpty(formData.duration_service)) nextErrors.duration_service = 'Duration of Service required';
      if (isEmpty(formData.students_placed_annually)) {
        nextErrors.students_placed_annually = 'No. of students placed is required';
      }
      if (isEmpty(formData.highest_package)) nextErrors.highest_package = 'Highest package is required';
      if (isEmpty(formData.average_package)) nextErrors.average_package = 'Average package is required';
      if (isEmpty(formData.recruiters_brought)) nextErrors.recruiters_brought = 'Recruiter count is required';
      if (isEmpty(formData.internships_facilitated)) {
        nextErrors.internships_facilitated = 'Internship count is required';
      }
      if (isEmpty(formData.placement_percentage)) {
        nextErrors.placement_percentage = 'Placement percentage is required';
      }
      if (isEmpty(formData.existing_network)) {
        nextErrors.existing_network = 'Existing recruiter network is required';
      }
      if (isEmpty(formData.experience_mncs)) {
        nextErrors.experience_mncs = 'Experience with MNCs is required';
      }
    }

    if (config.showOfficeSkills) {
      if (isEmpty(formData.typing_proficiency)) nextErrors.typing_proficiency = 'Selection is required';
      if (isEmpty(formData.ms_word_proficiency)) nextErrors.ms_word_proficiency = 'Selection is required';
      if (isEmpty(formData.ms_excel_proficiency)) nextErrors.ms_excel_proficiency = 'Selection is required';
    }

    if (config.showLanguages && formData.preferred_languages.length === 0) {
      nextErrors.preferred_languages = 'Select at least one language';
    }

    if (!config.showPlacementMetrics && (isEmpty(formData.expected_sal) || formData.expected_sal.trim().length < 4)) {
      nextErrors.expected_sal = 'Expected Salary must be at least 4 digits';
    }

    const maxBytes = config.showPlacementMetrics ? 2 * 1024 * 1024 : 200 * 1024;
    if (!formData.attachment) {
      nextErrors.attachment = 'Resume PDF is required';
    } else {
      const ext = formData.attachment.name.toLowerCase().split('.').pop();
      if (ext !== 'pdf') {
        nextErrors.attachment = 'Only PDF allowed';
      } else if (formData.attachment.size > maxBytes) {
        nextErrors.attachment = config.showPlacementMetrics
          ? 'File size must not exceed 2MB'
          : 'File size must be below 200kB';
      }
    }

    setErrors(nextErrors);
    const firstErrorKey = Object.keys(nextErrors)[0];
    if (firstErrorKey) {
      document.getElementById(firstErrorKey)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateAll()) return;
    setIsSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fieldClass = (name, value) => {
    if (errors[name]) return 'form-control is-invalid';
    if (!isEmpty(value)) return 'form-control is-valid';
    return 'form-control';
  };

  const selectClass = (name, value) => {
    if (errors[name]) return 'form-select is-invalid';
    if (!isEmpty(value)) return 'form-select is-valid';
    return 'form-select';
  };

  const ugOptions = config.ugOptions || UG_DEGREES;
  const pgOptions = config.pgOptions || [];
  let sectionNum = 1;

  return (
    <section className="career-main form-section">
      <div className="au-container">
        <div className="form-block">
          {isSubmitted ? (
            <SuccessScreen
              refid={formData.Applicationid}
              formData={formData}
              roleTitle={config.formTitle}
              onBack={onBack}
            />
          ) : (
            <>
              <div className="career-head">
                <h2>Apply for this job</h2>
                <button
                  type="button"
                  className="apply_btn view-job career-back-btn"
                  onClick={onBack}
                >
                  <ArrowLeftIcon size={13} /> Back to Openings
                </button>
              </div>

              <form noValidate onSubmit={handleSubmit}>
                {/* Job Details (non-placement roles) */}
                {!config.showLinkedin && (
                  <>
                    <h5 className="form-section-heading">{sectionNum++}. Job Details</h5>
                    <div className="form-row">
                      {config.isTeaching ? (
                        <>
                          <Field label="Applying For" name="selcollege" required error={errors.selcollege}>
                            <select
                              id="selcollege"
                              className={selectClass('selcollege', formData.selcollege)}
                              value={formData.selcollege}
                              onChange={(e) => updateField('selcollege', e.target.value)}
                            >
                              <option value="">Select</option>
                              {Object.keys(TEACHING_DEPARTMENTS).map((school) => (
                                <option key={school} value={school}>
                                  {school}
                                </option>
                              ))}
                            </select>
                          </Field>

                          <Field label="Department" name="selDep" required error={errors.selDep}>
                            <select
                              id="selDep"
                              className={selectClass('selDep', formData.selDep)}
                              value={formData.selDep}
                              onChange={(e) => updateField('selDep', e.target.value)}
                              disabled={!formData.selcollege}
                            >
                              <option value="">Select Department</option>
                              {(TEACHING_DEPARTMENTS[formData.selcollege] || []).map((dep) => (
                                <option key={dep} value={dep}>
                                  {dep}
                                </option>
                              ))}
                            </select>
                          </Field>

                          {formData.selDep === 'Computer Science and Engineering' && (
                            <Field label="Specialization" name="selDepSpc" required error={errors.selDepSpc}>
                              <select
                                id="selDepSpc"
                                className={selectClass('selDepSpc', formData.selDepSpc)}
                                value={formData.selDepSpc}
                                onChange={(e) => updateField('selDepSpc', e.target.value)}
                              >
                                <option value="">Select</option>
                                <option value="CSE Specialization">CSE Specialization</option>
                                <option value="Non CSE Specialization">Non CSE Specialization</option>
                              </select>
                            </Field>
                          )}

                          <Field label="Post Type" name="selectpost" required error={errors.selectpost}>
                            <select
                              id="selectpost"
                              className={selectClass('selectpost', formData.selectpost)}
                              value={formData.selectpost}
                              onChange={(e) => updateField('selectpost', e.target.value)}
                            >
                              <option value="">Select</option>
                              {config.postOptions.map((post) => (
                                <option key={post} value={post}>
                                  {post}
                                </option>
                              ))}
                            </select>
                          </Field>
                        </>
                      ) : (
                        <>
                          <Field label="Applying For (Division)" name="selcollege" span="col-span-6">
                            <input
                              id="selcollege"
                              type="text"
                              readOnly
                              className="form-control"
                              value={formData.selcollege}
                            />
                          </Field>

                          <Field
                            label="Post Type"
                            name="selectpost"
                            required
                            error={errors.selectpost}
                            span="col-span-6"
                          >
                            {config.postOptions && config.postOptions.length > 1 ? (
                              <select
                                id="selectpost"
                                className={selectClass('selectpost', formData.selectpost)}
                                value={formData.selectpost}
                                onChange={(e) => updateField('selectpost', e.target.value)}
                              >
                                <option value="">Select Post</option>
                                {config.postOptions.map((post) => (
                                  <option key={post} value={post}>
                                    {post}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id="selectpost"
                                type="text"
                                readOnly
                                className="form-control"
                                value={formData.selectpost}
                              />
                            )}
                          </Field>
                        </>
                      )}
                    </div>
                  </>
                )}

                {/* 1. Personal Information */}
                <h5 className="form-section-heading">{sectionNum++}. Personal Information</h5>
                <div className="form-row">
                  <Field label="Full Name" name="fullname" required error={errors.fullname}>
                    <input
                      id="fullname"
                      type="text"
                      placeholder="Full Name"
                      className={fieldClass('fullname', formData.fullname)}
                      value={formData.fullname}
                      onChange={(e) => {
                        if (isValidDotsHyphens(e.target.value)) {
                          updateField('fullname', e.target.value);
                        }
                      }}
                    />
                  </Field>

                  <Field label="PAN Number" name="panno" required error={errors.panno}>
                    <input
                      id="panno"
                      type="text"
                      maxLength={10}
                      placeholder="e.g. ABCDE1234F"
                      className={fieldClass('panno', formData.panno)}
                      value={formData.panno}
                      onChange={(e) => updateField('panno', e.target.value.toUpperCase())}
                    />
                  </Field>

                  <Field label="Date of Birth" name="dob" required error={errors.dob}>
                    <input
                      id="dob"
                      type="date"
                      min={minDate}
                      max={maxDate}
                      className={fieldClass('dob', formData.dob)}
                      value={formData.dob}
                      onChange={(e) => handleDobChange(e.target.value)}
                    />
                  </Field>

                  {config.showAge && (
                    <Field label="Age" name="age">
                      <input
                        id="age"
                        type="text"
                        readOnly
                        placeholder="Auto-calculated"
                        className="form-control"
                        value={formData.age}
                      />
                    </Field>
                  )}

                  <Field label="Gender" name="gender" required error={errors.gender}>
                    <select
                      id="gender"
                      className={selectClass('gender', formData.gender)}
                      value={formData.gender}
                      onChange={(e) => updateField('gender', e.target.value)}
                    >
                      {config.genders.length > 1 && <option value="">Select</option>}
                      {config.genders.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </Field>

                  {config.showLinkedin && (
                    <Field label="Nationality" name="nationality" required error={errors.nationality}>
                      <input
                        id="nationality"
                        type="text"
                        placeholder="Nationality"
                        className={fieldClass('nationality', formData.nationality)}
                        value={formData.nationality}
                        onChange={(e) => updateField('nationality', e.target.value)}
                      />
                    </Field>
                  )}

                  {config.showReservation && (
                    <Field
                      label="Reservation Category"
                      name="reservation_category"
                      required
                      error={errors.reservation_category}
                    >
                      <select
                        id="reservation_category"
                        className={selectClass('reservation_category', formData.reservation_category)}
                        value={formData.reservation_category}
                        onChange={(e) => updateField('reservation_category', e.target.value)}
                      >
                        <option value="">Select</option>
                        {RESERVATION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}

                  <Field label="Contact Number" name="phone" required error={errors.phone}>
                    <input
                      id="phone"
                      type="tel"
                      maxLength={10}
                      placeholder="Contact Number"
                      className={fieldClass('phone', formData.phone)}
                      value={formData.phone}
                      onChange={(e) => {
                        if (/^\d{0,10}$/.test(e.target.value)) updateField('phone', e.target.value);
                      }}
                    />
                  </Field>

                  <Field
                    label="Alternate Mobile Number"
                    optional
                    name="altphone"
                    error={errors.altphone}
                  >
                    <input
                      id="altphone"
                      type="tel"
                      maxLength={10}
                      placeholder="Alternate Mobile Number"
                      className={fieldClass('altphone', formData.altphone)}
                      value={formData.altphone}
                      onChange={(e) => {
                        if (/^\d{0,10}$/.test(e.target.value)) updateField('altphone', e.target.value);
                      }}
                    />
                  </Field>

                  <Field label="Email ID" name="email" required error={errors.email}>
                    <input
                      id="email"
                      type="email"
                      placeholder="Email"
                      className={fieldClass('email', formData.email)}
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                    />
                  </Field>

                  {config.showLinkedin && (
                    <Field label="LinkedIn Profile" optional name="linkedin">
                      <input
                        id="linkedin"
                        type="url"
                        placeholder="https://www.linkedin.com/in/username"
                        className="form-control"
                        value={formData.linkedin}
                        onChange={(e) => updateField('linkedin', e.target.value)}
                      />
                    </Field>
                  )}

                  <Field
                    label="Address For Correspondence"
                    name="address"
                    required
                    error={errors.address}
                    span="col-span-12"
                  >
                    <textarea
                      id="address"
                      rows={2}
                      placeholder="Address..."
                      className={fieldClass('address', formData.address)}
                      value={formData.address}
                      onChange={(e) => updateField('address', e.target.value)}
                    />
                  </Field>

                  {!config.showLinkedin && (
                    <>
                      <Field label="City" name="city" required error={errors.city}>
                        <input
                          id="city"
                          type="text"
                          placeholder="City"
                          className={fieldClass('city', formData.city)}
                          value={formData.city}
                          onChange={(e) => updateField('city', e.target.value)}
                        />
                      </Field>
                      <Field label="District" name="dist" required error={errors.dist}>
                        <input
                          id="dist"
                          type="text"
                          placeholder="District"
                          className={fieldClass('dist', formData.dist)}
                          value={formData.dist}
                          onChange={(e) => updateField('dist', e.target.value)}
                        />
                      </Field>
                      <Field label="State" name="state" required error={errors.state}>
                        <input
                          id="state"
                          type="text"
                          placeholder="State"
                          className={fieldClass('state', formData.state)}
                          value={formData.state}
                          onChange={(e) => updateField('state', e.target.value)}
                        />
                      </Field>
                      <Field label="Pincode" name="pincode" required error={errors.pincode}>
                        <input
                          id="pincode"
                          type="text"
                          maxLength={6}
                          placeholder="6-digit Pincode"
                          className={fieldClass('pincode', formData.pincode)}
                          value={formData.pincode}
                          onChange={(e) => {
                            if (/^\d{0,6}$/.test(e.target.value)) updateField('pincode', e.target.value);
                          }}
                        />
                      </Field>
                    </>
                  )}
                </div>

                {/* 2. Educational Qualifications */}
                <h5 className="form-section-heading">
                  {sectionNum++}. Educational Qualifications
                </h5>

                {config.qualificationOptions ? (
                  <div className="form-row">
                    <Field label="Qualification" name="qualification" required error={errors.qualification}>
                      <select
                        id="qualification"
                        className={selectClass('qualification', formData.qualification)}
                        value={formData.qualification}
                        onChange={(e) => updateField('qualification', e.target.value)}
                      >
                        <option value="">Select</option>
                        {config.qualificationOptions.map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Specialization" name="specialization" required error={errors.specialization}>
                      <input
                        id="specialization"
                        type="text"
                        placeholder="Specialization"
                        className={fieldClass('specialization', formData.specialization)}
                        value={formData.specialization}
                        onChange={(e) => updateField('specialization', e.target.value)}
                      />
                    </Field>
                    <Field label="Percentage / CGPA" name="CGPA" required error={errors.CGPA}>
                      <input
                        id="CGPA"
                        type="number"
                        step="any"
                        placeholder="Percentage / CGPA ..."
                        className={fieldClass('CGPA', formData.CGPA)}
                        value={formData.CGPA}
                        onChange={(e) => updateField('CGPA', e.target.value)}
                      />
                    </Field>
                    <Field label="Year of Passing" name="ugpass" required error={errors.ugpass}>
                      <input
                        id="ugpass"
                        type="text"
                        maxLength={4}
                        placeholder="Year of Passing ..."
                        className={fieldClass('ugpass', formData.ugpass)}
                        value={formData.ugpass}
                        onChange={(e) => {
                          if (/^\d{0,4}$/.test(e.target.value)) updateField('ugpass', e.target.value);
                        }}
                      />
                    </Field>
                    <Field label="Institution" name="institution_ug" required error={errors.institution_ug}>
                      <input
                        id="institution_ug"
                        type="text"
                        placeholder="Institution ..."
                        className={fieldClass('institution_ug', formData.institution_ug)}
                        value={formData.institution_ug}
                        onChange={(e) => updateField('institution_ug', e.target.value)}
                      />
                    </Field>
                    <Field label="University / Board" name="university_ug" required error={errors.university_ug}>
                      <input
                        id="university_ug"
                        type="text"
                        placeholder="University..."
                        className={fieldClass('university_ug', formData.university_ug)}
                        value={formData.university_ug}
                        onChange={(e) => updateField('university_ug', e.target.value)}
                      />
                    </Field>
                  </div>
                ) : (
                  <>
                    {/* Bachelor's Degree */}
                    <h6 className="form-subsection-heading">Bachelor&apos;s Degree</h6>
                    <div className="form-row">
                      <Field label="Select UG Degree" name="selectug" required={config.ugRequired} error={errors.selectug}>
                        <select
                          id="selectug"
                          className={selectClass('selectug', formData.selectug)}
                          value={formData.selectug}
                          onChange={(e) => updateField('selectug', e.target.value)}
                        >
                          <option value="">Select</option>
                          {ugOptions.map((deg) => (
                            <option key={deg} value={deg}>
                              {deg}
                            </option>
                          ))}
                        </select>
                      </Field>
                      {formData.selectug === 'Other' && (
                        <Field label="Other UG Degree" name="ug_other" required error={errors.ug_other}>
                          <input
                            id="ug_other"
                            type="text"
                            placeholder="Specify UG Degree"
                            className={fieldClass('ug_other', formData.ug_other)}
                            value={formData.ug_other}
                            onChange={(e) => updateField('ug_other', e.target.value)}
                          />
                        </Field>
                      )}
                      <Field label="Specialization" name="ugspecialization" required error={errors.ugspecialization}>
                        <input
                          id="ugspecialization"
                          type="text"
                          placeholder="Specialization"
                          className={fieldClass('ugspecialization', formData.ugspecialization)}
                          value={formData.ugspecialization}
                          onChange={(e) => updateField('ugspecialization', e.target.value)}
                        />
                      </Field>
                      <Field label="Percentage / CGPA" name="ugCGPA" required error={errors.ugCGPA}>
                        <input
                          id="ugCGPA"
                          type="number"
                          step="any"
                          placeholder="Percentage / CGPA ..."
                          className={fieldClass('ugCGPA', formData.ugCGPA)}
                          value={formData.ugCGPA}
                          onChange={(e) => updateField('ugCGPA', e.target.value)}
                        />
                      </Field>
                      <Field label="Year of Passing" name="ugpass" required error={errors.ugpass}>
                        <input
                          id="ugpass"
                          type="text"
                          maxLength={4}
                          placeholder="Year of Passing ..."
                          className={fieldClass('ugpass', formData.ugpass)}
                          value={formData.ugpass}
                          onChange={(e) => {
                            if (/^\d{0,4}$/.test(e.target.value)) updateField('ugpass', e.target.value);
                          }}
                        />
                      </Field>
                      <Field label="Institution" name="institution_ug" required error={errors.institution_ug}>
                        <input
                          id="institution_ug"
                          type="text"
                          placeholder="Institution ..."
                          className={fieldClass('institution_ug', formData.institution_ug)}
                          value={formData.institution_ug}
                          onChange={(e) => updateField('institution_ug', e.target.value)}
                        />
                      </Field>
                      <Field label="University" name="university_ug" required error={errors.university_ug}>
                        <input
                          id="university_ug"
                          type="text"
                          placeholder="University..."
                          className={fieldClass('university_ug', formData.university_ug)}
                          value={formData.university_ug}
                          onChange={(e) => updateField('university_ug', e.target.value)}
                        />
                      </Field>
                    </div>

                    {/* Master's Degree */}
                    {pgOptions.length > 0 && (
                      <>
                        <h6 className="form-subsection-heading">Master&apos;s Degree</h6>
                        <div className="form-row">
                          <Field
                            label="Select PG Degree"
                            optional={!config.pgRequired}
                            name="selectpg"
                            required={config.pgRequired}
                            error={errors.selectpg}
                          >
                            <select
                              id="selectpg"
                              className={selectClass('selectpg', formData.selectpg)}
                              value={formData.selectpg}
                              onChange={(e) => updateField('selectpg', e.target.value)}
                            >
                              <option value="">Select</option>
                              {pgOptions.map((deg) => (
                                <option key={deg} value={deg}>
                                  {deg}
                                </option>
                              ))}
                            </select>
                          </Field>

                          {formData.selectpg === 'M.Sc' && (
                            <Field label="Select Branch" name="branch_pg" required error={errors.branch_pg}>
                              <select
                                id="branch_pg"
                                className={selectClass('branch_pg', formData.branch_pg)}
                                value={formData.branch_pg}
                                onChange={(e) => updateField('branch_pg', e.target.value)}
                              >
                                <option value="">Select</option>
                                {MSC_BRANCHES.map((b) => (
                                  <option key={b} value={b}>
                                    {b}
                                  </option>
                                ))}
                              </select>
                            </Field>
                          )}

                          {formData.selectpg === 'MA' && (
                            <Field label="Select Branch" name="branch_pg_ma" required error={errors.branch_pg_ma}>
                              <select
                                id="branch_pg_ma"
                                className={selectClass('branch_pg_ma', formData.branch_pg_ma)}
                                value={formData.branch_pg_ma}
                                onChange={(e) => updateField('branch_pg_ma', e.target.value)}
                              >
                                <option value="">Select</option>
                                {MA_BRANCHES.map((b) => (
                                  <option key={b} value={b}>
                                    {b}
                                  </option>
                                ))}
                              </select>
                            </Field>
                          )}

                          {formData.selectpg === 'Other' && (
                            <Field label="Other PG Degree" name="pg_other" required error={errors.pg_other}>
                              <input
                                id="pg_other"
                                type="text"
                                placeholder="Specify PG Degree"
                                className={fieldClass('pg_other', formData.pg_other)}
                                value={formData.pg_other}
                                onChange={(e) => updateField('pg_other', e.target.value)}
                              />
                            </Field>
                          )}

                          {(config.pgRequired || !isEmpty(formData.selectpg)) && (
                            <>
                              <Field
                                label="Specialization"
                                name="specialization"
                                required
                                error={errors.specialization}
                              >
                                <input
                                  id="specialization"
                                  type="text"
                                  placeholder="Specialization"
                                  className={fieldClass('specialization', formData.specialization)}
                                  value={formData.specialization}
                                  onChange={(e) => updateField('specialization', e.target.value)}
                                />
                              </Field>
                              <Field label="Percentage / CGPA" name="CGPA" required error={errors.CGPA}>
                                <input
                                  id="CGPA"
                                  type="number"
                                  step="any"
                                  placeholder="Percentage / CGPA ..."
                                  className={fieldClass('CGPA', formData.CGPA)}
                                  value={formData.CGPA}
                                  onChange={(e) => updateField('CGPA', e.target.value)}
                                />
                              </Field>
                              <Field label="Year of Passing" name="pgpass" required error={errors.pgpass}>
                                <input
                                  id="pgpass"
                                  type="text"
                                  maxLength={4}
                                  placeholder="Year of Passing ..."
                                  className={fieldClass('pgpass', formData.pgpass)}
                                  value={formData.pgpass}
                                  onChange={(e) => {
                                    if (/^\d{0,4}$/.test(e.target.value)) updateField('pgpass', e.target.value);
                                  }}
                                />
                              </Field>
                              <Field label="Institution" name="institution_pg" required error={errors.institution_pg}>
                                <input
                                  id="institution_pg"
                                  type="text"
                                  placeholder="Institution ..."
                                  className={fieldClass('institution_pg', formData.institution_pg)}
                                  value={formData.institution_pg}
                                  onChange={(e) => updateField('institution_pg', e.target.value)}
                                />
                              </Field>
                              <Field label="University" name="university_pg" required error={errors.university_pg}>
                                <input
                                  id="university_pg"
                                  type="text"
                                  placeholder="University..."
                                  className={fieldClass('university_pg', formData.university_pg)}
                                  value={formData.university_pg}
                                  onChange={(e) => updateField('university_pg', e.target.value)}
                                />
                              </Field>
                            </>
                          )}
                        </div>
                      </>
                    )}

                    {/* Ph.D. (If any) */}
                    {config.showPhd && (
                      <>
                        <h6 className="form-subsection-heading">
                          Ph.D. <small>(If any)</small>
                        </h6>
                        <div className="form-row">
                          <Field label="Ph.D Status?" name="phdstatus">
                            <select
                              id="phdstatus"
                              className="form-select"
                              value={formData.phdstatus}
                              onChange={(e) => updateField('phdstatus', e.target.value)}
                            >
                              <option value="">Select</option>
                              <option value="Awarded">Awarded</option>
                              <option value="Submitted">Submitted</option>
                              <option value="Registered">Registered</option>
                              <option value="Not Registered">Not Registered</option>
                            </select>
                          </Field>

                          {config.showPlacementMetrics && (
                            <Field
                              label="Certifications"
                              note="(Career Counseling, HR, Soft Skills, Corporate Relations, etc. - Optional)"
                              name="certifications"
                              span="col-span-8"
                            >
                              <textarea
                                id="certifications"
                                rows={2}
                                placeholder="Enter Certifications..."
                                className="form-control"
                                value={formData.certifications}
                                onChange={(e) => updateField('certifications', e.target.value)}
                              />
                            </Field>
                          )}

                          {!config.showPlacementMetrics &&
                            ['Awarded', 'Submitted', 'Registered'].includes(formData.phdstatus) && (
                              <>
                                {formData.phdstatus === 'Awarded' && (
                                  <Field label="Year of Award" name="phdpassyear">
                                    <input
                                      id="phdpassyear"
                                      type="text"
                                      maxLength={4}
                                      placeholder="YYYY"
                                      className="form-control"
                                      value={formData.phdpassyear}
                                      onChange={(e) => {
                                        if (/^\d{0,4}$/.test(e.target.value)) {
                                          updateField('phdpassyear', e.target.value);
                                        }
                                      }}
                                    />
                                  </Field>
                                )}
                                <Field label="Ph.D Department" name="phdDept">
                                  <input
                                    id="phdDept"
                                    type="text"
                                    placeholder="Department"
                                    className="form-control"
                                    value={formData.phdDept}
                                    onChange={(e) => updateField('phdDept', e.target.value)}
                                  />
                                </Field>
                                <Field label="Thesis Title" name="phdthesis">
                                  <input
                                    id="phdthesis"
                                    type="text"
                                    placeholder="Thesis Title"
                                    className="form-control"
                                    value={formData.phdthesis}
                                    onChange={(e) => updateField('phdthesis', e.target.value)}
                                  />
                                </Field>
                                <Field label="Ph.D University" name="phduniversity">
                                  <input
                                    id="phduniversity"
                                    type="text"
                                    placeholder="University"
                                    className="form-control"
                                    value={formData.phduniversity}
                                    onChange={(e) => updateField('phduniversity', e.target.value)}
                                  />
                                </Field>
                              </>
                            )}
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* Role-specific Skills / Languages / Research */}
                {config.showOfficeSkills && (
                  <>
                    <h5 className="form-section-heading">{sectionNum++}. Skills &amp; Proficiency</h5>
                    <div className="form-row">
                      <Field
                        label="Typing Proficiency"
                        name="typing_proficiency"
                        required
                        error={errors.typing_proficiency}
                      >
                        <select
                          id="typing_proficiency"
                          className={selectClass('typing_proficiency', formData.typing_proficiency)}
                          value={formData.typing_proficiency}
                          onChange={(e) => updateField('typing_proficiency', e.target.value)}
                        >
                          <option value="">Select</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </Field>
                      <Field
                        label="MS Word Proficiency"
                        name="ms_word_proficiency"
                        required
                        error={errors.ms_word_proficiency}
                      >
                        <select
                          id="ms_word_proficiency"
                          className={selectClass('ms_word_proficiency', formData.ms_word_proficiency)}
                          value={formData.ms_word_proficiency}
                          onChange={(e) => updateField('ms_word_proficiency', e.target.value)}
                        >
                          <option value="">Select</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </Field>
                      <Field
                        label="MS Excel Proficiency"
                        name="ms_excel_proficiency"
                        required
                        error={errors.ms_excel_proficiency}
                      >
                        <select
                          id="ms_excel_proficiency"
                          className={selectClass('ms_excel_proficiency', formData.ms_excel_proficiency)}
                          value={formData.ms_excel_proficiency}
                          onChange={(e) => updateField('ms_excel_proficiency', e.target.value)}
                        >
                          <option value="">Select</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </Field>
                    </div>
                  </>
                )}

                {config.showLanguages && (
                  <>
                    <h5 className="form-section-heading">{sectionNum++}. Preferred Languages</h5>
                    <div className="form-row">
                      <Field
                        label="Languages Known"
                        name="preferred_languages"
                        required
                        error={errors.preferred_languages}
                        span="col-span-12"
                      >
                        <div className="checkbox-row">
                          {LANGUAGES_LIST.map((lang) => (
                            <label key={lang} className="checkbox-item">
                              <input
                                type="checkbox"
                                checked={formData.preferred_languages.includes(lang)}
                                onChange={() => toggleArrayField('preferred_languages', lang)}
                              />
                              {lang}
                            </label>
                          ))}
                        </div>
                      </Field>
                    </div>
                  </>
                )}

                {config.showElectricalSkills && (
                  <>
                    <h5 className="form-section-heading">{sectionNum++}. Electrical Experience Areas</h5>
                    <div className="form-row">
                      <Field label="Areas Worked In" name="worked_in" span="col-span-12">
                        <div className="checkbox-row">
                          {ELECTRICAL_AREAS.map((area) => (
                            <label key={area} className="checkbox-item">
                              <input
                                type="checkbox"
                                checked={formData.worked_in.includes(area)}
                                onChange={() => toggleArrayField('worked_in', area)}
                              />
                              {area}
                            </label>
                          ))}
                        </div>
                      </Field>
                    </div>
                  </>
                )}

                {config.showResearch && (
                  <>
                    <h5 className="form-section-heading">{sectionNum++}. Research &amp; Publications</h5>
                    <div className="form-row">
                      <Field label="National Journals Published" name="njournals_count">
                        <input
                          id="njournals_count"
                          type="number"
                          min="0"
                          placeholder="0"
                          className="form-control"
                          value={formData.njournals_count}
                          onChange={(e) => updateField('njournals_count', e.target.value)}
                        />
                      </Field>
                      <Field label="International Journals Published" name="injournals_count">
                        <input
                          id="injournals_count"
                          type="number"
                          min="0"
                          placeholder="0"
                          className="form-control"
                          value={formData.injournals_count}
                          onChange={(e) => updateField('injournals_count', e.target.value)}
                        />
                      </Field>
                      <Field label="No. of Patents" name="patents">
                        <input
                          id="patents"
                          type="number"
                          min="0"
                          placeholder="0"
                          className="form-control"
                          value={formData.patents}
                          onChange={(e) => updateField('patents', e.target.value)}
                        />
                      </Field>
                      <Field label="Scopus ID" name="scopus_id" span="col-span-6">
                        <input
                          id="scopus_id"
                          type="text"
                          placeholder="Scopus Author ID"
                          className="form-control"
                          value={formData.scopus_id}
                          onChange={(e) => updateField('scopus_id', e.target.value)}
                        />
                      </Field>
                      <Field label="ORCID ID" name="orcid_id" span="col-span-6">
                        <input
                          id="orcid_id"
                          type="text"
                          placeholder="0000-0000-0000-0000"
                          className="form-control"
                          value={formData.orcid_id}
                          onChange={(e) => updateField('orcid_id', e.target.value)}
                        />
                      </Field>
                    </div>
                  </>
                )}

                {/* 3. Professional Experience / Experience & Salary */}
                <h5 className="form-section-heading">
                  {sectionNum++}. {config.showPlacementMetrics ? 'Professional Experience' : 'Experience & Salary'}
                </h5>
                <div className="form-row">
                  {config.showPlacementMetrics ? (
                    <>
                      <Field label="Corp. Relations Exp (years)" name="exp_corporate_relations" span="col-span-3">
                        <input
                          id="exp_corporate_relations"
                          type="number"
                          step="any"
                          min="0"
                          placeholder="Corp Relations Exp..."
                          className="form-control"
                          value={formData.exp_corporate_relations}
                          onChange={(e) => updateField('exp_corporate_relations', e.target.value)}
                        />
                      </Field>
                      <Field label="Higher Edu. Inst. Exp (years)" name="exp_higher_edu" span="col-span-3">
                        <input
                          id="exp_higher_edu"
                          type="number"
                          step="any"
                          min="0"
                          placeholder="Higher Edu Exp..."
                          className="form-control"
                          value={formData.exp_higher_edu}
                          onChange={(e) => updateField('exp_higher_edu', e.target.value)}
                        />
                      </Field>
                      <Field label="Industry Exp (years)" name="industrial_exp" span="col-span-3">
                        <input
                          id="industrial_exp"
                          type="number"
                          step="any"
                          min="0"
                          placeholder="Industry Exp..."
                          className="form-control"
                          value={formData.industrial_exp}
                          onChange={(e) => updateField('industrial_exp', e.target.value)}
                        />
                      </Field>
                      <Field label="Total Experience (in years)" name="total_exp" span="col-span-3">
                        <input
                          id="total_exp"
                          type="number"
                          readOnly
                          placeholder="Total Exp..."
                          className="form-control"
                          value={formData.total_exp}
                        />
                      </Field>
                      <Field
                        label="Previous Employer Details"
                        name="prev_org"
                        required
                        error={errors.prev_org}
                        span="col-span-6"
                      >
                        <input
                          id="prev_org"
                          type="text"
                          placeholder="Previous Employer Details..."
                          className={fieldClass('prev_org', formData.prev_org)}
                          value={formData.prev_org}
                          onChange={(e) => updateField('prev_org', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Designation Held"
                        name="designation_held"
                        required
                        error={errors.designation_held}
                        span="col-span-3"
                      >
                        <input
                          id="designation_held"
                          type="text"
                          placeholder="Designation Held..."
                          className={fieldClass('designation_held', formData.designation_held)}
                          value={formData.designation_held}
                          onChange={(e) => updateField('designation_held', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Duration of Service"
                        name="duration_service"
                        required
                        error={errors.duration_service}
                        span="col-span-3"
                      >
                        <input
                          id="duration_service"
                          type="text"
                          placeholder="Duration of Service..."
                          className={fieldClass('duration_service', formData.duration_service)}
                          value={formData.duration_service}
                          onChange={(e) => updateField('duration_service', e.target.value)}
                        />
                      </Field>
                    </>
                  ) : (
                    <>
                      <Field label="Industrial / Field Experience (yrs)" name="industrial_exp">
                        <input
                          id="industrial_exp"
                          type="number"
                          min="0"
                          className="form-control"
                          value={formData.industrial_exp}
                          onChange={(e) => updateField('industrial_exp', e.target.value)}
                        />
                      </Field>
                      <Field label="Relevant / Academic Experience (yrs)" name="academic_exp">
                        <input
                          id="academic_exp"
                          type="number"
                          min="0"
                          className="form-control"
                          value={formData.academic_exp}
                          onChange={(e) => updateField('academic_exp', e.target.value)}
                        />
                      </Field>
                      <Field label="Total Experience (yrs)" name="total_exp">
                        <input
                          id="total_exp"
                          type="number"
                          readOnly
                          className="form-control"
                          value={formData.total_exp}
                        />
                      </Field>

                      {config.showTechnology && (
                        <Field label="Training Domain / Technology" name="technology" span="col-span-6">
                          <input
                            id="technology"
                            type="text"
                            placeholder="Quantitative Aptitude, Reasoning, Verbal, Soft Skills"
                            className="form-control"
                            value={formData.technology}
                            onChange={(e) => updateField('technology', e.target.value)}
                          />
                        </Field>
                      )}

                      <Field label="Current Salary" name="current_sal" span="col-span-6">
                        <input
                          id="current_sal"
                          type="number"
                          placeholder="Current Salary"
                          readOnly={formData.total_exp === '0'}
                          className="form-control"
                          value={formData.current_sal}
                          onChange={(e) => updateField('current_sal', e.target.value)}
                        />
                      </Field>

                      <Field
                        label="Expected Salary"
                        name="expected_sal"
                        required
                        error={errors.expected_sal}
                        span="col-span-6"
                      >
                        <input
                          id="expected_sal"
                          type="number"
                          placeholder="Expected Salary"
                          className={fieldClass('expected_sal', formData.expected_sal)}
                          value={formData.expected_sal}
                          onChange={(e) => updateField('expected_sal', e.target.value)}
                        />
                      </Field>
                    </>
                  )}
                </div>

                {/* Placement Coordinator Extended Sections (4, 5, 6) */}
                {config.showPlacementMetrics && (
                  <>
                    <h5 className="form-section-heading">{sectionNum++}. Placement Performance Metrics</h5>
                    <div className="form-row">
                      <Field
                        label="No. of students placed annually"
                        name="students_placed_annually"
                        required
                        error={errors.students_placed_annually}
                      >
                        <input
                          id="students_placed_annually"
                          type="text"
                          placeholder="e.g. 500"
                          className={fieldClass('students_placed_annually', formData.students_placed_annually)}
                          value={formData.students_placed_annually}
                          onChange={(e) => updateField('students_placed_annually', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Highest package achieved"
                        name="highest_package"
                        required
                        error={errors.highest_package}
                      >
                        <input
                          id="highest_package"
                          type="text"
                          placeholder="e.g. 44 LPA"
                          className={fieldClass('highest_package', formData.highest_package)}
                          value={formData.highest_package}
                          onChange={(e) => updateField('highest_package', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Average package achieved"
                        name="average_package"
                        required
                        error={errors.average_package}
                      >
                        <input
                          id="average_package"
                          type="text"
                          placeholder="e.g. 5.5 LPA"
                          className={fieldClass('average_package', formData.average_package)}
                          value={formData.average_package}
                          onChange={(e) => updateField('average_package', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="No. of recruiters brought to campus"
                        name="recruiters_brought"
                        required
                        error={errors.recruiters_brought}
                      >
                        <input
                          id="recruiters_brought"
                          type="text"
                          placeholder="e.g. 120"
                          className={fieldClass('recruiters_brought', formData.recruiters_brought)}
                          value={formData.recruiters_brought}
                          onChange={(e) => updateField('recruiters_brought', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Internship opportunities facilitated"
                        name="internships_facilitated"
                        required
                        error={errors.internships_facilitated}
                      >
                        <input
                          id="internships_facilitated"
                          type="text"
                          placeholder="e.g. 350"
                          className={fieldClass('internships_facilitated', formData.internships_facilitated)}
                          value={formData.internships_facilitated}
                          onChange={(e) => updateField('internships_facilitated', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Placement percentage achieved"
                        name="placement_percentage"
                        required
                        error={errors.placement_percentage}
                      >
                        <input
                          id="placement_percentage"
                          type="text"
                          placeholder="e.g. 92%"
                          className={fieldClass('placement_percentage', formData.placement_percentage)}
                          value={formData.placement_percentage}
                          onChange={(e) => updateField('placement_percentage', e.target.value)}
                        />
                      </Field>
                    </div>

                    <h5 className="form-section-heading">
                      {sectionNum++}. Corporate Relations &amp; Industry Network
                    </h5>
                    <div className="form-row">
                      <Field
                        label="Existing recruiter network"
                        name="existing_network"
                        required
                        error={errors.existing_network}
                        span="col-span-6"
                      >
                        <input
                          id="existing_network"
                          type="text"
                          placeholder="Recruiter network details..."
                          className={fieldClass('existing_network', formData.existing_network)}
                          value={formData.existing_network}
                          onChange={(e) => updateField('existing_network', e.target.value)}
                        />
                      </Field>
                      <Field
                        label="Experience with MNCs"
                        name="experience_mncs"
                        required
                        error={errors.experience_mncs}
                        span="col-span-6"
                      >
                        <input
                          id="experience_mncs"
                          type="text"
                          placeholder="Experience with MNC details..."
                          className={fieldClass('experience_mncs', formData.experience_mncs)}
                          value={formData.experience_mncs}
                          onChange={(e) => updateField('experience_mncs', e.target.value)}
                        />
                      </Field>
                      <Field label="Industry collaborations" optional name="industry_collaborations">
                        <input
                          id="industry_collaborations"
                          type="text"
                          placeholder="Industry collaborations..."
                          className="form-control"
                          value={formData.industry_collaborations}
                          onChange={(e) => updateField('industry_collaborations', e.target.value)}
                        />
                      </Field>
                      <Field label="Internship partnerships" optional name="internship_partnerships">
                        <input
                          id="internship_partnerships"
                          type="text"
                          placeholder="Internship partnerships..."
                          className="form-control"
                          value={formData.internship_partnerships}
                          onChange={(e) => updateField('internship_partnerships', e.target.value)}
                        />
                      </Field>
                      <Field label="Corporate training partnerships" optional name="corporate_partnerships">
                        <input
                          id="corporate_partnerships"
                          type="text"
                          placeholder="Corporate partnerships..."
                          className="form-control"
                          value={formData.corporate_partnerships}
                          onChange={(e) => updateField('corporate_partnerships', e.target.value)}
                        />
                      </Field>
                    </div>

                    <h5 className="form-section-heading">{sectionNum++}. Recruitment Management Skills</h5>
                    <div className="form-row">
                      <Field label="Campus Recruitment Planning" optional name="campus_planning">
                        <textarea
                          id="campus_planning"
                          rows={3}
                          placeholder="Planning details..."
                          className="form-control"
                          value={formData.campus_planning}
                          onChange={(e) => updateField('campus_planning', e.target.value)}
                        />
                      </Field>
                      <Field label="Mass Hiring Drives" optional name="mass_hiring">
                        <textarea
                          id="mass_hiring"
                          rows={3}
                          placeholder="Mass hiring details..."
                          className="form-control"
                          value={formData.mass_hiring}
                          onChange={(e) => updateField('mass_hiring', e.target.value)}
                        />
                      </Field>
                      <Field label="Virtual Recruitment Drives" optional name="virtual_recruitment">
                        <textarea
                          id="virtual_recruitment"
                          rows={3}
                          placeholder="Virtual recruitment details..."
                          className="form-control"
                          value={formData.virtual_recruitment}
                          onChange={(e) => updateField('virtual_recruitment', e.target.value)}
                        />
                      </Field>
                      <Field label="Assessment Coordination" optional name="assessment_coordination">
                        <textarea
                          id="assessment_coordination"
                          rows={3}
                          placeholder="Assessment details..."
                          className="form-control"
                          value={formData.assessment_coordination}
                          onChange={(e) => updateField('assessment_coordination', e.target.value)}
                        />
                      </Field>
                      <Field label="Interview Scheduling" optional name="interview_scheduling">
                        <textarea
                          id="interview_scheduling"
                          rows={3}
                          placeholder="Scheduling details..."
                          className="form-control"
                          value={formData.interview_scheduling}
                          onChange={(e) => updateField('interview_scheduling', e.target.value)}
                        />
                      </Field>
                      <Field label="Student Database Management" optional name="student_db_management">
                        <textarea
                          id="student_db_management"
                          rows={3}
                          placeholder="Database management..."
                          className="form-control"
                          value={formData.student_db_management}
                          onChange={(e) => updateField('student_db_management', e.target.value)}
                        />
                      </Field>
                    </div>
                  </>
                )}

                {/* 7. Resume Upload */}
                <h5 className="form-section-heading">{sectionNum}. Resume Upload</h5>
                <div className="form-row">
                  <Field
                    label={
                      config.showPlacementMetrics
                        ? 'Upload Resume (PDF only, max 2MB)'
                        : 'Upload Resume (PDF only, max 200kB)'
                    }
                    name="attachment"
                    required
                    error={errors.attachment}
                    span="col-span-6"
                  >
                    <input
                      id="attachment"
                      type="file"
                      accept=".pdf,application/pdf"
                      className={errors.attachment ? 'form-control is-invalid' : 'form-control'}
                      onChange={(e) => updateField('attachment', e.target.files?.[0] || null)}
                    />
                  </Field>
                </div>

                <div className="form-actions">
                  <button type="submit" className="apply_btn">
                    Submit
                  </button>
                  <button type="button" className="btn-secondary" onClick={onBack}>
                    <ArrowLeftIcon size={13} /> Back to Careers
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
