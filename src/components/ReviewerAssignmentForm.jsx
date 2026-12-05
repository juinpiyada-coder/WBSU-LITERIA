import React, { useState } from 'react';
import { 
  FaShieldAlt, 
  FaBook, 
  FaUserCheck, 
  FaCalendarAlt, 
  FaEnvelope, 
  FaFileAlt, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaSearch,
  FaInfoCircle
} from 'react-icons/fa';

export default function ReviewerAssignmentForm({
  article,
  reviewers = [],
  formData,
  setFormData,
  currentReviews = [],
  onDeleteReview = () => {}
}) {
  const [reviewerSearch, setReviewerSearch] = useState('');

  // Format manuscript ID display (e.g., TLS-2026-0142)
  const manuscriptIdFormatted = article?.article_id
    ? `TLS-${new Date().getFullYear()}-${String(article.article_id).padStart(4, '0')}`
    : 'TLS-PENDING';

  // Filter reviewers based on search query
  const filteredReviewers = reviewers.filter(r => {
    if (!reviewerSearch) return true;
    const s = reviewerSearch.toLowerCase();
    const name = (r.full_name || r.display_name || '').toLowerCase();
    const email = (r.institutional_email || r.email || '').toLowerCase();
    const dept = (r.institution_department || r.affiliation || '').toLowerCase();
    const area = (r.specific_research_area || r.academic_position || '').toLowerCase();
    return name.includes(s) || email.includes(s) || dept.includes(s) || area.includes(s);
  });

  const selectedReviewerObj = reviewers.find(r => 
    String(r.user_id || r.profile_id) === String(formData.reviewer_user_id)
  );

  return (
    <div className="space-y-4">
      {/* A. Manuscript Details */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2">
          <FaBook className="text-blue-600" /> A. Manuscript Details
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1">
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Manuscript ID
            </label>
            <input
              type="text"
              readOnly
              value={manuscriptIdFormatted}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 cursor-not-allowed"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Manuscript Title
            </label>
            <input
              type="text"
              readOnly
              value={article?.title || 'Untitled Manuscript'}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 truncate cursor-not-allowed"
              title={article?.title}
            />
          </div>
        </div>
      </div>

      {/* B. Reviewer Details */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2">
          <FaUserCheck className="text-blue-600" /> B. Reviewer Details & Role
        </div>

        <div className="space-y-3">
          {/* Reviewer Search bar */}
          <div className="relative">
            <FaSearch className="absolute left-3.5 top-3 text-gray-400 text-xs" />
            <input
              type="text"
              placeholder="Search eligible reviewer by name, email, department, or expertise..."
              value={reviewerSearch}
              onChange={(e) => setReviewerSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-400 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Select Reviewer <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.reviewer_user_id}
                onChange={(e) => setFormData({ ...formData, reviewer_user_id: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:outline-none focus:border-gray-400"
              >
                <option value="">-- Choose Eligible Reviewer from Database --</option>
                {filteredReviewers.map(r => (
                  <option key={r.user_id || r.profile_id} value={r.user_id}>
                    ✓ {r.full_name || r.display_name} ({r.institutional_email || r.email}) — [{r.academic_position || r.role_name || 'Reviewer'}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Reviewer Role <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.reviewer_role}
                onChange={(e) => setFormData({ ...formData, reviewer_role: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-900 focus:outline-none focus:border-gray-400"
              >
                <option value="Primary Reviewer">Primary Reviewer</option>
                <option value="Secondary Reviewer">Secondary Reviewer</option>
                <option value="Lead Statistical Reviewer">Lead Statistical Reviewer</option>
                <option value="Guest Specialist">Guest Specialist</option>
              </select>
            </div>
          </div>

          {/* Selected Reviewer Profile Card */}
          {selectedReviewerObj && (
            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-fadeIn">
              <div>
                <span className="font-bold text-gray-900">{selectedReviewerObj.full_name || selectedReviewerObj.display_name}</span>
                <span className="text-gray-500 ml-2">({selectedReviewerObj.institutional_email || selectedReviewerObj.email})</span>
                <div className="text-[11px] text-gray-600 mt-0.5">
                  Affiliation: <strong className="text-gray-800">{selectedReviewerObj.institution_department || selectedReviewerObj.affiliation || 'Department of Scholarly Studies'}</strong>
                  {selectedReviewerObj.specific_research_area && ` | Focus: ${selectedReviewerObj.specific_research_area}`}
                </div>
              </div>
              <span className="shrink-0 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-200">
                Verified Reviewer Panel
              </span>
            </div>
          )}
        </div>
      </div>

      {/* C. Review Schedule */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2">
          <FaCalendarAlt className="text-blue-600" /> C. Review Schedule & Deadlines
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Assignment Date (Invitation Issued)
            </label>
            <input
              type="date"
              value={formData.assignment_date}
              onChange={(e) => setFormData({ ...formData, assignment_date: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-gray-400"
            />
            <p className="text-[10px] text-gray-400 mt-1">Date on which the assignment/invitation is officially issued.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Review Due Date (Expected Submission Deadline) <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.review_due_date}
              onChange={(e) => setFormData({ ...formData, review_due_date: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs text-gray-900 font-bold focus:outline-none focus:border-gray-500"
            />
            <p className="text-[10px] text-gray-500 mt-1">
              Target deadline for report submission. Automated reminder will trigger 3 days prior.
            </p>
          </div>
        </div>
      </div>

      {/* D. Review Instructions */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2">
          <FaFileAlt className="text-blue-600" /> D. Review Protocol & Compliance Instructions
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Review Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {['Double-blind', 'Single-blind', 'Open review'].map(mode => (
                <label
                  key={mode}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    formData.review_type === mode
                      ? 'bg-blue-50 border-blue-400 font-bold text-blue-900'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <input
                    type="radio"
                    name="modal_review_type"
                    value={mode}
                    checked={formData.review_type === mode}
                    onChange={() => setFormData({ ...formData, review_type: mode })}
                    className="text-blue-600"
                  />
                  <span>{mode}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Conflict of Interest & Confidentiality checks */}
          <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.conflict_of_interest_confirmed}
                onChange={(e) => setFormData({ ...formData, conflict_of_interest_confirmed: e.target.checked })}
                className="mt-0.5 rounded text-blue-600"
              />
              <span className="text-xs text-gray-700 leading-tight">
                <strong className="text-gray-900">Conflict of Interest Confirmation:</strong> Require reviewer to confirm no direct institutional or co-author conflict of interest exists prior to accepting.
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.confidentiality_confirmed}
                onChange={(e) => setFormData({ ...formData, confidentiality_confirmed: e.target.checked })}
                className="mt-0.5 rounded text-blue-600"
              />
              <span className="text-xs text-gray-700 leading-tight">
                <strong className="text-gray-900">Confidentiality Confirmation:</strong> Require reviewer to agree to strict manuscript confidentiality under COPE guidelines.
              </span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Additional Instructions (Optional Editor Notes to Reviewer)
            </label>
            <textarea
              rows="2"
              value={formData.additional_instructions}
              onChange={(e) => setFormData({ ...formData, additional_instructions: e.target.value })}
              placeholder="e.g. Please evaluate the methodology in Section 3 and the LaTeX equations specifically..."
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:border-gray-400 focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* E. Assignment Notification */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-2">
          <FaEnvelope className="text-blue-600" /> E. Assignment Notification & Attachments
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.send_email_invitation}
              onChange={(e) => setFormData({ ...formData, send_email_invitation: e.target.checked })}
              className="rounded text-blue-600"
            />
            <span className="text-gray-800 font-medium">Send reviewer invitation by email (Default enabled)</span>
          </label>

          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.attach_manuscript_files}
              onChange={(e) => setFormData({ ...formData, attach_manuscript_files: e.target.checked })}
              className="rounded text-blue-600"
            />
            <span className="text-gray-800 font-medium">Attach manuscript & supplementary files (Default enabled)</span>
          </label>
        </div>

        <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
          <FaInfoCircle className="text-amber-600 mt-0.5 shrink-0" />
          <span>
            <strong>Editorial Lifecycle Notice:</strong> Once assigned, this review will remain in <strong>Pending</strong> status until the reviewer logs in to their dashboard and formally clicks Accept. Multiple reviewers can be independently assigned to this manuscript.
          </span>
        </div>
      </div>

      {/* Currently Assigned Reviewers Multi-List */}
      {currentReviews && currentReviews.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center justify-between border-b border-gray-100 pb-2">
            <span>Currently Assigned Reviewers ({currentReviews.length})</span>
            <span className="text-[10px] text-gray-500 font-normal">Independent review tracking per referee</span>
          </div>

          <div className="space-y-2">
            {currentReviews.map((rev, idx) => {
              const invStatus = rev.invitation_status || (rev.status === 'assigned' ? 'Pending' : 'Accepted');
              const revStatus = rev.review_status || (rev.status === 'completed' ? 'Submitted' : (rev.status === 'in_progress' ? 'In Progress' : 'Not Started'));

              return (
                <div key={idx} className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-gray-900 text-sm">{rev.reviewer_name}</strong>
                      <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-bold uppercase">
                        {rev.reviewer_role || 'Primary Reviewer'}
                      </span>
                      <span className="text-[10px] bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full font-medium">
                        {rev.review_type || 'Double-blind'}
                      </span>
                    </div>

                    <div className="text-[11px] text-gray-600 mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                      <span>Invitation: <strong className={invStatus === 'Accepted' ? 'text-emerald-700' : 'text-amber-700'}>{invStatus}</strong></span>
                      <span>Review Status: <strong>{revStatus}</strong></span>
                      {rev.due_date && <span>Due Date: <strong>{rev.due_date}</strong></span>}
                      {rev.recommendation && rev.recommendation !== 'pending' && (
                        <span>Recommendation: <strong className="uppercase text-purple-700">{rev.recommendation}</strong></span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteReview(rev.review_id)}
                    className="text-red-500 hover:text-red-700 font-bold text-xs p-1 hover:bg-red-50 rounded-lg transition-all self-end sm:self-center"
                    title="Remove Reviewer Assignment"
                  >
                    Remove Reviewer
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
