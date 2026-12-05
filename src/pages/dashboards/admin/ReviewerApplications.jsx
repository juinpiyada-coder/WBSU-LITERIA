import React, { useState, useEffect } from 'react';
import { apiFetch, resolveFileUrl } from '../../../utils/api';
import { 
  FaUserGraduate, 
  FaCheck, 
  FaTimes, 
  FaSearch, 
  FaFilter, 
  FaFilePdf, 
  FaExternalLinkAlt, 
  FaClock, 
  FaShieldAlt,
  FaEnvelope,
  FaUniversity,
  FaCheckCircle,
  FaTimesCircle,
  FaPaperPlane,
  FaUserPlus,
  FaTrash,
  FaEye,
  FaEyeSlash,
  FaKey,
  FaCopy,
  FaSyncAlt
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import ReviewerAssignmentForm from '../../../components/ReviewerAssignmentForm';

export default function ReviewerApplications() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Add Reviewer Modal State
  const [showAddReviewerModal, setShowAddReviewerModal] = useState(false);
  const [newReviewerEmail, setNewReviewerEmail] = useState('');
  const [newReviewerName, setNewReviewerName] = useState('');
  const [newReviewerPassword, setNewReviewerPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [addingReviewer, setAddingReviewer] = useState(false);
  const [createdReviewerInfo, setCreatedReviewerInfo] = useState(null);

  // Quick Assignment Modal State
  const [assigningReviewer, setAssigningReviewer] = useState(null);
  const [articlesList, setArticlesList] = useState([]);
  const [selectedArticleId, setSelectedArticleId] = useState('');
  const [assignmentFormData, setAssignmentFormData] = useState({
    reviewer_user_id: '',
    reviewer_role: 'Primary Reviewer',
    assignment_date: new Date().toISOString().split('T')[0],
    review_due_date: '',
    review_type: 'Double-blind',
    conflict_of_interest_confirmed: true,
    confidentiality_confirmed: true,
    additional_instructions: '',
    send_email_invitation: true,
    attach_manuscript_files: true
  });
  const [assignmentSubmitting, setAssignmentSubmitting] = useState(false);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
    let pwd = 'TLS-';
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewReviewerPassword(pwd);
  };

  const handleOpenAddReviewerModal = () => {
    setNewReviewerEmail('');
    setNewReviewerName('');
    generatePassword();
    setShowPassword(true);
    setCreatedReviewerInfo(null);
    setShowAddReviewerModal(true);
  };

  const handleCreateReviewer = async (e) => {
    e.preventDefault();
    if (!newReviewerEmail.trim()) {
      toast.error('Reviewer email is required');
      return;
    }
    if (!newReviewerPassword.trim()) {
      toast.error('Password is required');
      return;
    }

    setAddingReviewer(true);
    try {
      const res = await apiFetch('/reviewer-profiles/create-reviewer', {
        method: 'POST',
        body: {
          email: newReviewerEmail.trim(),
          password: newReviewerPassword.trim(),
          display_name: newReviewerName.trim()
        }
      });

      toast.success(res.message || 'Reviewer account created successfully!');
      setCreatedReviewerInfo({
        email: newReviewerEmail.trim(),
        password: newReviewerPassword.trim(),
        name: newReviewerName.trim() || newReviewerEmail.split('@')[0]
      });
      fetchProfiles();
    } catch (err) {
      toast.error(err.message || 'Failed to create reviewer account');
    } finally {
      setAddingReviewer(false);
    }
  };

  const handleDeleteReviewer = async (profile) => {
    const name = profile.full_name || profile.user_name || profile.institutional_email;
    if (!window.confirm(`Are you sure you want to remove reviewer "${name}"? This will delete their reviewer account and assigned reviews.`)) {
      return;
    }

    try {
      await apiFetch(`/reviewer-profiles/remove-reviewer?profile_id=${profile.profile_id || ''}&user_id=${profile.user_id || ''}`, {
        method: 'DELETE'
      });
      toast.success('Reviewer removed successfully');
      fetchProfiles();
      if (selectedProfile?.profile_id === profile.profile_id) {
        setSelectedProfile(null);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to remove reviewer');
    }
  };

  useEffect(() => {
    fetchProfiles();
    fetchArticles();
  }, [filterStatus]);

  const fetchArticles = async () => {
    try {
      const res = await apiFetch('/articles');
      setArticlesList(res.data || []);
    } catch (e) {
      console.warn('Failed to fetch articles for quick assign:', e);
    }
  };

  const openAssignModalForReviewer = (profile) => {
    setAssigningReviewer(profile);
    setSelectedArticleId(articlesList.length > 0 ? articlesList[0].article_id : '');
    setAssignmentFormData({
      reviewer_user_id: profile.user_id,
      reviewer_role: 'Primary Reviewer',
      assignment_date: new Date().toISOString().split('T')[0],
      review_due_date: '',
      review_type: 'Double-blind',
      conflict_of_interest_confirmed: true,
      confidentiality_confirmed: true,
      additional_instructions: '',
      send_email_invitation: true,
      attach_manuscript_files: true
    });
  };

  const handleExecuteAssignment = async (e) => {
    e.preventDefault();
    if (!selectedArticleId) {
      toast.error('Please select a target manuscript to assign.');
      return;
    }
    if (!assignmentFormData.reviewer_user_id) {
      toast.error('Reviewer user account is required.');
      return;
    }

    setAssignmentSubmitting(true);
    try {
      const user = JSON.parse(localStorage.getItem('user')) || {};
      await apiFetch('/reviews', {
        method: 'POST',
        body: {
          article_id: parseInt(selectedArticleId),
          reviewer_user_id: parseInt(assignmentFormData.reviewer_user_id),
          reviewer_role: assignmentFormData.reviewer_role,
          assignment_date: assignmentFormData.assignment_date,
          due_date: assignmentFormData.review_due_date || null,
          review_type: assignmentFormData.review_type,
          conflict_of_interest_confirmed: assignmentFormData.conflict_of_interest_confirmed ? 1 : 0,
          confidentiality_confirmed: assignmentFormData.confidentiality_confirmed ? 1 : 0,
          additional_instructions: assignmentFormData.additional_instructions || null,
          send_email_invitation: assignmentFormData.send_email_invitation ? 1 : 0,
          attach_manuscript_files: assignmentFormData.attach_manuscript_files ? 1 : 0,
          assigned_by: user.user_id || 1,
          invitation_status: 'Pending',
          review_status: 'Not Started',
          status: 'assigned'
        }
      });
      toast.success('Manuscript assigned to reviewer! Invitation sent in Pending status.');
      setAssigningReviewer(null);
    } catch (err) {
      toast.error(err.message || 'Failed to assign reviewer');
    } finally {
      setAssignmentSubmitting(false);
    }
  };

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      let query = '';
      if (filterStatus) query += `?status=${filterStatus}`;
      const res = await apiFetch(`/reviewer-profiles${query}`);
      setProfiles(res.data || []);
    } catch (err) {
      console.error('Failed to fetch reviewer profiles:', err);
      toast.error('Failed to load reviewer applications');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (profileId) => {
    if (!window.confirm('Approve this reviewer profile and authorize manuscript assignment?')) return;
    try {
      setActionLoading(true);
      await apiFetch(`/reviewer-profiles/approve?id=${profileId}`, {
        method: 'POST',
        body: { admin_notes: adminNotes }
      });
      toast.success('Reviewer profile approved successfully!');
      setSelectedProfile(null);
      setAdminNotes('');
      fetchProfiles();
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (profileId) => {
    const reason = prompt('Please provide reason for declining application:');
    if (reason === null) return;
    try {
      setActionLoading(true);
      await apiFetch(`/reviewer-profiles/reject?id=${profileId}`, {
        method: 'POST',
        body: { admin_notes: reason }
      });
      toast.info('Reviewer application status set to rejected');
      setSelectedProfile(null);
      fetchProfiles();
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Rejection failed');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = profiles.filter(p => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      p.full_name?.toLowerCase().includes(term) ||
      p.institutional_email?.toLowerCase().includes(term) ||
      p.institution_department?.toLowerCase().includes(term) ||
      p.keywords_20?.toLowerCase().includes(term) ||
      p.specific_research_area?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-100 text-blue-800 rounded-xl">
              <FaUserGraduate className="text-xl" />
            </span>
            <h1 className="text-2xl font-bold text-slate-800">Reviewer Panel & Expertise Database</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Super Admin Gate: Review scholar qualifications, verify 20 keywords & dissertations, and approve peer review eligibility.
          </p>
        </div>

        {/* Filter Badges & Add Button */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenAddReviewerModal}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FaUserPlus /> + Add Reviewer Account
          </button>

          {['pending', 'approved', 'rejected', ''].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer ${
                filterStatus === status
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {status || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <FaSearch className="absolute left-3.5 top-3 text-slate-400 text-xs" />
        <input
          type="text"
          placeholder="Search by scholar name, institutional email, research area, or keywords..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white"
        />
      </div>

      {/* Applications Table / Cards */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Loading reviewer profiles...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 text-xs">
          No reviewer applications found under this view.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Scholar & Affiliation</th>
                  <th className="px-4 py-3">Position & Domain</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Dissertation / Proof</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(profile => (
                  <tr key={profile.profile_id} className="hover:bg-slate-50/70 transition-all">
                    {/* Scholar */}
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{profile.full_name}</div>
                      <div className="text-[11px] text-slate-500">{profile.institutional_email}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[200px]">{profile.institution_department}</div>
                    </td>

                    {/* Position & Domain */}
                    <td className="px-4 py-3">
                      <span className="inline-block bg-blue-50 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-200">
                        {profile.academic_position === 'Other' ? profile.academic_position_other : profile.academic_position}
                      </span>
                      <div className="text-[11px] text-slate-600 font-medium mt-1 truncate max-w-[220px]">
                        {profile.specific_research_area}
                      </div>
                    </td>

                    {/* Capacity */}
                    <td className="px-4 py-3 text-slate-600">
                      <div className="font-semibold text-slate-800">{profile.max_simultaneous_reviews}</div>
                      <div className="text-[10px] text-slate-400">{profile.monthly_hours}</div>
                    </td>

                    {/* Proof */}
                    <td className="px-4 py-3">
                      {profile.dissertation_url ? (
                        <a
                          href={resolveFileUrl(profile.dissertation_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-[11px] text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-1 rounded-md border border-purple-200 font-semibold"
                        >
                          <FaFilePdf /> Proof PDF
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No upload (DOIs only)</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        profile.approval_status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : profile.approval_status === 'rejected'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}>
                        {profile.approval_status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedProfile(profile)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer"
                        >
                          Inspect
                        </button>

                        {profile.approval_status === 'approved' && (
                          <button
                            onClick={() => openAssignModalForReviewer(profile)}
                            className="px-2.5 py-1 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1 shadow-xs"
                            title="Assign Manuscript"
                          >
                            <FaPaperPlane className="text-[10px]" /> Assign
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteReviewer(profile)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                          title="Remove Reviewer"
                        >
                          <FaTrash className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inspect Profile Modal */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-6 rounded-t-3xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-blue-300">
                  Scholarly Reviewer Dossier #{selectedProfile.profile_id}
                </span>
                <h3 className="text-xl font-bold mt-0.5">{selectedProfile.full_name}</h3>
                <p className="text-xs text-slate-300">{selectedProfile.institutional_email} • {selectedProfile.institution_department}</p>
              </div>
              <button
                onClick={() => setSelectedProfile(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl"
              >
                <FaTimes />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs text-slate-700">
              {/* Status Banner */}
              <div className={`p-4 rounded-xl flex items-center justify-between ${
                selectedProfile.approval_status === 'approved' 
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' 
                  : selectedProfile.approval_status === 'rejected'
                  ? 'bg-rose-50 text-rose-900 border border-rose-200'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}>
                <div>
                  <strong>Status: </strong> 
                  <span className="uppercase font-bold">{selectedProfile.approval_status}</span>
                  {selectedProfile.approver_name && (
                    <span className="ml-2 font-normal">Approved by: {selectedProfile.approver_name}</span>
                  )}
                </div>
                {selectedProfile.orcid_or_scholar_url && (
                  <a
                    href={selectedProfile.orcid_or_scholar_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-blue-800 underline"
                  >
                    ORCID / Google Scholar <FaExternalLinkAlt className="text-[9px]" />
                  </a>
                )}
              </div>

              {/* Research Focus & Domains */}
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2 border-b pb-1">
                  Primary Domains & Specific Research Focus
                </h4>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {selectedProfile.primary_domains?.map((d, i) => (
                    <span key={i} className="bg-purple-50 text-purple-900 border border-purple-200 px-2 py-0.5 rounded text-[11px]">
                      {d}
                    </span>
                  ))}
                  {selectedProfile.primary_domains_other && (
                    <span className="bg-slate-100 text-slate-800 border border-slate-300 px-2 py-0.5 rounded text-[11px]">
                      Other: {selectedProfile.primary_domains_other}
                    </span>
                  )}
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800 leading-relaxed font-serif text-[13px]">
                  {selectedProfile.specific_research_area}
                </div>
              </div>

              {/* 20 Keywords */}
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2 border-b pb-1">
                  20 Editorial Keywords of Expertise
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProfile.keywords_20?.split(',').map((kw, i) => (
                    <span key={i} className="bg-blue-50 text-blue-900 border border-blue-200 px-2.5 py-1 rounded-md text-[11px] font-mono">
                      #{kw.trim()}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sample Publications */}
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2 border-b pb-1">
                  Sample Publications & Representative DOIs
                </h4>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 whitespace-pre-wrap font-mono text-[11px] text-slate-800">
                  {selectedProfile.sample_publications}
                </div>
              </div>

              {/* Time Commitment & Dissertation */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">Time Commitment</div>
                  <div>Monthly: {selectedProfile.monthly_hours}</div>
                  <div>Simultaneous: {selectedProfile.max_simultaneous_reviews}</div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">Dissertation Proof</div>
                  {selectedProfile.dissertation_url ? (
                    <a
                      href={resolveFileUrl(selectedProfile.dissertation_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-blue-800 font-bold underline"
                    >
                      <FaFilePdf /> View Title & Approval Page
                    </a>
                  ) : (
                    <span className="text-slate-400 italic">Not provided</span>
                  )}
                </div>
              </div>

              {/* Approval Action Form */}
              {selectedProfile.approval_status === 'pending' && (
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <label className="block text-xs font-bold text-slate-800">
                    Super Admin Editorial Notes (Optional):
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Verified affiliation with faculty directory. Approved for STS and Digital Humanities papers."
                    value={adminNotes}
                    onChange={e => setAdminNotes(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl text-xs bg-slate-50"
                  />
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      onClick={() => handleReject(selectedProfile.profile_id)}
                      disabled={actionLoading}
                      className="px-4 py-2 bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 rounded-xl font-semibold cursor-pointer"
                    >
                      Decline Application
                    </button>
                    <button
                      onClick={() => handleApprove(selectedProfile.profile_id)}
                      disabled={actionLoading}
                      className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
                    >
                      Approve & Grant Reviewer Access
                    </button>
                  </div>
                </div>
              )}

              {selectedProfile.approval_status === 'approved' && (
                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <button
                    onClick={() => {
                      const prof = selectedProfile;
                      setSelectedProfile(null);
                      openAssignModalForReviewer(prof);
                    }}
                    className="px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-xl text-xs cursor-pointer inline-flex items-center gap-2 shadow"
                  >
                    <FaPaperPlane /> Assign Manuscript to this Reviewer
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Reviewer Assignment Modal (Specification Implementation) */}
      {assigningReviewer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 text-blue-900 rounded-xl">
                  <FaShieldAlt className="text-base" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Assign Manuscript to {assigningReviewer.full_name || assigningReviewer.display_name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    JournalOS Editorial Workflow Specification
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAssigningReviewer(null)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100"
              >
                <FaTimes />
              </button>
            </div>

            {/* Select Manuscript to Assign */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Select Target Manuscript for Review *
              </label>
              <select
                value={selectedArticleId}
                onChange={(e) => setSelectedArticleId(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {articlesList.length === 0 ? (
                  <option value="">-- No manuscripts available in system --</option>
                ) : (
                  articlesList.map(a => (
                    <option key={a.article_id} value={a.article_id}>
                      TLS-{new Date().getFullYear()}-{String(a.article_id).padStart(4, '0')} : {a.title} ({a.status})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Full Reviewer Assignment Form Specification */}
            <form onSubmit={handleExecuteAssignment} className="space-y-4">
              <ReviewerAssignmentForm
                article={articlesList.find(a => String(a.article_id) === String(selectedArticleId))}
                reviewers={profiles.filter(p => p.approval_status === 'approved')}
                formData={assignmentFormData}
                setFormData={setAssignmentFormData}
                currentReviews={articlesList.find(a => String(a.article_id) === String(selectedArticleId))?.reviews || []}
              />

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setAssigningReviewer(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignmentSubmitting || !assignmentFormData.reviewer_user_id || !selectedArticleId}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {assignmentSubmitting ? 'Issuing Assignment...' : 'Assign Reviewer & Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Super Admin: Add Reviewer Account Modal */}
      {showAddReviewerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-scaleUp">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                  <FaUserPlus className="text-base" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Add Reviewer Account</h3>
                  <p className="text-[11px] text-slate-500">Auto-generate credentials for scholar to login</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddReviewerModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <FaTimes />
              </button>
            </div>

            {createdReviewerInfo ? (
              <div className="py-5 space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                  <FaCheckCircle className="text-emerald-600 text-3xl mx-auto" />
                  <h4 className="font-bold text-emerald-900 text-sm">Account Ready for Reviewer</h4>
                  <p className="text-xs text-emerald-700">
                    Share these login details with the reviewer. When they log in, they will be required to complete their academic onboarding form.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Email ID</span>
                    <strong className="text-slate-900 select-all font-mono">{createdReviewerInfo.email}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Password</span>
                    <strong className="text-slate-900 select-all font-mono bg-white px-2 py-1 rounded border border-slate-200 inline-block mt-0.5">
                      {createdReviewerInfo.password}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`Email: ${createdReviewerInfo.email}\nPassword: ${createdReviewerInfo.password}`);
                      toast.success('Credentials copied to clipboard!');
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FaCopy /> Copy Credentials
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddReviewerModal(false)}
                    className="px-5 py-2 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateReviewer} className="py-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Scholar Full Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={newReviewerName}
                    onChange={(e) => setNewReviewerName(e.target.value)}
                    placeholder="e.g. Dr. Eleanor Vance"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Reviewer Email ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={newReviewerEmail}
                    onChange={(e) => setNewReviewerEmail(e.target.value)}
                    placeholder="e.g. eleanor.vance@university.edu"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Auto-Generated Password <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={generatePassword}
                      className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FaSyncAlt className="text-[10px]" /> Regenerate
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={newReviewerPassword}
                      onChange={(e) => setNewReviewerPassword(e.target.value)}
                      placeholder="Enter or regenerate password"
                      className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                      {showPassword ? <FaEyeSlash className="text-xs" /> : <FaEye className="text-xs" />}
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-[11px] text-blue-900 leading-relaxed">
                  <strong>Notice:</strong> Once created, the reviewer can log in using these credentials. After login, they will be prompted to fill and submit their complete reviewer registration form before unlocking their full dashboard.
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddReviewerModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addingReviewer}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {addingReviewer ? 'Creating...' : 'Create Reviewer Account'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

