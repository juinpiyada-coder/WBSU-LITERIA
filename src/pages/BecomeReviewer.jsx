import React, { useState } from 'react';
import AnimatedSection from '../components/AnimatedSection';
import { apiFetch, resolveFileUrl } from '../utils/api';
import { 
  FaUserGraduate, 
  FaBookOpen, 
  FaClock, 
  FaCheckCircle, 
  FaUpload, 
  FaTimes, 
  FaExternalLinkAlt, 
  FaInfoCircle, 
  FaShieldAlt,
  FaFilePdf
} from 'react-icons/fa';
import { toast } from 'react-toastify';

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

const BecomeReviewer = () => {
  // Form State
  const [formData, setFormData] = useState({
    // Section 1
    full_name: '',
    institutional_email: '',
    institution_department: '',
    academic_position: 'Assistant Professor',
    academic_position_other: '',
    orcid_or_scholar_url: '',
    
    // Section 2
    primary_domains: [],
    primary_domains_other: '',
    specific_research_area: '',
    keywords_raw: '',
    sample_publications: '',
    dissertation_doc_id: null,
    
    // Section 3
    monthly_hours: '5 – 8 hours / month (approx. 1 paper every 1–2 months)',
    max_simultaneous_reviews: '1 manuscript at a time',
    cope_ethics_agreement: false
  });

  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionComplete, setSubmissionComplete] = useState(false);

  // Compute parsed keywords array
  const parsedKeywords = formData.keywords_raw
    .split(',')
    .map(k => k.trim())
    .filter(k => k.length > 0);

  const keywordCount = parsedKeywords.length;

  const handleDomainToggle = (domain) => {
    setFormData(prev => {
      const exists = prev.primary_domains.includes(domain);
      const updated = exists 
        ? prev.primary_domains.filter(d => d !== domain)
        : [...prev.primary_domains, domain];
      return { ...prev, primary_domains: updated };
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size exceeds 25MB limit.');
      return;
    }

    setIsUploading(true);
    const data = new FormData();
    data.append('file', file);

    try {
      const res = await fetch('/api/docs/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: data
      });
      const result = await res.json();
      if (res.ok && result.data?.doc_id) {
        setFormData(prev => ({ ...prev, dissertation_doc_id: result.data.doc_id }));
        setUploadedFileName(file.name);
        toast.success('Dissertation title & approval page uploaded successfully!');
      } else {
        toast.error(result.message || 'File upload failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('File upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.cope_ethics_agreement) {
      toast.error('You must agree to the COPE peer review guidelines and confidentiality agreement.');
      return;
    }

    if (formData.academic_position === 'Other' && !formData.academic_position_other.trim()) {
      toast.error('Please specify your current academic position in the Other field.');
      return;
    }

    if (formData.primary_domains.length === 0 && !formData.primary_domains_other.trim()) {
      toast.error('Please select at least one primary academic domain.');
      return;
    }

    if (keywordCount !== 20) {
      toast.warning(`Please provide exactly 20 comma-separated keywords (Currently: ${keywordCount}/20).`);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        full_name: formData.full_name,
        institutional_email: formData.institutional_email,
        institution_department: formData.institution_department,
        academic_position: formData.academic_position,
        academic_position_other: formData.academic_position_other,
        orcid_or_scholar_url: formData.orcid_or_scholar_url,
        primary_domains: formData.primary_domains,
        primary_domains_other: formData.primary_domains_other,
        specific_research_area: formData.specific_research_area,
        keywords_20: parsedKeywords.join(', '),
        sample_publications: formData.sample_publications,
        dissertation_doc_id: formData.dissertation_doc_id,
        monthly_hours: formData.monthly_hours,
        max_simultaneous_reviews: formData.max_simultaneous_reviews,
        cope_ethics_agreement: formData.cope_ethics_agreement ? 1 : 0
      };

      const res = await apiFetch('/reviewer-profiles', {
        method: 'POST',
        body: payload
      });

      if (res.status === 'success') {
        setSubmissionComplete(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        toast.error(res.message || 'Failed to submit onboarding profile');
      }
    } catch (err) {
      console.error('Submission error:', err);
      toast.error(err.message || 'Error submitting onboarding profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatedSection animation="fade-up">
      <div className="flex-grow bg-[#FDFBF7] py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">

          {/* Confirmation Screen */}
          {submissionComplete ? (
            <div className="bg-white p-10 sm:p-14 rounded-3xl shadow-sm border border-[#E5E0D8] text-center">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl border border-emerald-100">
                <FaCheckCircle />
              </div>
              <h2 className="text-3xl font-serif font-bold text-[#1F2937] mb-4">
                Registration Profile Received
              </h2>
              <div className="bg-[#FAF7F0] border border-[#E8E2D5] rounded-2xl p-6 mb-8 text-left max-w-2xl mx-auto shadow-inner">
                <p className="text-base text-[#3E382E] leading-relaxed font-serif italic text-center">
                  "Welcome to the reviewer panel of <strong>The Literary Scientist</strong>! Your scholarly profile, expertise keywords, and time allocation have been entered into our editorial database. When a manuscript matching your specialization is received, you will receive an invitation containing the manuscript."
                </p>
              </div>

              <div className="text-sm text-slate-500 max-w-xl mx-auto space-y-2 mb-8">
                <p className="flex items-center justify-center gap-2">
                  <FaShieldAlt className="text-blue-700" />
                  <span>Your profile is queued for Super Admin review and qualification verification.</span>
                </p>
                <p>
                  You will be notified at <strong>{formData.institutional_email}</strong> once the editorial board approves your panel standing.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSubmissionComplete(false);
                  setFormData({
                    full_name: '',
                    institutional_email: '',
                    institution_department: '',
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
                }}
                className="inline-flex items-center justify-center px-6 py-3 bg-[#1F2937] text-white text-sm font-semibold rounded-xl hover:bg-black transition-all shadow-sm cursor-pointer"
              >
                Submit Another Application
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-3xl shadow-sm border border-[#E8E2D5] overflow-hidden">
              
              {/* Form Title & Description Header */}
              <div className="bg-[#242A38] text-white p-8 sm:p-12 border-b border-[#1A1F2C]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 text-xs font-mono tracking-wider uppercase mb-4 border border-blue-400/30">
                  Form 1: Reviewer Onboarding & Expertise Database
                </div>
                <h1 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-white mb-3">
                  The Literary Scientist — Reviewer Panel Onboarding
                </h1>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed font-light">
                  Thank you for joining the peer-review community of <em>The Literary Scientist</em>. This form registers your scholarly profile, methodological domain, research keywords, and review capacity into our editorial matching database.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="p-8 sm:p-12 space-y-12">

                {/* Section 1: Scholar Identification & Contact */}
                <div>
                  <div className="flex items-center gap-3 border-b border-[#EFECE6] pb-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center font-bold text-sm">
                      1
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#1F2937]">Section 1: Scholar Identification & Contact</h2>
                      <p className="text-xs text-slate-500">Provide your verified institutional credentials and scholarly identity.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 1. Full Name */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        1. Full Name (with Title/Prefix) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Dr. Eleanor Vance, PhD"
                        value={formData.full_name}
                        onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {/* 2. Institutional Email */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        2. Institutional Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. evance@oxford.ac.uk"
                        value={formData.institutional_email}
                        onChange={e => setFormData({ ...formData, institutional_email: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {/* 3. Primary Affiliation */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        3. Primary Institutional Affiliation & Department <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Faculty of English, University of Oxford"
                        value={formData.institution_department}
                        onChange={e => setFormData({ ...formData, institution_department: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {/* 4. Current Academic Position */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                        4. Current Academic Position / Rank <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {ACADEMIC_POSITIONS.map(pos => (
                          <label
                            key={pos}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                              formData.academic_position === pos
                                ? 'bg-blue-50/70 border-blue-600 text-blue-900 shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="academic_position"
                              value={pos}
                              checked={formData.academic_position === pos}
                              onChange={() => setFormData({ ...formData, academic_position: pos })}
                              className="text-blue-600 focus:ring-blue-500 h-4 w-4"
                            />
                            <span>{pos}</span>
                          </label>
                        ))}
                      </div>

                      {formData.academic_position === 'Other' && (
                        <div className="mt-3">
                          <input
                            type="text"
                            required
                            placeholder="Please specify your position or affiliation rank..."
                            value={formData.academic_position_other}
                            onChange={e => setFormData({ ...formData, academic_position_other: e.target.value })}
                            className="w-full px-4 py-2 rounded-xl border border-blue-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm bg-white"
                          />
                        </div>
                      )}
                    </div>

                    {/* 5. ORCID / Google Scholar */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        5. ORCID iD / Google Scholar Profile Link <span className="text-slate-400 font-normal lowercase">(optional)</span>
                      </label>
                      <input
                        type="url"
                        placeholder="https://orcid.org/0000-0002-1825-0097 or Google Scholar URL"
                        value={formData.orcid_or_scholar_url}
                        onChange={e => setFormData({ ...formData, orcid_or_scholar_url: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm transition-all bg-slate-50/50 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Research Profile & Interdisciplinary Specialization */}
                <div>
                  <div className="flex items-center gap-3 border-b border-[#EFECE6] pb-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-800 flex items-center justify-center font-bold text-sm">
                      2
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#1F2937]">Section 2: Research Profile & Interdisciplinary Specialization</h2>
                      <p className="text-xs text-slate-500">Define your sub-discipline, core keywords, and verified sample publications.</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* 1. Primary Academic Domain & Disciplines */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        1. Primary Academic Domain & Disciplines <span className="text-red-500">*</span>
                      </label>
                      <p className="text-xs text-slate-500 mb-3">Select your overarching disciplinary home(s).</p>
                      
                      <div className="space-y-2.5">
                        {DOMAIN_OPTIONS.map((domain, idx) => {
                          const isChecked = formData.primary_domains.includes(domain);
                          return (
                            <label
                              key={idx}
                              className={`flex items-start gap-3 p-3.5 rounded-xl border text-xs leading-relaxed cursor-pointer transition-all ${
                                isChecked
                                  ? 'bg-purple-50/60 border-purple-500 text-purple-950 shadow-xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleDomainToggle(domain)}
                                className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                              />
                              <span>{domain}</span>
                            </label>
                          );
                        })}

                        {/* Other domain */}
                        <div className="pt-2">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Other Domain (Fill-in if applicable):</label>
                          <input
                            type="text"
                            placeholder="e.g. Media Archaeology, Bio-art and Synthetic Aesthetics"
                            value={formData.primary_domains_other}
                            onChange={e => setFormData({ ...formData, primary_domains_other: e.target.value })}
                            className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 text-xs bg-slate-50/50 focus:bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Specific Research Area */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        2. Specific Research Area / Field of Expertise <span className="text-red-500">*</span>
                      </label>
                      <p className="text-xs text-slate-500 mb-2">
                        Detail your precise sub-discipline, period, critical lenses, or specialized methodology (e.g., "19th-century speculative fiction & thermodynamics", "Computational sentiment analysis of modern drama", "Ecofeminism in South Asian literature").
                      </p>
                      <textarea
                        required
                        rows={3}
                        placeholder="Detail your precise sub-discipline, historical period, critical lenses, and methodology..."
                        value={formData.specific_research_area}
                        onChange={e => setFormData({ ...formData, specific_research_area: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 text-sm bg-slate-50/50 focus:bg-white"
                      />
                    </div>

                    {/* 3. 20 Keywords of Expertise */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                          3. 20 Keywords of Expertise <span className="text-red-500">*</span>
                        </label>
                        <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${
                          keywordCount === 20 
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : keywordCount > 20
                            ? 'bg-red-100 text-red-800 border border-red-300'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}>
                          {keywordCount} / 20 Keywords Provided
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mb-2">
                        Provide exactly 20 comma-separated keywords or phrases reflecting your core research domains to facilitate automated reviewer-matching.
                      </p>
                      <textarea
                        required
                        rows={4}
                        placeholder="e.g. Victorian literature, thermodynamics, speculative fiction, digital stylometry, corpus linguistics, posthumanism, ecocriticism, narratology, science fiction, cognitive poetics, 19th-century periodicals, close reading, machine learning, sentiment analysis, steampunk, print culture, author attribution, environmental humanities, biopolitics, cybernetics"
                        value={formData.keywords_raw}
                        onChange={e => setFormData({ ...formData, keywords_raw: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 text-sm bg-slate-50/50 focus:bg-white font-mono"
                      />

                      {/* Live keyword chips preview */}
                      {parsedKeywords.length > 0 && (
                        <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                            Detected Keywords Preview ({keywordCount}):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {parsedKeywords.map((kw, i) => (
                              <span
                                key={i}
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                                  i < 20 
                                    ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                                    : 'bg-red-100 text-red-800 border border-red-200'
                                }`}
                              >
                                {i + 1}. {kw}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. Proof of Research / Sample Publications */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        4. Proof of Research / Sample Publications (DOIs & Links) <span className="text-red-500">*</span>
                      </label>
                      <p className="text-xs text-slate-500 mb-2">
                        Provide DOIs (preferred) or permanent URLs for 2 to 3 representative peer-reviewed publications, book chapters, or conference proceedings that demonstrate your research profile in the indicated area.
                      </p>
                      <textarea
                        required
                        rows={3}
                        placeholder="1. https://doi.org/10.1093/oxfordhb/9780199...&#10;2. https://doi.org/10.1080/08905495...&#10;3. Permanent repository or publication link"
                        value={formData.sample_publications}
                        onChange={e => setFormData({ ...formData, sample_publications: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 text-sm bg-slate-50/50 focus:bg-white font-mono"
                      />
                    </div>

                    {/* 5. Dissertation / Thesis Proof */}
                    <div className="p-4 bg-slate-50/60 rounded-2xl border border-slate-200">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        5. Academic Dissertation / Thesis Proof (MPhil / PhD / Doctoral Work) <span className="text-slate-400 font-normal lowercase">(optional)</span>
                      </label>
                      <p className="text-xs text-slate-500 mb-3">
                        If you have completed or submitted an MPhil, PhD, or equivalent higher research dissertation in this research area, please upload a PDF or image of the First Page / Title & Approval Page (showing Title, Candidate Name, Department, and University Approval/Signatures).
                      </p>

                      <div className="flex items-center gap-4">
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-xs">
                          <FaUpload className="text-slate-500" />
                          <span>{isUploading ? 'Uploading...' : 'Choose PDF or Image File'}</span>
                          <input
                            type="file"
                            accept=".pdf,image/png,image/jpeg,image/webp"
                            onChange={handleFileUpload}
                            disabled={isUploading}
                            className="hidden"
                          />
                        </label>

                        {uploadedFileName && (
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                            <FaFilePdf />
                            <span>{uploadedFileName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Availability & Time Commitment */}
                <div>
                  <div className="flex items-center gap-3 border-b border-[#EFECE6] pb-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-sm">
                      3
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#1F2937]">Section 3: Availability & Time Commitment</h2>
                      <p className="text-xs text-slate-500">Specify your review bandwidth and editorial ethics adherence.</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* 1. Dedicated Monthly Hours */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                        1. Dedicated Monthly Hours for The Literary Scientist <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {MONTHLY_HOURS.map((hours, idx) => (
                          <label
                            key={idx}
                            className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                              formData.monthly_hours === hours
                                ? 'bg-emerald-50/70 border-emerald-600 text-emerald-950 shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="monthly_hours"
                              value={hours}
                              checked={formData.monthly_hours === hours}
                              onChange={() => setFormData({ ...formData, monthly_hours: hours })}
                              className="mt-0.5 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                            />
                            <span>{hours}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* 2. Maximum Simultaneous Review Assignments */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                        2. Maximum Simultaneous Review Assignments <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {MAX_REVIEWS.map((rev, idx) => (
                          <label
                            key={idx}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                              formData.max_simultaneous_reviews === rev
                                ? 'bg-emerald-50/70 border-emerald-600 text-emerald-950 shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name="max_simultaneous_reviews"
                              value={rev}
                              checked={formData.max_simultaneous_reviews === rev}
                              onChange={() => setFormData({ ...formData, max_simultaneous_reviews: rev })}
                              className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                            />
                            <span>{rev}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* 3. Reviewer Ethics & Agreement */}
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          required
                          checked={formData.cope_ethics_agreement}
                          onChange={e => setFormData({ ...formData, cope_ethics_agreement: e.target.checked })}
                          className="mt-1 h-5 w-5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                        />
                        <div className="text-xs text-slate-700 leading-relaxed">
                          <strong className="block text-slate-900 font-bold mb-0.5">3. Reviewer Ethics & Agreement *</strong>
                          I agree to adhere to COPE (Committee on Publication Ethics) peer review guidelines, maintain strict double-blind confidentiality, and declare any conflicts of interest.
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-500">
                    All applications undergo Super Admin review prior to manuscript assignment matching.
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || keywordCount !== 20}
                    className={`w-full sm:w-auto px-8 py-3.5 rounded-xl text-white font-semibold text-sm transition-all shadow-md ${
                      keywordCount === 20 && !isSubmitting
                        ? 'bg-blue-900 hover:bg-blue-950 cursor-pointer'
                        : 'bg-slate-400 cursor-not-allowed opacity-70'
                    }`}
                  >
                    {isSubmitting ? 'Registering Scholarly Profile...' : 'Submit Reviewer Application'}
                  </button>
                </div>

              </form>
            </div>
          )}

        </div>
      </div>
    </AnimatedSection>
  );
};

export default BecomeReviewer;
