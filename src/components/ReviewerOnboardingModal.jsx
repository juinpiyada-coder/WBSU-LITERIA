import React, { useState } from 'react';
import { apiFetch } from '../utils/api';
import { 
  FaUserGraduate, 
  FaBookOpen, 
  FaClock, 
  FaCheckCircle, 
  FaTimes, 
  FaShieldAlt, 
  FaFilePdf, 
  FaUpload,
  FaPlusCircle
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

export default function ReviewerOnboardingModal({
  isOpen,
  onClose,
  onReviewerCreated = () => {}
}) {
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
    cope_ethics_agreement: true
  });

  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionComplete, setSubmissionComplete] = useState(false);

  if (!isOpen) return null;

  // Compute parsed keywords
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
      toast.error('You must agree to the COPE peer review guidelines.');
      return;
    }

    if (formData.academic_position === 'Other' && !formData.academic_position_other.trim()) {
      toast.error('Please specify the academic position.');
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
        cope_ethics_agreement: 1
      };

      const res = await apiFetch('/reviewer-profiles', {
        method: 'POST',
        body: payload
      });

      if (res.status === 'success') {
        const newProfileId = res.data?.profile_id;
        // As Super Admin, auto-approve this onboarded reviewer immediately so it is selectable right away!
        try {
          const appRes = await apiFetch(`/reviewer-profiles/approve?id=${newProfileId}`, {
            method: 'POST',
            body: { admin_notes: 'Directly onboarded by Super Admin via Workflow Assignment Modal' }
          });
          if (appRes.data?.user_id) {
            onReviewerCreated(appRes.data.user_id);
          }
        } catch (appErr) {
          console.warn('Auto approval warning:', appErr);
        }

        setSubmissionComplete(true);
      } else {
        toast.error(res.message || 'Failed to onboard reviewer');
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Error submitting reviewer onboarding');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 bg-black/75 flex items-center justify-center p-3 sm:p-6 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header */}
        <div className="bg-[#1E293B] text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 text-[10px] font-mono uppercase tracking-wider mb-1">
              Form 1: Reviewer Onboarding & Expertise Database
            </div>
            <h3 className="text-lg font-serif font-bold text-white">
              The Literary Scientist — Reviewer Panel Onboarding
            </h3>
            <p className="text-xs text-slate-300">
              Register reviewer profile, methodological domain, 20 keywords, and review capacity into the editorial matching database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl transition-all cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-8 text-xs text-slate-700">
          {submissionComplete ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl border border-emerald-200">
                <FaCheckCircle />
              </div>
              <h4 className="text-xl font-serif font-bold text-slate-900">
                Reviewer Successfully Onboarded & Approved!
              </h4>
              <div className="bg-[#FAF7F0] border border-[#E8E2D5] rounded-2xl p-5 max-w-xl mx-auto italic font-serif text-slate-800 leading-relaxed">
                "Welcome to the reviewer panel of <strong>The Literary Scientist</strong>! Your scholarly profile, expertise keywords, and time allocation have been entered into our editorial database. When a manuscript matching your specialization is received, you will receive an invitation containing the manuscript."
              </div>
              <p className="text-xs text-slate-500">
                This reviewer is now active in the database and selected for this manuscript.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-xl cursor-pointer"
              >
                Close & Return to Assignment
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              
              {/* Section 1 */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 border-b pb-2 border-slate-200">
                  <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-800 flex items-center justify-center text-[10px]">1</span>
                  Section 1: Scholar Identification & Contact
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      1. Full Name (with Title/Prefix) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Prof. Arthur Miller, PhD"
                      value={formData.full_name}
                      onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      2. Institutional Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="amiller@institution.edu"
                      value={formData.institutional_email}
                      onChange={e => setFormData({ ...formData, institutional_email: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      3. Primary Institutional Affiliation & Department *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Department of English, Harvard University"
                      value={formData.institution_department}
                      onChange={e => setFormData({ ...formData, institution_department: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      4. Current Academic Position / Rank *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ACADEMIC_POSITIONS.map(pos => (
                        <label key={pos} className="flex items-center gap-1.5 p-2 rounded-lg border text-[11px] bg-white cursor-pointer">
                          <input
                            type="radio"
                            name="onboard_academic_position"
                            value={pos}
                            checked={formData.academic_position === pos}
                            onChange={() => setFormData({ ...formData, academic_position: pos })}
                            className="text-blue-600"
                          />
                          <span className="truncate">{pos}</span>
                        </label>
                      ))}
                    </div>
                    {formData.academic_position === 'Other' && (
                      <input
                        type="text"
                        required
                        placeholder="Specify rank..."
                        value={formData.academic_position_other}
                        onChange={e => setFormData({ ...formData, academic_position_other: e.target.value })}
                        className="mt-2 w-full px-3 py-1.5 bg-white border border-blue-300 rounded-xl text-xs"
                      />
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      5. ORCID iD / Google Scholar Profile Link (Optional)
                    </label>
                    <input
                      type="url"
                      placeholder="https://orcid.org/0000-..."
                      value={formData.orcid_or_scholar_url}
                      onChange={e => setFormData({ ...formData, orcid_or_scholar_url: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2 */}
              <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-200 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-950 border-b pb-2 border-purple-200">
                  <span className="w-5 h-5 rounded-md bg-purple-100 text-purple-800 flex items-center justify-center text-[10px]">2</span>
                  Section 2: Research Profile & Interdisciplinary Specialization
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-purple-950 mb-1">
                      1. Primary Academic Domain & Disciplines *
                    </label>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto p-2 bg-white rounded-xl border border-purple-100">
                      {DOMAIN_OPTIONS.map((domain, i) => (
                        <label key={i} className="flex items-start gap-2 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.primary_domains.includes(domain)}
                            onChange={() => handleDomainToggle(domain)}
                            className="mt-0.5 rounded text-purple-600"
                          />
                          <span>{domain}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-purple-950 mb-1">
                      2. Specific Research Area / Field of Expertise *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Detail precise sub-discipline, historical period, critical lenses..."
                      value={formData.specific_research_area}
                      onChange={e => setFormData({ ...formData, specific_research_area: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-bold text-purple-950">
                        3. 20 Keywords of Expertise *
                      </label>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        keywordCount === 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                      }`}>
                        {keywordCount} / 20 Keywords
                      </span>
                    </div>
                    <textarea
                      required
                      rows={3}
                      placeholder="Enter exactly 20 comma-separated keywords or phrases..."
                      value={formData.keywords_raw}
                      onChange={e => setFormData({ ...formData, keywords_raw: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-purple-950 mb-1">
                      4. Proof of Research / Sample Publications (DOIs & Links) *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Provide DOIs or permanent URLs for 2 to 3 peer-reviewed publications..."
                      value={formData.sample_publications}
                      onChange={e => setFormData({ ...formData, sample_publications: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-purple-950 mb-1">
                      5. Academic Dissertation / Thesis Proof (Optional)
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer">
                        <FaUpload className="text-slate-500 text-[10px]" />
                        <span>{isUploading ? 'Uploading...' : 'Choose File'}</span>
                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      {uploadedFileName && (
                        <span className="text-emerald-700 font-bold text-xs truncate max-w-xs">{uploadedFileName}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3 */}
              <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-950 border-b pb-2 border-emerald-200">
                  <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px]">3</span>
                  Section 3: Availability & Time Commitment
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                      1. Dedicated Monthly Hours *
                    </label>
                    <select
                      value={formData.monthly_hours}
                      onChange={e => setFormData({ ...formData, monthly_hours: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-medium"
                    >
                      {MONTHLY_HOURS.map((h, i) => (
                        <option key={i} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                      2. Max Simultaneous Reviews *
                    </label>
                    <select
                      value={formData.max_simultaneous_reviews}
                      onChange={e => setFormData({ ...formData, max_simultaneous_reviews: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-medium"
                    >
                      {MAX_REVIEWS.map((m, i) => (
                        <option key={i} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 pt-1">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.cope_ethics_agreement}
                        onChange={e => setFormData({ ...formData, cope_ethics_agreement: e.target.checked })}
                        className="mt-0.5 rounded text-emerald-600"
                      />
                      <span className="text-[11px] text-slate-700 leading-tight">
                        <strong>3. Reviewer Ethics & Agreement:</strong> I agree to adhere to COPE (Committee on Publication Ethics) peer review guidelines, maintain strict double-blind confidentiality, and declare any conflicts of interest.
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || keywordCount !== 20}
                  className={`px-5 py-2.5 rounded-xl font-bold text-white transition-all ${
                    keywordCount === 20 && !isSubmitting
                      ? 'bg-blue-900 hover:bg-blue-950 cursor-pointer shadow-md'
                      : 'bg-slate-400 cursor-not-allowed opacity-75'
                  }`}
                >
                  {isSubmitting ? 'Onboarding & Approving...' : 'Complete Form 1 & Register Reviewer'}
                </button>
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
}
