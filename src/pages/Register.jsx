import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { COUNTRIES } from '../data/countries';
import { 
  FaUserEdit, 
  FaUserCheck, 
  FaUserShield, 
  FaEye, 
  FaEyeSlash, 
  FaArrowRight,
  FaShieldAlt,
  FaBookReader,
  FaGraduationCap,
  FaBuilding,
  FaGlobe,
  FaIdCard,
  FaIdBadge,
  FaWhatsapp,
  FaVenusMars,
  FaUpload,
  FaBookOpen
} from 'react-icons/fa';

const DOMAIN_OPTIONS = [
  "Literary Studies & Comparative Literature (e.g., British Literature, Postcolonial Literature, Comparative Poetics, Translation Studies)",
  "Digital Humanities & Computational Literary Studies (e.g., Stylometry, Text Mining, Corpus Linguistics, Cultural Analytics)",
  "Science & Technology Studies (STS) & History of Science (e.g., Philosophy of Science, Scientific Historiography, Medical Humanities)",
  "Cognitive Science & Neurohumanities (e.g., Empirical Aesthetics, Cognitive Narratology, Evolutionary Literary Theory)",
  "Environmental Humanities & Eco-criticism (e.g., Climate Fiction, Science and Ecology, Posthumanism)",
  "Interdisciplinary Physical / Life / Social Sciences (e.g., Evolutionary Biology, Information Sciences, Sociology of Literature)"
];

const ACADEMIC_POSITIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Postdoctoral Fellow",
  "Doctoral Candidate / PhD Researcher",
  "Independent Scholar",
  "Other"
];

const MONTHLY_HOURS = [
  "2 – 4 hours / month (approx. 1 paper per quarter)",
  "5 – 8 hours / month (approx. 1 paper every 1–2 months)",
  "9 – 12 hours / month (active recurring reviewer)",
  "15+ hours / month (willing to serve on the extended Review Board)"
];

const MAX_REVIEWS = [
  "1 manuscript at a time",
  "2 manuscripts at a time",
  "3+ manuscripts"
];

const roles = [
  {
    key: 'Author',
    label: 'Author',
    icon: FaUserEdit,
    description: 'Submit research manuscripts, track peer review milestones & publish scholarly articles',
    badge: 'Standard Access'
  },
  /*
  {
    key: 'Reviewer',
    label: 'Peer Reviewer',
    icon: FaUserCheck,
    description: 'Conduct double-blind manuscript evaluations, provide feedback & submit recommendations',
    badge: 'Expert Reviewer'
  },
  {
    key: 'Editor',
    label: 'Editor',
    icon: FaUserShield,
    description: 'Screen submissions, coordinate peer review boards, copyediting & issue publications',
    badge: 'Editorial Board'
  }
  */
];

const identityProofOptions = [
  { value: 'Aadhaar Card', label: 'Aadhaar Card', placeholder: 'e.g. 12-digit Aadhaar Number (XXXX-XXXX-XXXX)' },
  { value: 'PAN Card', label: 'PAN Card', placeholder: 'e.g. 10-character PAN (ABCDE1234F)' },
  { value: 'Driving License', label: 'Driving License', placeholder: 'e.g. State DL Number' },
  { value: 'Passport', label: 'Passport', placeholder: 'e.g. Passport Booklet Number' },
  { value: 'ABC ID', label: 'ABC ID (Academic Bank of Credits)', placeholder: 'e.g. 12-digit Academic Bank of Credits ID' },
  { value: 'Other', label: 'Other Government / Institutional ID', placeholder: 'e.g. Institutional ID / Govt Card Number' },
];

const inputClass = "w-full px-4 py-3 bg-white border border-[#E5E0D8] rounded-xl focus:outline-none focus:border-[#8E7C68] text-sm text-[#2C2C2C] font-medium transition-all placeholder:text-slate-400";
const labelClass = "block text-xs font-bold uppercase tracking-wider text-[#4A443D] mb-1.5 flex items-center gap-1.5";

const Register = () => {
  const [selectedRole, setSelectedRole] = useState('Author');
  const [title, setTitle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // New Requested Registration Fields
  const [gender, setGender] = useState('');
  const [citizenship, setCitizenship] = useState('India');
  const [affiliation, setAffiliation] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [instituteIdNumber, setInstituteIdNumber] = useState('');
  const [identityProofType, setIdentityProofType] = useState('Aadhaar Card');
  const [identityProofNumber, setIdentityProofNumber] = useState('');
  const [instituteIdFile, setInstituteIdFile] = useState(null);

  // Reviewer-specific Form 1 fields (Activated when selectedRole === 'Reviewer')
  const [reviewerData, setReviewerData] = useState({
    academic_position: 'Assistant Professor',
    academic_position_other: '',
    orcid_or_scholar_url: '',
    primary_domains: [],
    primary_domains_other: '',
    specific_research_area: '',
    keywords_raw: '',
    sample_publications: '',
    dissertation_doc_id: null,
    monthly_hours: '5 – 8 hours / month (approx. 1 paper every 1–2 months)',
    max_simultaneous_reviews: '1 manuscript at a time',
    cope_ethics_agreement: false
  });
  const [dissertationFile, setDissertationFile] = useState(null);
  const [dissertationUploading, setDissertationUploading] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  
  const navigate = useNavigate();
  const { signInWithGoogle } = useAuth();

  const disposableDomains = [
    'mailinator.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org',
    'guerrillamail.com', 'sharklasers.com', 'yopmail.com', 'throwawaymail.com',
    'dispostable.com', 'trashmail.com', 'fakeinbox.com', 'mytemp.email',
    'generator.email', 'maildrop.cc', 'burnermail.io', 'dropmail.me',
    'emailondeck.com', 'mytempmail.com', 'tempail.com', 'disposablemail.com'
  ];

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    const emailParts = cleanEmail.split('@');
    if (emailParts.length !== 2) {
      setError('Please enter a valid email address.');
      return;
    }

    const [userPart, domainPart] = emailParts;

    // Standard email validation (RFC 5322 compatible regex)
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailRegex.test(cleanEmail) || cleanEmail.length < 5 || cleanEmail.length > 254) {
      setError('Please enter a valid email address.');
      return;
    }

    if (disposableDomains.includes(domainPart)) {
      setError('Temporary / disposable emails are not permitted. Please use a permanent email (e.g. Gmail, Outlook, or institutional email).');
      return;
    }

    if (!affiliation.trim()) {
      setError('Please provide your Affiliation / Institute / University name.');
      return;
    }

    if (!whatsappNumber.trim()) {
      setError('Please provide your WhatsApp number for editorial notifications.');
      return;
    }

    if (!gender) {
      setError('Please select your Gender.');
      return;
    }

    if (!citizenship.trim()) {
      setError('Please specify your Citizenship / Country.');
      return;
    }

    if (!identityProofNumber.trim()) {
      setError('Please provide your Identity Proof Number / Document ID.');
      return;
    }

    if (!instituteIdFile) {
      setError('Please upload your Identity Proof Document.');
      return;
    }

    if (selectedRole === 'Reviewer') {
      if (reviewerData.academic_position === 'Other' && !reviewerData.academic_position_other.trim()) {
        setError('Please specify your academic position in the Other field.');
        return;
      }
      if (reviewerData.primary_domains.length === 0 && !reviewerData.primary_domains_other.trim()) {
        setError('Please select at least one primary academic domain.');
        return;
      }
      if (!reviewerData.specific_research_area.trim()) {
        setError('Please enter your specific research area / field of expertise.');
        return;
      }
      const rawKeywords = reviewerData.keywords_raw.split(',').map(k => k.trim()).filter(k => k.length > 0);
      if (rawKeywords.length !== 20) {
        setError(`Please provide exactly 20 comma-separated keywords of expertise (Currently: ${rawKeywords.length}/20).`);
        return;
      }
      if (!reviewerData.sample_publications.trim()) {
        setError('Please provide proof of research / sample publications (DOIs & links).');
        return;
      }
      if (!reviewerData.cope_ethics_agreement) {
        setError('You must agree to the COPE peer review guidelines and confidentiality.');
        return;
      }
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify your password.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      let instituteIdDocId = null;
      if (instituteIdFile) {
        const formData = new FormData();
        formData.append('file', instituteIdFile);
        formData.append('folder', 'identity_proofs');
        
        const docRes = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/docs`, {
          method: 'POST',
          body: formData
        });
        
        const docData = await docRes.json();
        if (docData.status === 'success' && docData.data?.doc_id) {
          instituteIdDocId = docData.data.doc_id;
        } else {
          throw new Error(docData.message || 'Failed to upload identity proof document');
        }
      }

      let dissertationDocId = reviewerData.dissertation_doc_id;
      if (selectedRole === 'Reviewer' && dissertationFile && !dissertationDocId) {
        try {
          const dData = new FormData();
          dData.append('file', dissertationFile);
          const dRes = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/docs/upload`, {
            method: 'POST',
            body: dData
          });
          const dJson = await dRes.json();
          if (dJson.data?.doc_id) {
            dissertationDocId = dJson.data.doc_id;
          }
        } catch (dErr) {
          console.warn('Dissertation file upload failed non-critically:', dErr);
        }
      }

      const fullDisplayName = title ? `${title} ${displayName}` : displayName;
      const data = await apiFetch('/auth/signup', {
        method: 'POST',
        body: { 
          display_name: fullDisplayName.trim(), 
          email: email.trim(), 
          password,
          role_name: selectedRole,
          gender,
          citizenship: citizenship.trim(),
          affiliation: affiliation.trim(),
          whatsapp_number: whatsappNumber.trim(),
          institute_id_number: instituteIdNumber.trim(),
          identity_proof_type: identityProofType,
          identity_proof_number: identityProofNumber.trim(),
          institute_id_doc_id: instituteIdDocId,
          // Form 1 fields (for Reviewer registration)
          academic_position: selectedRole === 'Reviewer' ? reviewerData.academic_position : null,
          academic_position_other: selectedRole === 'Reviewer' ? reviewerData.academic_position_other : null,
          orcid_or_scholar_url: selectedRole === 'Reviewer' ? reviewerData.orcid_or_scholar_url : null,
          primary_domains: selectedRole === 'Reviewer' ? reviewerData.primary_domains : null,
          primary_domains_other: selectedRole === 'Reviewer' ? reviewerData.primary_domains_other : null,
          specific_research_area: selectedRole === 'Reviewer' ? reviewerData.specific_research_area : null,
          keywords_20: selectedRole === 'Reviewer' ? reviewerData.keywords_raw : null,
          sample_publications: selectedRole === 'Reviewer' ? reviewerData.sample_publications : null,
          dissertation_doc_id: selectedRole === 'Reviewer' ? dissertationDocId : null,
          monthly_hours: selectedRole === 'Reviewer' ? reviewerData.monthly_hours : null,
          max_simultaneous_reviews: selectedRole === 'Reviewer' ? reviewerData.max_simultaneous_reviews : null,
          cope_ethics_agreement: selectedRole === 'Reviewer' ? (reviewerData.cope_ethics_agreement ? 1 : 0) : null
        }
      });

      toast.success(`Account created successfully as ${selectedRole}! Please sign in.`);
      navigate('/login');
      
    } catch (err) {
      setError(err.message || 'Registration failed');
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    
    if (!identityProofNumber.trim()) {
      setError('Please provide your Identity Proof Number / Document ID before continuing with Google.');
      return;
    }

    if (!instituteIdFile) {
      setError('Please upload your Identity Proof Document before continuing with Google.');
      return;
    }

    setGoogleLoading(true);

    const { user, error: googleError } = await signInWithGoogle();
    if (googleError) {
      setError(googleError);
      setGoogleLoading(false);
      return;
    }

    try {
      let instituteIdDocId = null;
      if (instituteIdFile) {
        const formData = new FormData();
        formData.append('file', instituteIdFile);
        formData.append('folder', 'identity_proofs');
        
        const docRes = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/docs`, {
          method: 'POST',
          body: formData
        });
        
        const docData = await docRes.json();
        if (docData.status === 'success' && docData.data?.doc_id) {
          instituteIdDocId = docData.data.doc_id;
        } else {
          throw new Error(docData.message || 'Failed to upload identity proof document');
        }
      }

      const idToken = await user.getIdToken();
      const data = await apiFetch('/auth/google', {
        method: 'POST',
        body: {
          idToken,
          email: user.email,
          display_name: user.displayName,
          photo_url: user.photoURL,
          uid: user.uid,
          role_name: selectedRole,
          gender: gender || 'Prefer not to say',
          citizenship: citizenship || 'India',
          affiliation: affiliation || 'Independent Academic',
          whatsapp_number: whatsappNumber || '',
          institute_id_number: instituteIdNumber || '',
          identity_proof_type: identityProofType,
          identity_proof_number: identityProofNumber || '',
          institute_id_doc_id: instituteIdDocId
        }
      });

      toast.success(`Welcome! Signed in as ${data.data?.role_name || selectedRole}`);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.data || {}));
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.data }));
      window.dispatchEvent(new Event('storage'));
      navigate(data.redirect_url || '/user/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Google registration failed');
      toast.error(err.message || 'Google registration failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  const currentIdPlaceholder = identityProofOptions.find(opt => opt.value === identityProofType)?.placeholder || 'Enter ID number';

  return (
    <main className="flex-grow flex items-center justify-center p-4 py-12 bg-[#F9F6F0]">
      <div className="w-full max-w-2xl bg-white p-8 sm:p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-[#E5E0D8] animate-fadeIn">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3.5 bg-[#1E2530] text-amber-300 rounded-2xl mb-3 shadow-xs">
            <FaGraduationCap className="w-7 h-7" />
          </div>
          <h2 className="text-3xl font-bold text-[#1E2530] font-serif tracking-tight">Create an Account</h2>
          <p className="text-[#8E7C68] text-sm mt-1 font-medium">Select your portal role and complete academic verification details</p>
        </div>

        {/* Role Toggle Tabs */}
        <div className="mb-8">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4A443D] mb-3 text-center">
            Choose Your Primary Role
          </label>

          <div className="grid grid-cols-1 gap-2 p-1.5 bg-[#FAF9F6] rounded-2xl border border-[#E5E0D8]">
            {roles.map(role => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.key;

              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => {
                    setSelectedRole(role.key);
                    setError('');
                  }}
                  className={`py-3 px-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all text-center relative ${
                    isSelected
                      ? 'bg-[#1E2530] text-white shadow-md'
                      : 'hover:bg-[#EAE5DD] text-[#5C5446]'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isSelected ? 'text-amber-300' : 'text-[#8E7C68]'}`} />
                  <span className="text-xs font-bold leading-tight">{role.label}</span>
                </button>
              );
            })}
          </div>

          {/* Role Description Card */}
          <div className="mt-3 p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/80 text-xs text-amber-950 flex items-start gap-2.5">
            <FaShieldAlt className="text-amber-700 w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <strong className="block font-bold text-amber-900 mb-0.5">
                Registering as: {selectedRole} ({roles.find(r => r.key === selectedRole)?.badge})
              </strong>
              <span>{roles.find(r => r.key === selectedRole)?.description}</span>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-xl text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleRegister} className="space-y-6">

          {/* Section 1: Personal & Identity */}
          <section className="space-y-4">
            <div className="pb-1 border-b border-slate-100 flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">1. Personal & Identity</span>
            </div>

            {/* Title & Full Name */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="w-full sm:w-1/3">
                <label className={labelClass} htmlFor="title">
                  Title
                </label>
                <select
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                >
                  <option value="">None</option>
                  <option value="Dr.">Dr.</option>
                  <option value="Prof.">Prof.</option>
                  <option value="Mr.">Mr.</option>
                  <option value="Ms.">Ms.</option>
                  <option value="Mrs.">Mrs.</option>
                </select>
              </div>

              <div className="w-full sm:w-2/3">
                <label className={labelClass} htmlFor="displayName">
                  Full Name *
                </label>
                <input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputClass}
                  placeholder="Jane Doe"
                  required
                />
              </div>
            </div>

            {/* Gender & Citizenship */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="gender">
                  <FaVenusMars className="text-slate-400" /> Gender *
                </label>
                <select
                  id="gender"
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className={labelClass} htmlFor="citizenship">
                  <FaGlobe className="text-slate-400" /> Citizenship / Nationality *
                </label>
                <select
                  id="citizenship"
                  required
                  value={citizenship}
                  onChange={(e) => setCitizenship(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Country</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Section 2: Academic Profile */}
          <section className="space-y-4 pt-2">
            <div className="pb-1 border-b border-slate-100 flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">2. Academic Profile</span>
            </div>

            {/* Current Academic Position / Rank (Peer Reviewer only) */}
            {selectedRole === 'Reviewer' && (
              <div>
                <label className={labelClass}>
                  <FaBookReader className="text-slate-400" /> Current Academic Position / Rank *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ACADEMIC_POSITIONS.map(pos => {
                    const isChecked = reviewerData.academic_position === pos;
                    return (
                      <label
                        key={pos}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          isChecked
                            ? 'border-[#1E2530] bg-white text-[#1E2530] font-bold shadow-xs'
                            : 'border-[#E5E0D8] bg-white/60 text-[#5C5446] hover:bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name="reg_academic_pos"
                          value={pos}
                          checked={isChecked}
                          onChange={() => setReviewerData(prev => ({ ...prev, academic_position: pos }))}
                          className="accent-[#1E2530]"
                        />
                        <span className="truncate">{pos}</span>
                      </label>
                    );
                  })}
                </div>
                {reviewerData.academic_position === 'Other' && (
                  <input
                    type="text"
                    required
                    placeholder="Specify academic position..."
                    value={reviewerData.academic_position_other}
                    onChange={e => setReviewerData(prev => ({ ...prev, academic_position_other: e.target.value }))}
                    className={`${inputClass} mt-2`}
                  />
                )}
              </div>
            )}

            {/* Affiliation / Institute Name */}
            <div>
              <label className={labelClass} htmlFor="affiliation">
                <FaBuilding className="text-slate-400" /> Affiliation / Institute / University Name *
              </label>
              <input
                id="affiliation"
                type="text"
                required
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                className={inputClass}
                placeholder="e.g. Department of English, University of Delhi"
              />
            </div>

            {/* ORCID iD / Google Scholar (Peer Reviewer only) */}
            {selectedRole === 'Reviewer' && (
              <div>
                <label className={labelClass} htmlFor="orcid">
                  <FaBookOpen className="text-slate-400" /> ORCID ID / Google Scholar Profile
                </label>
                <input
                  id="orcid"
                  type="url"
                  placeholder="https://orcid.org/0000-0002-1825-0097"
                  value={reviewerData.orcid_or_scholar_url}
                  onChange={e => setReviewerData(prev => ({ ...prev, orcid_or_scholar_url: e.target.value }))}
                  className={inputClass}
                />
              </div>
            )}

            {/* Institute ID & WhatsApp Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="instituteIdNumber">
                  <FaIdBadge className="text-slate-400" /> Institute ID No. / Roll No.
                </label>
                <input
                  id="instituteIdNumber"
                  type="text"
                  value={instituteIdNumber}
                  onChange={(e) => setInstituteIdNumber(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. EMP10482 / ROLL2024"
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="whatsappNumber">
                  <FaWhatsapp className="text-emerald-500" /> WhatsApp Number *
                </label>
                <input
                  id="whatsappNumber"
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. +91 9876543210"
                />
              </div>
            </div>

            {/* Identity Proof Selector & ID Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="identityProofType">
                  <FaIdCard className="text-slate-400" /> Identity Proof *
                </label>
                <select
                  id="identityProofType"
                  required
                  value={identityProofType}
                  onChange={(e) => setIdentityProofType(e.target.value)}
                  className={inputClass}
                >
                  {identityProofOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass} htmlFor="identityProofNumber">
                  Identity Proof No. *
                </label>
                <input
                  id="identityProofNumber"
                  type="text"
                  required
                  value={identityProofNumber}
                  onChange={(e) => setIdentityProofNumber(e.target.value)}
                  className={inputClass}
                  placeholder={currentIdPlaceholder}
                />
              </div>
            </div>

            {/* Upload Identity Proof Document */}
            <div>
              <label className={labelClass} htmlFor="instituteIdFile">
                <FaUpload className="text-slate-400" /> Upload Identity Proof Document *
              </label>
              <input
                id="instituteIdFile"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                required
                onChange={(e) => setInstituteIdFile(e.target.files[0])}
                className="w-full px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-xl focus:outline-none focus:border-[#8E7C68] text-sm text-[#2C2C2C] font-medium transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#1E2530] file:text-white hover:file:bg-[#2C384A]"
              />
              <p className="text-[10px] text-slate-500 mt-1">Please upload a clear scanned copy of your selected identity proof (PDF, JPG, PNG). Max 5MB.</p>
            </div>
          </section>

          {/* Section 2.1: Research Profile & Expertise Specialization (Peer Reviewer only) */}
          {selectedRole === 'Reviewer' && (
            <section className="space-y-4 pt-2">
              <div className="pb-1 border-b border-slate-100 flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">2.1 Research Profile & Expertise Specialization</span>
              </div>

              <div className="p-5 bg-[#FAF9F6] border border-[#E5E0D8] rounded-2xl space-y-5">
                {/* Primary Academic Domains */}
                <div>
                  <label className={labelClass}>
                    <FaBookOpen className="text-slate-400" /> Primary Academic Domains & Disciplines *
                  </label>
                  <div className="space-y-2 p-3 bg-white rounded-xl border border-[#E5E0D8] max-h-44 overflow-y-auto">
                    {DOMAIN_OPTIONS.map((domain, i) => (
                      <label key={i} className="flex items-start gap-2 text-xs text-[#4A443D] cursor-pointer leading-snug">
                        <input
                          type="checkbox"
                          checked={reviewerData.primary_domains.includes(domain)}
                          onChange={() => {
                            setReviewerData(prev => {
                              const exists = prev.primary_domains.includes(domain);
                              return {
                                ...prev,
                                primary_domains: exists
                                  ? prev.primary_domains.filter(d => d !== domain)
                                  : [...prev.primary_domains, domain]
                              };
                            });
                          }}
                          className="mt-0.5 rounded accent-[#1E2530]"
                        />
                        <span>{domain}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* 2.1.1 Other Domain */}
                <div>
                  <label className={labelClass} htmlFor="primaryDomainsOther">
                    2.1.1 Other Domain (if any)
                  </label>
                  <input
                    id="primaryDomainsOther"
                    type="text"
                    placeholder="e.g. Medical Humanities, Book History..."
                    value={reviewerData.primary_domains_other}
                    onChange={e => setReviewerData(prev => ({ ...prev, primary_domains_other: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                {/* 2.1.2 Specific Research Area */}
                <div>
                  <label className={labelClass} htmlFor="specificResearchArea">
                    2.1.2 Specific Research Area / Field of Expertise *
                  </label>
                  <textarea
                    id="specificResearchArea"
                    required
                    rows={2}
                    placeholder="e.g. 19th-century speculative fiction & thermodynamics, Stylometry..."
                    value={reviewerData.specific_research_area}
                    onChange={e => setReviewerData(prev => ({ ...prev, specific_research_area: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                {/* 2.1.3 Keywords */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#4A443D]" htmlFor="keywordsRaw">
                      2.1.3 20 Keywords of Your Expertise *
                    </label>
                    {(() => {
                      const kwCount = reviewerData.keywords_raw.split(',').map(k => k.trim()).filter(k => k.length > 0).length;
                      return (
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          kwCount === 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                        }`}>
                          {kwCount} / 20 Keywords
                        </span>
                      );
                    })()}
                  </div>
                  <textarea
                    id="keywordsRaw"
                    required
                    rows={3}
                    placeholder="Enter exactly 20 comma-separated keywords or phrases..."
                    value={reviewerData.keywords_raw}
                    onChange={e => setReviewerData(prev => ({ ...prev, keywords_raw: e.target.value }))}
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>

                {/* 2.1.4 Proof of Research */}
                <div>
                  <label className={labelClass} htmlFor="samplePublications">
                    2.1.4 Proof of Research / Sample Publications (DOIs & Links) *
                  </label>
                  <textarea
                    id="samplePublications"
                    required
                    rows={2}
                    placeholder="1. https://doi.org/10.1093/...&#10;2. https://doi.org/10.1080/..."
                    value={reviewerData.sample_publications}
                    onChange={e => setReviewerData(prev => ({ ...prev, sample_publications: e.target.value }))}
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>

                {/* 2.1.5 Dissertation / Thesis */}
                <div>
                  <label className={labelClass}>
                    2.1.5 Academic Dissertation or Thesis Title (Optional)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E5E0D8] rounded-xl text-xs font-bold text-[#4A443D] cursor-pointer hover:bg-[#FAF9F6] transition-all">
                      <FaUpload className="text-[#8E7C68] text-[10px]" />
                      <span>{dissertationUploading ? 'Uploading...' : 'Upload First Page / Title PDF'}</span>
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setDissertationFile(file);
                          setDissertationUploading(true);
                          try {
                            const dData = new FormData();
                            dData.append('file', file);
                            const res = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/docs/upload`, {
                              method: 'POST',
                              body: dData
                            });
                            const json = await res.json();
                            if (json.data?.doc_id) {
                              setReviewerData(prev => ({ ...prev, dissertation_doc_id: json.data.doc_id }));
                              toast.success('Dissertation proof uploaded!');
                            }
                          } catch (err) {
                            console.warn('Upload err', err);
                          } finally {
                            setDissertationUploading(false);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    {dissertationFile && (
                      <span className="text-emerald-700 font-bold text-xs truncate max-w-xs">{dissertationFile.name}</span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Section 3: Availability & Time Commitment (Peer Reviewer only) */}
          {selectedRole === 'Reviewer' && (
            <section className="space-y-4 pt-2">
              <div className="pb-1 border-b border-slate-100 flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">3. Availability & Time Commitment</span>
              </div>

              <div className="p-5 bg-[#FAF9F6] border border-[#E5E0D8] rounded-2xl space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass} htmlFor="monthlyHours">
                      3.1.1 Dedicated Monthly Hours *
                    </label>
                    <select
                      id="monthlyHours"
                      value={reviewerData.monthly_hours}
                      onChange={e => setReviewerData(prev => ({ ...prev, monthly_hours: e.target.value }))}
                      className={inputClass}
                    >
                      {MONTHLY_HOURS.map((h, i) => (
                        <option key={i} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="maxReviews">
                      3.1.2 Max Simultaneous Reviews *
                    </label>
                    <select
                      id="maxReviews"
                      value={reviewerData.max_simultaneous_reviews}
                      onChange={e => setReviewerData(prev => ({ ...prev, max_simultaneous_reviews: e.target.value }))}
                      className={inputClass}
                    >
                      {MAX_REVIEWS.map((m, i) => (
                        <option key={i} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 p-3.5 bg-white border border-[#E5E0D8] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reviewerData.cope_ethics_agreement}
                    onChange={e => setReviewerData(prev => ({ ...prev, cope_ethics_agreement: e.target.checked }))}
                    className="mt-0.5 rounded accent-[#1E2530]"
                  />
                  <span className="text-[11px] text-[#5C5446] leading-relaxed">
                    <strong className="block text-[#4A443D] mb-0.5">3.1.3 Reviewer Ethics & Agreement *</strong>
                    I agree to adhere to COPE (Committee on Publication Ethics) peer review guidelines, maintain strict double-blind confidentiality, and declare any conflicts of interest.
                  </span>
                </label>
              </div>
            </section>
          )}

          {/* Section 4: Portal Login Credentials */}
          <section className="space-y-4 pt-2">
            <div className="pb-1 border-b border-slate-100 flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">{selectedRole === 'Reviewer' ? '4.' : '3.'} Portal Login Credentials</span>
            </div>

            {/* Email Address */}
            <div>
              <label className={labelClass} htmlFor="email">
                Institutional / Work Email Address *
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="jane.doe@university.edu"
                required
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className={labelClass} htmlFor="password">
                  Password *
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-xs text-[#8E7C68] hover:text-[#1E2530] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {showPassword ? <><FaEyeSlash className="text-[10px]" /> Hide</> : <><FaEye className="text-[10px]" /> Show</>}
                </button>
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="Minimum 6 characters"
                required
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label className={labelClass} htmlFor="confirmPassword">
                Confirm Password *
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
                placeholder="Re-enter password"
                required
              />
            </div>
          </section>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3.5 px-6 bg-[#1E2530] hover:bg-[#2C384A] text-white font-bold rounded-xl shadow hover:shadow-md transition-all duration-300 disabled:opacity-50 flex justify-center items-center gap-2 text-sm tracking-wider uppercase cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Creating {selectedRole} Account...
              </span>
            ) : (
              <>Register as {selectedRole} <FaArrowRight className="text-xs" /></>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="mt-6 flex items-center gap-4">
          <div className="flex-grow h-px bg-[#E5E0D8]"></div>
          <span className="text-xs font-semibold text-[#8E7C68] uppercase tracking-wider">or continue with</span>
          <div className="flex-grow h-px bg-[#E5E0D8]"></div>
        </div>

        {/* Google Sign-Up Button */}
        <button
          type="button"
          onClick={handleGoogleSignUp}
          disabled={googleLoading}
          className="w-full mt-6 py-3.5 px-6 bg-white border-2 border-[#E5E0D8] text-[#1E2530] font-bold rounded-xl shadow-xs hover:bg-[#FAF9F6] hover:shadow transition-all duration-300 disabled:opacity-50 flex justify-center items-center gap-3 text-sm cursor-pointer"
        >
          {googleLoading ? (
            <svg className="animate-spin h-5 w-5 text-[#8E7C68]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Sign up with Google as {selectedRole}
            </>
          )}
        </button>
        
        {/* Footer Link */}
        <div className="mt-8 pt-6 border-t border-[#E5E0D8] text-center">
          <p className="text-xs text-[#8E7C68] font-medium">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#1E2530] hover:underline">
              Sign In
            </Link>
          </p>
        </div>

      </div>
    </main>
  );
};

export default Register;
