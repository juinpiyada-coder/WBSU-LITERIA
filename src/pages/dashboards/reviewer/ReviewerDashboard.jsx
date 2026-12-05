import React, { useState, useEffect, useRef } from 'react';
import { extractPdfPagesHtml } from '../../../utils/pdfTextExtractor';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Button,
  Chip,
  Stack,
  Divider,
  CircularProgress,
  LinearProgress,
  Avatar,
  IconButton,
  Tooltip,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Rating,
  Alert,
} from '@mui/material';
import {
  Shield as ShieldIcon,
  CheckCircle as CheckCircleIcon,
  HourglassEmpty as HourglassIcon,
  PictureAsPdf as PdfIcon,
  Article as ArticleIcon,
  RateReview as RateReviewIcon,
  Edit as EditIcon,
  Close as CloseIcon,
  Search as SearchIcon,
  Lock as LockIcon,
  Save as SaveIcon,
  Functions as FunctionsIcon,
  OpenInNew as OpenInNewIcon,
  FactCheck as FactCheckIcon,
  Speed as SpeedIcon,
  AutoAwesome as AutoAwesomeIcon,
  Verified as VerifiedIcon,
  AssignmentTurnedIn as AssignmentTurnedInIcon,
  AssignmentLate as AssignmentLateIcon,
  FormatBold as FormatBoldIcon,
  FormatItalic as FormatItalicIcon,
  FormatUnderlined as FormatUnderlinedIcon,
  StrikethroughS as StrikethroughIcon,
  FormatListBulleted as BulletListIcon,
  FormatListNumbered as NumberedListIcon,
  FormatAlignLeft as AlignLeftIcon,
  FormatAlignCenter as AlignCenterIcon,
  FormatAlignRight as AlignRightIcon,
  FormatAlignJustify as AlignJustifyIcon,
  Highlight as HighlightIcon,
  Download as DownloadIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  AccessTime as AccessTimeIcon,
} from '@mui/icons-material';
import { apiFetch, resolveFileUrl } from '../../../utils/api';
import { toast } from 'react-toastify';
import LatexEditorModal from '../../../components/LatexEditorModal';
import DocxEditorModal from '../../../components/DocxEditorModal';
import ReviewerOnboardingInline from '../../../components/ReviewerOnboardingInline';
import {
  FONT_SIZE_COMMAND_VALUES,
  downloadWordDocument,
  escapeHtml,
  htmlToPlainText,
  runEditorCommand,
  saveEditorSelection,
  toEditorHtml,
} from '../../../utils/richTextEditor';

const ReviewerDashboard = ({ activeFilter = 'ALL', activeTab = 'overview' }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReviewModal, setActiveReviewModal] = useState(null);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [activeLatexArticle, setActiveLatexArticle] = useState(null);
  const [activeDocxReview, setActiveDocxReview] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState(activeFilter);

  // Sync prop changes if parent/route provides specific filter
  useEffect(() => {
    if (activeFilter) {
      setFilterStatus(activeFilter);
    }
  }, [activeFilter, activeTab]);

  // Document Viewer / Word Editor States
  const [docViewerMode, setDocViewerMode] = useState('pdf'); // 'pdf' | 'word'
  const [docFontFamily, setDocFontFamily] = useState('Calibri');
  const [docFontSize, setDocFontSize] = useState('11pt');
  const [docHighlightColor, setDocHighlightColor] = useState('#FEF08A');
  const [isSavingDocComments, setIsSavingDocComments] = useState(false);
  const [isLoadingDocContent, setIsLoadingDocContent] = useState(false);
  const [pdfFrameSrc, setPdfFrameSrc] = useState('');
  const [docComments, setDocComments] = useState([]);
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');
  const docxEditorRef = useRef(null);
  const docSelectionRangeRef = useRef(null);
  const loadedDocRef = useRef(null);

  useEffect(() => {
    const targetUrl = viewingDoc?.streamUrl || viewingDoc?.url;
    if (!targetUrl) {
      setPdfFrameSrc('');
      return undefined;
    }

    let active = true;
    let objectUrl = null;
    fetch(targetUrl)
      .then((res) => {
        if (!res.ok) throw new Error('Fetch failed');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        setPdfFrameSrc(`${objectUrl}#toolbar=1&navpanes=0&scrollbar=1`);
      })
      .catch(() => {
        if (!active) return;
        setPdfFrameSrc(`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(targetUrl)}`);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [viewingDoc?.streamUrl, viewingDoc?.url]);

  useEffect(() => {
    if (!viewingDoc) {
      loadedDocRef.current = null;
      return undefined;
    }

    // Load once per opened manuscript. The word canvas stays mounted while the
    // reviewer toggles PDF/Word, so their annotations are never overwritten.
    const docKey = String(viewingDoc.id ?? '');
    if (loadedDocRef.current === docKey) return undefined;
    loadedDocRef.current = docKey;

    let cancelled = false;
    const applyHtml = (html) => {
      if (!cancelled && docxEditorRef.current) {
        docxEditorRef.current.innerHTML = html;
        docSelectionRangeRef.current = null;
      }
    };

    const loadRealDoc = async () => {
      setIsLoadingDocContent(true);
      try {
        const res = await apiFetch(`/docs/content?article_id=${viewingDoc.id}`);
        if (res?.data?.html) {
          const isFallbackAbstract = res.data.html.includes('Abstract & Core Thesis');
          const fileUrl = res.data.file_url || viewingDoc.streamUrl || viewingDoc.url;
          if (isFallbackAbstract && fileUrl) {
            try {
              const fullPdfHtml = await extractPdfPagesHtml(fileUrl, res.data.title || viewingDoc.title, viewingDoc.id);
              if (fullPdfHtml) {
                applyHtml(fullPdfHtml);
                return;
              }
            } catch (pdfErr) {
              console.warn('Client PDF text extraction failed, using backend HTML:', pdfErr);
            }
          }
          applyHtml(res.data.html);
          return;
        }
        throw new Error('No document content returned');
      } catch (err) {
        console.error('Failed to load real manuscript content for viewer:', err);
        applyHtml(`
            <h2 style="font-family: 'Calibri', sans-serif; color: #1E293B; margin-bottom: 8px;">
              ${escapeHtml(viewingDoc.title || 'Manuscript Evaluation')}
            </h2>
            <p style="color: #64748B; font-size: 10pt; margin-bottom: 24px; border-bottom: 1px solid #E2E8F0; padding-bottom: 8px;">
              Double-Blind Review Copy | Manuscript ID: #${escapeHtml(viewingDoc.id || 'N/A')}
            </p>
            <div style="background-color: #F8FAFC; border-left: 4px solid #185ABD; padding: 16px; margin-bottom: 24px;">
              <h3 style="font-size: 12pt; color: #185ABD; margin-top: 0;">Abstract</h3>
              <p style="line-height: 1.6; color: #334155;">${escapeHtml(viewingDoc.review?.article_abstract || 'No abstract text available.')}</p>
            </div>
            <p><mark style="background-color: #FEF08A;">[Click here to add reviewer notes or line-by-line observations]</mark></p>
          `);
      } finally {
        if (!cancelled) setIsLoadingDocContent(false);
      }
    };

    loadRealDoc();

    return () => {
      cancelled = true;
    };
  }, [viewingDoc?.id]);

  const executeDocCmd = (command, value = null) => {
    runEditorCommand(docxEditorRef.current, docSelectionRangeRef, command, value);
  };

  const handleDocHighlight = (color) => {
    setDocHighlightColor(color);
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      toast.info('Please select text in the paper first to highlight and comment.');
      return;
    }
    const range = sel.getRangeAt(0);
    if (!docxEditorRef.current || !docxEditorRef.current.contains(range.commonAncestorContainer)) {
      toast.info('Please select text inside the manuscript.');
      return;
    }
    const quote = sel.toString().trim();
    if (!quote) return;

    const commentId = `c_${Date.now()}`;
    const mark = document.createElement('mark');
    mark.setAttribute('data-comment-id', commentId);
    mark.style.backgroundColor = color;
    mark.style.borderBottom = '2px solid #D97706';
    mark.style.cursor = 'pointer';
    mark.style.padding = '1px 2px';
    mark.style.borderRadius = '2px';

    try {
      const fragment = range.extractContents();
      mark.appendChild(fragment);
      range.insertNode(mark);
      sel.removeAllRanges();
    } catch (e) {
      toast.error('Could not highlight across this selection. Try selecting within a paragraph.');
      return;
    }

    setDocComments((prev) => [
      ...prev,
      { id: commentId, quote, comment: '', color, createdAt: new Date().toLocaleTimeString() },
    ]);
    setActiveCommentId(commentId);
    setCommentDraft('');
  };

  const handleExportDocxFromViewer = () => {
    if (!docxEditorRef.current) {
      toast.info('There is no document content to export yet.');
      return;
    }
    downloadWordDocument(
      docxEditorRef.current.innerHTML,
      `Peer_Review_Manuscript_${viewingDoc?.id || 'Doc'}.doc`,
    );
    toast.success('Downloaded the annotated Word document successfully!');
  };

  const handleSaveDocxCommentsFromViewer = async () => {
    if (!docxEditorRef.current || !viewingDoc?.review?.review_id) {
      toast.info('Changes stored in editor session.');
      return;
    }
    const updatedHtml = docxEditorRef.current.innerHTML;
    setIsSavingDocComments(true);
    try {
      await apiFetch(`/reviews?id=${viewingDoc.review.review_id}`, {
        method: 'PUT',
        body: { review_comments: updatedHtml },
      });
      // Update the in-memory review so reopening this editor shows the
      // just-saved annotations without waiting for a refetch.
      setViewingDoc((prev) =>
        prev
          ? { ...prev, review: { ...prev.review, review_comments: updatedHtml } }
          : prev,
      );
      toast.success('Saved annotations directly to review evaluation!');
      await fetchReviews();
    } catch (err) {
      console.error('Failed to sync Word comments:', err);
      toast.error(err?.message || 'Failed to save comments to review form');
    } finally {
      setIsSavingDocComments(false);
    }
  };

  // Modal Form State
  const [formData, setFormData] = useState({
    recommendation: 'revisions_required',
    score_originality: 4,
    score_methodology: 4,
    score_literature: 4,
    score_clarity: 4,
    review_comments: '',
    confidential_comments: '',
    reviewFile: null,
  });
  const [submitting, setSubmitting] = useState(false);

  const user = JSON.parse(localStorage.getItem('user')) || {};

  // Reviewer Onboarding Check State
  const [profileLoading, setProfileLoading] = useState(true);
  const [hasCompletedProfile, setHasCompletedProfile] = useState(true);

  const checkReviewerProfile = async () => {
    if (!user.user_id) {
      setProfileLoading(false);
      return;
    }
    try {
      setProfileLoading(true);
      const res = await apiFetch(`/reviewer-profiles?user_id=${user.user_id}`);
      const prof = res?.data;
      // Profile is only considered fully complete once the reviewer has submitted their 20 keywords & domains (not placeholder)
      if (prof && prof.profile_id && prof.keywords_20 && prof.keywords_20 !== 'pending onboarding') {
        setHasCompletedProfile(true);
      } else {
        setHasCompletedProfile(false);
      }
    } catch (err) {
      // If no profile found (404), reviewer must complete registration
      setHasCompletedProfile(false);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    checkReviewerProfile();
  }, [user.user_id]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      if (!user.user_id) return;
      const res = await apiFetch(`/reviews?reviewer_id=${user.user_id}`);
      setReviews(res.data || []);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
      toast.error('Failed to load review assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [user.user_id]);

  const handleOpenReviewModal = (rev) => {
    setActiveReviewModal(rev);
    setFormData({
      recommendation: rev.recommendation === 'pending' || !rev.recommendation ? 'revisions_required' : rev.recommendation,
      score_originality: 4,
      score_methodology: 4,
      score_literature: 4,
      score_clarity: 4,
      review_comments: htmlToPlainText(rev.review_comments || ''),
      confidential_comments: rev.confidential_comments || '',
      reviewFile: null,
    });
  };

  const handleSubmitReview = async (isDraft = false) => {
    if (!activeReviewModal) return;

    if (!isDraft && !formData.review_comments.trim()) {
      toast.error('Please provide detailed review comments before submitting your final evaluation.');
      return;
    }

    setSubmitting(true);
    try {
      let docId = activeReviewModal.review_doc_id;

      if (formData.reviewFile) {
        const fileForm = new FormData();
        fileForm.append('file', formData.reviewFile);
        fileForm.append('uploaded_by', user.user_id || 1);
        fileForm.append('folder', 'reviews');

        const uploadRes = await apiFetch('/docs', {
          method: 'POST',
          body: fileForm,
        });
        if (uploadRes && uploadRes.data?.doc_id) {
          docId = uploadRes.data.doc_id;
        }
      }

      const statusToSet = isDraft ? 'in_progress' : 'completed';

      await apiFetch(`/reviews?id=${activeReviewModal.review_id}`, {
        method: 'PUT',
        body: {
          recommendation: formData.recommendation,
          review_comments: formData.review_comments,
          confidential_comments: formData.confidential_comments,
          review_doc_id: docId,
          status: statusToSet,
        },
      });

      if (isDraft) {
        toast.info('Working draft notes saved successfully!');
      } else {
        toast.success('Double-blind peer review submitted successfully! Thank you for your contribution.');
        setActiveReviewModal(null);
      }
      await fetchReviews();
    } catch (err) {
      console.error('Error submitting review:', err);
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptInvitation = async (rev) => {
    try {
      await apiFetch(`/reviews?id=${rev.review_id}`, {
        method: 'PUT',
        body: {
          status: 'in_progress',
          invitation_status: 'Accepted',
          review_status: 'In Progress'
        },
      });
      toast.success('Review invitation accepted! You can now evaluate the manuscript.');
      await fetchReviews();
    } catch (err) {
      console.error('Error accepting invitation:', err);
      toast.error('Failed to accept review invitation');
    }
  };

  const handleDeclineInvitation = async (rev) => {
    const reason = window.prompt('Optional: Please specify a reason for declining this review invitation:');
    if (reason === null) return; // User cancelled
    try {
      await apiFetch(`/reviews?id=${rev.review_id}`, {
        method: 'PUT',
        body: {
          status: 'cancelled',
          invitation_status: 'Declined',
          confidential_comments: reason ? `Declined reason: ${reason}` : 'Declined by reviewer',
        },
      });
      toast.info('Review invitation declined.');
      await fetchReviews();
    } catch (err) {
      console.error('Error declining invitation:', err);
      toast.error('Failed to decline review invitation');
    }
  };

  // Metrics calculations
  const totalReviews = reviews.length;
  const pendingReviews = reviews.filter(r => r.status === 'assigned' || r.status === 'in_progress').length;
  const completedReviews = reviews.filter(r => r.status === 'completed').length;
  const acceptedRecs = reviews.filter(r => r.recommendation === 'accept').length;
  const revisionsRecs = reviews.filter(r => ['revisions_required', 'resubmit_for_review'].includes(r.recommendation)).length;
  const declineRecs = reviews.filter(r => r.recommendation === 'decline').length;

  const getRecommendationChip = (rec) => {
    switch (rec) {
      case 'accept':
        return <Chip label="ACCEPT" size="small" color="success" sx={{ fontWeight: 800, fontSize: '0.7rem', borderRadius: 1.5, height: 24 }} />;
      case 'revisions_required':
        return <Chip label="MINOR REVISIONS" size="small" sx={{ fontWeight: 800, fontSize: '0.7rem', borderRadius: 1.5, height: 24, bgcolor: '#FEF3C7', color: '#92400E' }} />;
      case 'resubmit_for_review':
        return <Chip label="MAJOR REVISIONS" size="small" sx={{ fontWeight: 800, fontSize: '0.7rem', borderRadius: 1.5, height: 24, bgcolor: '#EDE9FE', color: '#5B21B6' }} />;
      case 'decline':
        return <Chip label="DECLINE" size="small" color="error" sx={{ fontWeight: 800, fontSize: '0.7rem', borderRadius: 1.5, height: 24 }} />;
      case 'pending':
      default:
        return <Chip label="PENDING EVALUATION" size="small" variant="outlined" sx={{ fontWeight: 800, fontSize: '0.7rem', borderRadius: 1.5, height: 24, color: '#64748B' }} />;
    }
  };

  const filteredReviews = reviews.filter(rev => {
    const matchesSearch =
      (rev.article_title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rev.article_abstract || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rev.article_keywords || '').toLowerCase().includes(searchTerm.toLowerCase());

    if (filterStatus === 'ALL') return matchesSearch;
    if (filterStatus === 'invitations') return matchesSearch && (rev.status === 'assigned' || rev.recommendation === 'pending');
    if (filterStatus === 'assigned') return matchesSearch && (rev.status === 'assigned' || rev.status === 'in_progress');
    if (filterStatus === 'completed') return matchesSearch && rev.status === 'completed';
    return matchesSearch && rev.status === filterStatus;
  });

  if (profileLoading) {
    return (
      <Box sx={{ maxWidth: 1280, mx: 'auto', p: 4, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  // If reviewer has not completed Form 1 onboarding, enforce registration form before unlocking dashboard
  if (!hasCompletedProfile) {
    return (
      <Box sx={{ maxWidth: 1000, mx: 'auto', p: { xs: 2, sm: 3, md: 4 } }}>
        <ReviewerOnboardingInline
          onReviewerCreated={() => {
            setHasCompletedProfile(true);
            fetchReviews();
          }}
          onCancel={() => {}}
        />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1280, mx: 'auto', p: { xs: 1, sm: 2, md: 3.5 } }}>
      
      {/* 1. Hero Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4.5 },
          mb: 4,
          borderRadius: 4.5,
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #1E1B4B 100%)',
          color: '#fff',
          boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.35)',
          position: 'relative',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        {/* Ambient glow orb */}
        <Box
          sx={{
            position: 'absolute',
            top: -80,
            right: -80,
            width: 320,
            height: 320,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, rgba(56, 189, 248, 0.12) 50%, rgba(0,0,0,0) 70%)',
          }}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={3.5}>
          <Box sx={{ zIndex: 1, maxWidth: 720 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" useFlexGap flexWrap="wrap" sx={{ mb: 2 }}>
              <Chip
                icon={<LockIcon sx={{ fontSize: '13px !important', color: '#FBBF24 !important' }} />}
                label="Double-Blind Anonymization Active"
                size="small"
                sx={{
                  bgcolor: 'rgba(251, 191, 36, 0.15)',
                  color: '#FBBF24',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  borderRadius: 2,
                  border: '1px solid rgba(251, 191, 36, 0.3)',
                  backdropFilter: 'blur(10px)',
                }}
              />
              <Chip
                icon={<VerifiedIcon sx={{ fontSize: '14px !important', color: '#34D399 !important' }} />}
                label="Reviewer Intelligence Suite"
                size="small"
                sx={{
                  bgcolor: 'rgba(52, 211, 153, 0.15)',
                  color: '#34D399',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  borderRadius: 2,
                  border: '1px solid rgba(52, 211, 153, 0.3)',
                  backdropFilter: 'blur(10px)',
                }}
              />
            </Stack>

            <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: -0.8, lineHeight: 1.15, fontSize: { xs: '1.8rem', md: '2.3rem' } }}>
              Peer Reviewer Workspace & Evaluations
            </Typography>
            <Typography variant="body1" sx={{ color: '#94A3B8', mt: 1.2, fontSize: '0.92rem', lineHeight: 1.6 }}>
              Welcome, {user.display_name || user.displayName || user.email?.split('@')[0] || 'Distinguished Peer Reviewer'}. Evaluate assigned scholarly manuscripts under strict double-blind protocols with LaTeX equation proofing and multi-tier rubric assessments.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* 2. Stat Summary Metric Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        
        {/* All Reviews */}
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper
            elevation={0}
            onClick={() => setFilterStatus('ALL')}
            sx={{
              p: 2.8,
              borderRadius: 4,
              border: filterStatus === 'ALL' ? '2px solid #3B82F6' : '1px solid #E2E8F0',
              bgcolor: '#FFFFFF',
              boxShadow: '0 4px 20px -2px rgba(0,0,0,0.04)',
              cursor: 'pointer',
              transition: 'all 0.25s ease-in-out',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 16px 30px -10px rgba(37, 99, 235, 0.15)', borderColor: '#BFDBFE' },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.9, fontSize: '0.72rem' }}>
                All Manuscripts
              </Typography>
              <Avatar sx={{ bgcolor: '#EFF6FF', color: '#2563EB', width: 42, height: 42, borderRadius: 3 }}>
                <ArticleIcon sx={{ fontSize: 22 }} />
              </Avatar>
            </Stack>

            <Typography variant="h3" sx={{ fontWeight: 900, color: '#0F172A', letterSpacing: -1.2, mb: 2 }}>
              {totalReviews}
            </Typography>

            <Divider sx={{ mb: 1.5, borderColor: '#F1F5F9' }} />

            <Stack direction="row" spacing={2} alignItems="center" sx={{ justifyContent: 'space-between', width: '100%' }}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>Total Queue</Typography>
              <Typography variant="caption" sx={{ color: '#0F172A', fontWeight: 800 }}>100% Assigned</Typography>
            </Stack>
          </Paper>
        </Grid>

        {/* Pending / Active Reviews */}
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper
            elevation={0}
            onClick={() => setFilterStatus('assigned')}
            sx={{
              p: 2.8,
              borderRadius: 4,
              border: (filterStatus === 'assigned' || filterStatus === 'invitations') ? '2px solid #F59E0B' : '1px solid #FEF08A',
              bgcolor: '#FEFCE8',
              boxShadow: '0 4px 20px -2px rgba(234, 179, 8, 0.05)',
              cursor: 'pointer',
              transition: 'all 0.25s ease-in-out',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 16px 30px -10px rgba(234, 179, 8, 0.2)', borderColor: '#FACC15' },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#854D0E', textTransform: 'uppercase', letterSpacing: 0.9, fontSize: '0.72rem' }}>
                My Reviews (In Progress)
              </Typography>
              <Avatar sx={{ bgcolor: '#FEF08A', color: '#CA8A04', width: 42, height: 42, borderRadius: 3 }}>
                <HourglassIcon sx={{ fontSize: 22 }} />
              </Avatar>
            </Stack>

            <Typography variant="h3" sx={{ fontWeight: 900, color: '#A16207', letterSpacing: -1.2, mb: 2 }}>
              {pendingReviews}
            </Typography>

            <Divider sx={{ mb: 1.5, borderColor: '#FEF08A' }} />

            <Stack direction="row" spacing={2} alignItems="center" sx={{ justifyContent: 'space-between', width: '100%' }}>
              <Typography variant="caption" sx={{ color: '#854D0E', fontWeight: 600 }}>Requires Action</Typography>
              <Typography variant="caption" sx={{ color: '#A16207', fontWeight: 800 }}>Pending Feedback</Typography>
            </Stack>
          </Paper>
        </Grid>

        {/* Completed Evaluations */}
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper
            elevation={0}
            onClick={() => setFilterStatus('completed')}
            sx={{
              p: 2.8,
              borderRadius: 4,
              border: filterStatus === 'completed' ? '2px solid #10B981' : '1px solid #BBF7D0',
              bgcolor: '#F0FDF4',
              boxShadow: '0 4px 20px -2px rgba(34, 197, 94, 0.05)',
              cursor: 'pointer',
              transition: 'all 0.25s ease-in-out',
              '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 16px 30px -10px rgba(34, 197, 94, 0.2)', borderColor: '#4ADE80' },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, color: '#166534', textTransform: 'uppercase', letterSpacing: 0.9, fontSize: '0.72rem' }}>
                Completed Reviews
              </Typography>
              <Avatar sx={{ bgcolor: '#DCFCE7', color: '#16A34A', width: 42, height: 42, borderRadius: 3 }}>
                <CheckCircleIcon sx={{ fontSize: 22 }} />
              </Avatar>
            </Stack>

            <Typography variant="h3" sx={{ fontWeight: 900, color: '#15803D', letterSpacing: -1.2, mb: 2 }}>
              {completedReviews}
            </Typography>

            <Divider sx={{ mb: 1.5, borderColor: '#BBF7D0' }} />

            <Stack direction="row" spacing={2} alignItems="center" sx={{ justifyContent: 'space-between', width: '100%' }}>
              <Typography variant="caption" sx={{ color: '#166534', fontWeight: 600 }}>Completed Reviews</Typography>
              <Typography variant="caption" sx={{ color: '#15803D', fontWeight: 800 }}>
                {totalReviews > 0 ? Math.round((completedReviews / totalReviews) * 100) : 100}% Done
              </Typography>
            </Stack>
          </Paper>
        </Grid>

      </Grid>

      {/* 3. Assigned Manuscripts Review List */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3.5 },
          borderRadius: 4.5,
          border: '1px solid #E2E8F0',
          bgcolor: '#FFFFFF',
          boxShadow: '0 4px 20px -2px rgba(0,0,0,0.03)',
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0F172A', letterSpacing: -0.4 }}>
              Assigned Manuscripts & Double-Blind Evaluations
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B' }}>
              Conduct peer review, examine blind PDF manuscripts, inspect LaTeX equations, and submit evaluations.
            </Typography>
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center">
            {/* Search */}
            <TextField
              size="small"
              placeholder="Search manuscripts, topics..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#94A3B8', fontSize: 19 }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                width: { xs: '100%', sm: 260 },
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                  bgcolor: '#F8FAFC',
                  fontSize: '0.85rem',
                },
              }}
            />

            {/* Filter Buttons */}
            <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap">
              {[
                { label: 'All', val: 'ALL' },
                { label: 'Invitations', val: 'invitations' },
                { label: 'In Progress', val: 'assigned' },
                { label: 'Completed', val: 'completed' },
              ].map((tab) => (
                <Chip
                  key={tab.val}
                  label={tab.label}
                  size="small"
                  clickable
                  onClick={() => setFilterStatus(tab.val)}
                  sx={{
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    borderRadius: 2,
                    px: 0.8,
                    bgcolor: filterStatus === tab.val ? '#0F172A' : '#F1F5F9',
                    color: filterStatus === tab.val ? '#FFFFFF' : '#64748B',
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </Stack>
          </Stack>
        </Stack>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress size={32} />
          </Box>
        ) : filteredReviews.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center', bgcolor: '#F8FAFC', borderRadius: 3.5, border: '1px dashed #CBD5E1' }}>
            <Avatar sx={{ bgcolor: '#EFF6FF', color: '#2563EB', width: 56, height: 56, mx: 'auto', mb: 2 }}>
              <ShieldIcon sx={{ fontSize: 28 }} />
            </Avatar>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#334155' }}>
              No Assigned Manuscripts Matching Filter
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748B', maxWidth: 460, mx: 'auto', mt: 0.5 }}>
              You do not have any active peer-review tasks matching this filter criteria.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2.5}>
            {filteredReviews.map((rev) => {
              const isCompleted = rev.status === 'completed';

              return (
                <Paper
                  key={rev.review_id}
                  elevation={0}
                  sx={{
                    p: { xs: 2.5, sm: 3 },
                    borderRadius: 3.5,
                    border: '1px solid #E2E8F0',
                    bgcolor: isCompleted ? '#FCFDFE' : '#FFFFFF',
                    transition: 'all 0.2s',
                    '&:hover': {
                      borderColor: '#94A3B8',
                      boxShadow: '0 8px 24px -4px rgba(0,0,0,0.06)',
                      transform: 'translateY(-2px)',
                    },
                  }}
                >
                  <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'flex-start' }} spacing={2.5}>
                    <Box sx={{ flex: 1 }}>
                      
                      {/* Top Badges */}
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 1.2 }}>
                        <Chip
                          label={`Blind ID #${rev.article_id || rev.review_id}`}
                          size="small"
                          sx={{ bgcolor: '#0F172A', color: '#FFFFFF', fontWeight: 800, fontSize: '0.68rem', height: 24, borderRadius: 1.5 }}
                        />
                        <Chip
                          icon={<LockIcon sx={{ fontSize: '12px !important', color: '#64748B !important' }} />}
                          label="Author Concealed"
                          size="small"
                          sx={{ bgcolor: '#F1F5F9', color: '#475569', fontWeight: 700, fontSize: '0.68rem', height: 24, borderRadius: 1.5 }}
                        />
                        {getRecommendationChip(rev.recommendation)}
                        <Chip
                          label={isCompleted ? 'Evaluation Completed' : 'Pending Evaluation'}
                          size="small"
                          color={isCompleted ? 'success' : 'warning'}
                          sx={{ fontWeight: 800, fontSize: '0.68rem', height: 24, borderRadius: 1.5 }}
                        />
                        {rev.due_date && (
                          <Typography variant="caption" sx={{ color: '#D97706', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <AccessTimeIcon sx={{ fontSize: 14 }} /> Due: {new Date(rev.due_date).toLocaleDateString()}
                          </Typography>
                        )}
                      </Stack>

                      {/* Manuscript Title */}
                      <Typography variant="h6" sx={{ fontWeight: 800, color: '#0F172A', lineHeight: 1.35, mb: 1 }}>
                        {rev.article_title || 'Scholarly Manuscript'}
                      </Typography>

                      {/* Abstract */}
                      {rev.article_abstract && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: '#475569',
                            fontStyle: 'italic',
                            lineHeight: 1.6,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            mb: 1.5,
                          }}
                        >
                          "{rev.article_abstract}"
                        </Typography>
                      )}

                      {/* Keywords */}
                      {rev.article_keywords && (
                        <Stack direction="row" spacing={0.8} flexWrap="wrap">
                          {rev.article_keywords.split(',').map((kw, i) => kw.trim() && (
                            <Chip
                              key={i}
                              label={`#${kw.trim()}`}
                              size="small"
                              sx={{ bgcolor: '#F8FAFC', color: '#64748B', fontSize: '0.68rem', height: 22, border: '1px solid #E2E8F0', borderRadius: 1.5 }}
                            />
                          ))}
                        </Stack>
                      )}
                    </Box>

                    {/* Action CTA Buttons */}
                    <Stack direction={{ xs: 'column', md: 'column' }} spacing={1.2} useFlexGap sx={{ flexShrink: 0, width: { xs: '100%', md: 230 } }}>
                      {rev.status === 'assigned' ? (
                        <>
                          <Button
                            variant="contained"
                            size="medium"
                            fullWidth
                            startIcon={<CheckCircleIcon />}
                            onClick={() => handleAcceptInvitation(rev)}
                            sx={{
                              bgcolor: '#059669',
                              '&:hover': { bgcolor: '#047857' },
                              borderRadius: 2.5,
                              fontWeight: 800,
                              textTransform: 'none',
                              fontSize: '0.82rem',
                              py: 1,
                            }}
                          >
                            Accept Review
                          </Button>
                          <Button
                            variant="outlined"
                            size="medium"
                            fullWidth
                            startIcon={<CloseIcon />}
                            onClick={() => handleDeclineInvitation(rev)}
                            sx={{
                              borderColor: '#FCA5A5',
                              color: '#DC2626',
                              borderRadius: 2.5,
                              fontWeight: 700,
                              textTransform: 'none',
                              fontSize: '0.82rem',
                              py: 0.8,
                              '&:hover': { bgcolor: '#FEF2F2', borderColor: '#EF4444' },
                            }}
                          >
                            Decline Review
                          </Button>
                        </>
                      ) : rev.status === 'declined' ? (
                        <Chip
                          label="Declined by You"
                          color="error"
                          variant="outlined"
                          sx={{ fontWeight: 800, fontSize: '0.75rem', py: 2 }}
                        />
                      ) : (
                        <>
                          <Button
                            variant="contained"
                            size="medium"
                            fullWidth
                            startIcon={<ArticleIcon />}
                            onClick={() => setActiveDocxReview(rev)}
                            sx={{
                              bgcolor: '#0F172A',
                              '&:hover': { bgcolor: '#1E293B' },
                              borderRadius: 2.5,
                              fontWeight: 800,
                              textTransform: 'none',
                              fontSize: '0.82rem',
                              py: 1,
                            }}
                          >
                            Evaluate Manuscript
                          </Button>

                          <Button
                            variant="outlined"
                            size="medium"
                            fullWidth
                            startIcon={<RateReviewIcon sx={{ color: '#185ABD' }} />}
                            onClick={() => handleOpenReviewModal(rev)}
                            sx={{
                              borderColor: '#BFDBFE',
                              color: '#1E40AF',
                              bgcolor: '#EFF6FF',
                              borderRadius: 2.5,
                              fontWeight: 800,
                              textTransform: 'none',
                              fontSize: '0.82rem',
                              py: 0.9,
                              '&:hover': { bgcolor: '#DBEAFE', borderColor: '#93C5FD' },
                            }}
                          >
                            {isCompleted ? 'View / Edit Review' : 'Reviewers Comments'}
                          </Button>
                        </>
                      )}

                      <Button
                        variant="outlined"
                        size="medium"
                        fullWidth
                        startIcon={<PdfIcon sx={{ color: '#DC2626' }} />}
                        onClick={() => setViewingDoc({
                          url: resolveFileUrl(rev.anonymous_pdf_url || `/api/docs/stream?article_id=${rev.article_id}`),
                          streamUrl: resolveFileUrl(`/api/docs/stream?article_id=${rev.article_id}`),
                          title: rev.article_title,
                          id: rev.article_id,
                          latex: rev.latex_source || '',
                          review: rev,
                        })}
                        sx={{
                          borderColor: '#CBD5E1',
                          color: '#1E293B',
                          bgcolor: '#F8FAFC',
                          borderRadius: 2.5,
                          fontWeight: 700,
                          textTransform: 'none',
                          fontSize: '0.82rem',
                          py: 0.9,
                          '&:hover': { bgcolor: '#F1F5F9', borderColor: '#94A3B8' },
                        }}
                      >
                        Read PDF
                      </Button>
                    </Stack>
                  </Stack>

                  {/* Submitted Feedback Summary */}
                  {rev.review_comments && (
                    <Box sx={{ mt: 2.5, p: 2, bgcolor: '#F8FAFC', borderRadius: 2.5, border: '1px solid #E2E8F0' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.8 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#059669', display: 'flex', alignItems: 'center', gap: 0.6, textTransform: 'uppercase', fontSize: '0.68rem' }}>
                          <CheckCircleIcon sx={{ fontSize: 15 }} /> Your Submitted Evaluation Feedback
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 600 }}>
                          {rev.completed_at ? `Evaluated ${new Date(rev.completed_at).toLocaleDateString()}` : 'Draft Saved'}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ color: '#334155', fontStyle: 'italic', fontSize: '0.82rem', lineHeight: 1.55 }}>
                        "{htmlToPlainText(rev.review_comments)}"
                      </Typography>
                      {rev.confidential_comments && (
                        <Box sx={{ mt: 1.2, pt: 1.2, borderTop: '1px dashed #E2E8F0' }}>
                          <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                            <strong>Confidential Note to Editor:</strong> {rev.confidential_comments}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </Paper>
              );
            })}
          </Stack>
        )}
      </Paper>

      {/* 6. Document Viewer & Word Editor Modal Suite */}
      <Dialog
        open={!!viewingDoc}
        onClose={() => setViewingDoc(null)}
        maxWidth={false}
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: 3.5,
              width: '96vw',
              maxWidth: '96vw',
              height: '95vh',
              maxHeight: '95vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              bgcolor: '#F8FAFC',
            },
          },
        }}
      >
        {viewingDoc && (
          <>
            {/* Top Bar - Header with Word / PDF Mode Switcher */}
            <Box
              sx={{
                p: { xs: 1, sm: 2 },
                bgcolor: docViewerMode === 'word' ? '#185ABD' : '#0F172A',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: { sm: 'space-between' },
                alignItems: { sm: 'center' },
                gap: 1,
                transition: 'background-color 0.25s ease',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, minWidth: 0, width: '100%' }}>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    bgcolor: '#FFFFFF',
                    borderRadius: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    color: docViewerMode === 'word' ? '#185ABD' : '#DC2626',
                    fontSize: 16,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  }}
                >
                  {docViewerMode === 'word' ? 'W' : <PdfIcon sx={{ fontSize: 20 }} />}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap" sx={{ mb: 0.3 }}>
                    <Chip
                      icon={<ShieldIcon sx={{ fontSize: '13px !important', color: '#FBBF24 !important' }} />}
                      label="Double-Blind Mask Active"
                      size="small"
                      sx={{ bgcolor: 'rgba(251, 191, 36, 0.15)', color: '#FBBF24', fontWeight: 800, fontSize: '0.68rem', height: 20 }}
                    />
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace' }}>
                      Manuscript #{viewingDoc.id}
                    </Typography>
                  </Stack>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 800,
                      color: '#FFFFFF',
                      maxWidth: 550,
                      width: '100%',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontSize: '0.95rem',
                    }}
                  >
                    {viewingDoc.title}
                  </Typography>
                </Box>
              </Box>

              {/* Center / Mode Switcher Buttons */}
              <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap" sx={{ justifyContent: { xs: 'flex-start', sm: 'center' }, width: '100%' }}>
                <Box sx={{ bgcolor: 'rgba(0,0,0,0.25)', p: 0.5, borderRadius: 2.5, display: 'flex', gap: 0.5 }}>
                  <Button
                    size="small"
                    onClick={() => setDocViewerMode('pdf')}
                    startIcon={<PdfIcon sx={{ fontSize: 16 }} />}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      borderRadius: 2,
                      px: 1.6,
                      py: 0.5,
                      bgcolor: docViewerMode === 'pdf' ? '#FFFFFF' : 'transparent',
                      color: docViewerMode === 'pdf' ? '#0F172A' : '#94A3B8',
                      '&:hover': { bgcolor: docViewerMode === 'pdf' ? '#FFFFFF' : 'rgba(255,255,255,0.1)' },
                    }}
                  >
                    PDF View
                  </Button>
                  <Button
                    size="small"
                    onClick={() => setDocViewerMode('word')}
                    startIcon={<ArticleIcon sx={{ fontSize: 16 }} />}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      borderRadius: 2,
                      px: 1.6,
                      py: 0.5,
                    bgcolor: docViewerMode === 'word' ? '#FFFFFF' : 'transparent',
                    color: docViewerMode === 'word' ? '#185ABD' : '#94A3B8',
                    '&:hover': { bgcolor: docViewerMode === 'word' ? '#FFFFFF' : 'rgba(255,255,255,0.1)' },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Word Document Editor </Box>.docx
                </Button>
                </Box>

                <IconButton onClick={() => setViewingDoc(null)} sx={{ color: '#94A3B8', '&:hover': { color: '#FFFFFF' } }}>
                  <CloseIcon />
                </IconButton>
              </Stack>
            </Box>

            {/* Word Editor Ribbon Toolbar (Visible in Word Mode) */}
            {docViewerMode === 'word' && (
              <Box
                onMouseDown={() => saveEditorSelection(docxEditorRef.current, docSelectionRangeRef)}
                sx={{
                  bgcolor: '#F8FAFC',
                  borderBottom: '1px solid #CBD5E1',
                  px: 2,
                  py: 0.8,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                {/* Highlighter & Comment Tool (Read-Only Manuscript) */}
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ bgcolor: '#fff', p: '4px 10px', borderRadius: 1.5, border: '1px solid #CBD5E1' }}>
                  <HighlightIcon sx={{ fontSize: 16, color: '#475569' }} />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mr: 0.5, fontSize: '0.75rem' }}>
                    Select text &amp; Highlight to Comment:
                  </Typography>
                  {[
                    { color: '#FEF08A', label: 'Yellow' },
                    { color: '#BBF7D0', label: 'Green' },
                    { color: '#BAE6FD', label: 'Cyan' },
                    { color: '#FBCFE8', label: 'Pink' },
                  ].map((h) => (
                    <Tooltip key={h.color} title={`Highlight (${h.label}) & Add Comment`}>
                      <Box
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleDocHighlight(h.color)}
                        sx={{
                          width: 18,
                          height: 18,
                          bgcolor: h.color,
                          borderRadius: '50%',
                          cursor: 'pointer',
                          border: docHighlightColor === h.color ? '2px solid #0F172A' : '1px solid #CBD5E1',
                          '&:hover': { transform: 'scale(1.2)' },
                        }}
                      />
                    </Tooltip>
                  ))}
                </Stack>

                <Chip
                  label={`${docComments.length} Comment${docComments.length === 1 ? '' : 's'}`}
                  size="small"
                  sx={{ bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 700, fontSize: '0.72rem' }}
                />

                <Box sx={{ ml: 'auto', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
                    onClick={handleExportDocxFromViewer}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      borderColor: '#CBD5E1',
                      color: '#1E40AF',
                      borderRadius: 1.5,
                    }}
                  >
                    Export Word
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<SaveIcon sx={{ fontSize: 16 }} />}
                    onClick={handleSaveDocxCommentsFromViewer}
                    disabled={isSavingDocComments}
                    sx={{
                      bgcolor: '#185ABD',
                      '&:hover': { bgcolor: '#114694' },
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      borderRadius: 1.5,
                      px: 2,
                    }}
                  >
                    {isSavingDocComments ? 'Saving...' : 'Save Annotations'}
                  </Button>
                </Box>
              </Box>
            )}

            {/* Main Content Area: PDF Viewer AND Word Document Paper Canvas.
                Both stay mounted so switching views never discards annotations. */}
            <Box sx={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <Box
                sx={{
                  flex: 1,
                  height: '100%',
                  minHeight: 0,
                  bgcolor: '#0F172A',
                  position: 'relative',
                  display: docViewerMode === 'pdf' ? 'block' : 'none',
                }}
              >
                <iframe
                  src={pdfFrameSrc || viewingDoc.streamUrl || viewingDoc.url}
                  title="Double-Blind Manuscript Viewer"
                  style={{ width: '100%', height: '100%', border: 0, backgroundColor: '#FFFFFF' }}
                />
                {/* Floating Action Hint / Switcher to Word Editor */}
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 18,
                    right: 24,
                    zIndex: 10,
                    display: 'flex',
                    gap: 1.5,
                  }}
                >
                  <Button
                    variant="contained"
                    startIcon={<ArticleIcon />}
                    onClick={() => setDocViewerMode('word')}
                    sx={{
                      bgcolor: '#185ABD',
                      '&:hover': { bgcolor: '#114694' },
                      color: '#FFFFFF',
                      fontWeight: 800,
                      textTransform: 'none',
                      borderRadius: 3,
                      boxShadow: '0 8px 20px rgba(24, 90, 189, 0.4)',
                      px: 2.5,
                      py: 0.8,
                      fontSize: '0.82rem',
                    }}
                  >
                    Annotate in Editor
                  </Button>
                </Box>
              </Box>

              {/* Word Document Paper View */}
              <Box
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  p: { xs: 2, sm: 4 },
                  display: docViewerMode === 'word' ? 'flex' : 'none',
                  justifyContent: 'center',
                  bgcolor: '#E2E8F0',
                }}
              >
                <Paper
                  elevation={4}
                  sx={{
                    width: '100%',
                    maxWidth: 820,
                    minHeight: '950px',
                    bgcolor: '#FFFFFF',
                    p: { xs: 4, sm: 6 },
                    borderRadius: 1,
                    border: '1px solid #CBD5E1',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
                    cursor: 'text',
                  }}
                  onClick={() => {
                    if (docxEditorRef.current) docxEditorRef.current.focus();
                  }}
                >
                  <div
                    ref={docxEditorRef}
                    contentEditable={false}
                    onClick={(e) => {
                      const markEl = e.target.closest('mark[data-comment-id]');
                      if (markEl) {
                        const cid = markEl.getAttribute('data-comment-id');
                        setActiveCommentId(cid);
                        const existing = docComments.find((c) => c.id === cid);
                        setCommentDraft(existing ? existing.comment : '');
                      }
                    }}
                    style={{
                      outline: 'none',
                      minHeight: '850px',
                      fontFamily: 'Calibri, Arial, sans-serif',
                      fontSize: '11pt',
                      lineHeight: 1.6,
                      color: '#1E293B',
                      userSelect: 'text',
                    }}
                  />
                  {isLoadingDocContent && (
                    <Typography variant="caption" sx={{ display: 'block', mt: 2, color: '#64748B' }}>
                      Loading manuscript content…
                    </Typography>
                  )}
                </Paper>

                {/* Word-style Comments Sidebar */}
                <Paper
                  elevation={0}
                  sx={{
                    width: { xs: '100%', md: 320 },
                    flexShrink: 0,
                    bgcolor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: 2,
                    p: 2,
                    alignSelf: 'flex-start',
                    position: { md: 'sticky' },
                    top: 16,
                    maxHeight: '75vh',
                    overflowY: 'auto',
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0F172A', mb: 1.5 }}>
                    Review Comments ({docComments.length})
                  </Typography>
                  {docComments.length === 0 ? (
                    <Typography variant="caption" sx={{ color: '#64748B', display: 'block', lineHeight: 1.5 }}>
                      Select any text in the manuscript and click a Highlight color above to attach a comment at that exact position.
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {docComments.map((c) => {
                        const isActive = activeCommentId === c.id;
                        return (
                          <Box
                            key={c.id}
                            onClick={() => {
                              setActiveCommentId(c.id);
                              setCommentDraft(c.comment);
                              const el = docxEditorRef.current?.querySelector(`mark[data-comment-id="${c.id}"]`);
                              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            sx={{
                              p: 1.5,
                              borderRadius: 2,
                              border: isActive ? '2px solid #2563EB' : '1px solid #E2E8F0',
                              bgcolor: isActive ? '#EFF6FF' : '#F8FAFC',
                              cursor: 'pointer',
                            }}
                          >
                            <Typography
                              variant="caption"
                              sx={{
                                display: 'block',
                                fontStyle: 'italic',
                                color: '#334155',
                                bgcolor: c.color,
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                                mb: 1,
                                borderLeft: '3px solid #D97706',
                              }}
                            >
                              "{c.quote.length > 90 ? `${c.quote.slice(0, 90)}…` : c.quote}"
                            </Typography>
                            {isActive ? (
                              <Stack spacing={1}>
                                <TextField
                                  size="small"
                                  multiline
                                  minRows={2}
                                  fullWidth
                                  placeholder="Write your comment for this highlight..."
                                  value={commentDraft}
                                  onChange={(e) => setCommentDraft(e.target.value)}
                                  onClick={(e) => e.stopPropagation()}
                                  sx={{ bgcolor: '#FFFFFF' }}
                                />
                                <Stack direction="row" spacing={1} justifyContent="flex-end">
                                  <Button
                                    size="small"
                                    color="error"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const el = docxEditorRef.current?.querySelector(`mark[data-comment-id="${c.id}"]`);
                                      if (el) {
                                        const parent = el.parentNode;
                                        while (el.firstChild) parent.insertBefore(el.firstChild, el);
                                        parent.removeChild(el);
                                      }
                                      setDocComments((prev) => prev.filter((item) => item.id !== c.id));
                                      setActiveCommentId(null);
                                    }}
                                  >
                                    Delete
                                  </Button>
                                  <Button
                                    size="small"
                                    variant="contained"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const markEl = docxEditorRef.current?.querySelector(`mark[data-comment-id="${c.id}"]`);
                                      if (markEl) {
                                        markEl.setAttribute('data-comment', commentDraft);
                                        markEl.setAttribute('title', commentDraft);
                                      }
                                      setDocComments((prev) =>
                                        prev.map((item) => (item.id === c.id ? { ...item, comment: commentDraft } : item))
                                      );
                                      setActiveCommentId(null);
                                      toast.success('Comment attached! Click "Save Annotations" to store in DB.');
                                    }}
                                  >
                                    Save
                                  </Button>
                                </Stack>
                              </Stack>
                            ) : (
                              <Typography variant="body2" sx={{ fontSize: '0.8rem', color: c.comment ? '#0F172A' : '#94A3B8' }}>
                                {c.comment || 'Click to add comment...'}
                              </Typography>
                            )}
                          </Box>
                        );
                      })}
                    </Stack>
                  )}
                </Paper>
              </Box>
            </Box>

            {/* Footer Bar */}
            <Box
              sx={{
                bgcolor: '#FFFFFF',
                borderTop: '1px solid #E2E8F0',
                px: { xs: 1.5, sm: 3 },
                py: 1.2,
                display: 'flex',
                flexWrap: 'wrap',
                rowGap: 1,
                justifyContent: { xs: 'center', sm: 'space-between' },
                alignItems: 'center',
              }}
            >
              <Stack direction="row" spacing={0.5} alignItems="center" useFlexGap flexWrap="wrap" sx={{ justifyContent: 'center' }}>
                <Chip
                  label={docViewerMode === 'word' ? 'Word (.docx) Formatting Active' : 'Double-Blind PDF Mask'}
                  size="small"
                  sx={{
                    bgcolor: docViewerMode === 'word' ? '#EFF6FF' : '#FEF2F2',
                    color: docViewerMode === 'word' ? '#1D4ED8' : '#DC2626',
                    fontWeight: 700,
                    fontSize: '0.72rem',
                  }}
                />
                <Typography variant="caption" sx={{ color: '#64748B' }}>
                  {docViewerMode === 'word'
                    ? 'Notes, formatting, and highlights synchronize with your review form.'
                    : 'Viewing anonymous author manuscript. Switch to Word Document Editor to annotate.'}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap" sx={{ justifyContent: 'center' }}>
                <Button onClick={() => setViewingDoc(null)} sx={{ color: '#64748B', fontWeight: 700, textTransform: 'none', fontSize: '0.82rem' }}>
                  Close
                </Button>
                {docViewerMode === 'pdf' ? (
                  <Button
                    variant="contained"
                    startIcon={<ArticleIcon />}
                    onClick={() => setDocViewerMode('word')}
                    sx={{
                      bgcolor: '#185ABD',
                      '&:hover': { bgcolor: '#114694' },
                      fontWeight: 800,
                      textTransform: 'none',
                      borderRadius: 2,
                      px: 2.5,
                      fontSize: '0.82rem',
                    }}
                  >
                    Switch to Editor
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={handleSaveDocxCommentsFromViewer}
                    disabled={isSavingDocComments}
                    sx={{
                      bgcolor: '#185ABD',
                      '&:hover': { bgcolor: '#114694' },
                      fontWeight: 800,
                      textTransform: 'none',
                      borderRadius: 2,
                      px: 2.5,
                      fontSize: '0.82rem',
                    }}
                  >
                    Save & Finish
                  </Button>
                )}
              </Stack>
            </Box>
          </>
        )}
      </Dialog>

      {/* 7. Review Evaluation Modal Form */}
      <Dialog
        open={!!activeReviewModal}
        onClose={() => setActiveReviewModal(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4.5,
            p: { xs: 1, sm: 2 },
          },
        }}
      >
        {activeReviewModal && (
          <form onSubmit={(e) => { e.preventDefault(); handleSubmitReview(false); }}>
            <DialogTitle sx={{ pb: 1 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.8 }}>
                    <Chip
                      icon={<LockIcon sx={{ fontSize: '12px !important', color: '#F59E0B !important' }} />}
                      label="Blind Manuscript Review"
                      size="small"
                      sx={{ bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 800, fontSize: '0.7rem', height: 22 }}
                    />
                    <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
                      ID #{activeReviewModal.article_id || activeReviewModal.review_id}
                    </Typography>
                  </Stack>
                  <Typography variant="h5" sx={{ fontWeight: 900, color: '#0F172A' }}>
                    Peer Review Evaluation Form
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mt: 0.4 }}>
                    {activeReviewModal.article_title}
                  </Typography>
                </Box>
                <IconButton onClick={() => setActiveReviewModal(null)}>
                  <CloseIcon />
                </IconButton>
              </Stack>
            </DialogTitle>

            <DialogContent dividers sx={{ py: 3 }}>
              <Stack spacing={3}>
                
                {/* Shield notice */}
                <Alert
                  severity="info"
                  icon={<ShieldIcon fontSize="inherit" />}
                  sx={{ borderRadius: 3, fontWeight: 600, fontSize: '0.82rem' }}
                >
                  Author identity is shielded under Double-Blind Peer Review Protocol. Base your recommendation exclusively on intellectual rigor, originality, and clarity.
                </Alert>

                {/* Recommendation */}
                <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#F8FAFC', borderRadius: 3, border: '1px solid #E2E8F0' }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: 0.8, display: 'block', mb: 1 }}>
                    Final Editorial Recommendation *
                  </Typography>
                  <FormControl fullWidth size="small">
                    <Select
                      value={formData.recommendation}
                      onChange={(e) => setFormData({ ...formData, recommendation: e.target.value })}
                      sx={{ bgcolor: '#FFFFFF', borderRadius: 2.5, fontWeight: 700 }}
                    >
                      <MenuItem value="accept">Accept Without Revisions (Meets all scholarly standards)</MenuItem>
                      <MenuItem value="revisions_required">Minor Revisions Required (Conceptual / Citation refinements)</MenuItem>
                      <MenuItem value="resubmit_for_review">Major Revisions Required (Resubmit for re-evaluation)</MenuItem>
                      <MenuItem value="decline">Decline / Reject Manuscript</MenuItem>
                    </Select>
                  </FormControl>
                </Paper>

                {/* Score Matrix */}
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: 0.8, display: 'block', mb: 1.5 }}>
                    Evaluation Criteria Scores (1 to 5)
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Paper elevation={0} sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2.5, border: '1px solid #E2E8F0', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: { sm: 'space-between' }, alignItems: { sm: 'center' }, gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1E293B' }}>Originality & Novelty:</Typography>
                        <Select
                          size="small"
                          value={formData.score_originality}
                          onChange={(e) => setFormData({ ...formData, score_originality: parseInt(e.target.value) })}
                          sx={{ bgcolor: '#FFFFFF', borderRadius: 2, height: 32, fontSize: '0.8rem', fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
                        >
                          <MenuItem value={5}>5 - Outstanding</MenuItem>
                          <MenuItem value={4}>4 - Good</MenuItem>
                          <MenuItem value={3}>3 - Average</MenuItem>
                          <MenuItem value={2}>2 - Weak</MenuItem>
                          <MenuItem value={1}>1 - Poor</MenuItem>
                        </Select>
                      </Paper>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Paper elevation={0} sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2.5, border: '1px solid #E2E8F0', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: { sm: 'space-between' }, alignItems: { sm: 'center' }, gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1E293B' }}>Theoretical Rigor:</Typography>
                        <Select
                          size="small"
                          value={formData.score_methodology}
                          onChange={(e) => setFormData({ ...formData, score_methodology: parseInt(e.target.value) })}
                          sx={{ bgcolor: '#FFFFFF', borderRadius: 2, height: 32, fontSize: '0.8rem', fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
                        >
                          <MenuItem value={5}>5 - Rigorous</MenuItem>
                          <MenuItem value={4}>4 - Competent</MenuItem>
                          <MenuItem value={3}>3 - Acceptable</MenuItem>
                          <MenuItem value={2}>2 - Needs Work</MenuItem>
                          <MenuItem value={1}>1 - Deficient</MenuItem>
                        </Select>
                      </Paper>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Paper elevation={0} sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2.5, border: '1px solid #E2E8F0', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: { sm: 'space-between' }, alignItems: { sm: 'center' }, gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1E293B' }}>Literature & Citations:</Typography>
                        <Select
                          size="small"
                          value={formData.score_literature}
                          onChange={(e) => setFormData({ ...formData, score_literature: parseInt(e.target.value) })}
                          sx={{ bgcolor: '#FFFFFF', borderRadius: 2, height: 32, fontSize: '0.8rem', fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
                        >
                          <MenuItem value={5}>5 - Comprehensive</MenuItem>
                          <MenuItem value={4}>4 - Adequate</MenuItem>
                          <MenuItem value={3}>3 - Moderate</MenuItem>
                          <MenuItem value={2}>2 - Missing Key Works</MenuItem>
                          <MenuItem value={1}>1 - Inadequate</MenuItem>
                        </Select>
                      </Paper>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Paper elevation={0} sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: 2.5, border: '1px solid #E2E8F0', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: { sm: 'space-between' }, alignItems: { sm: 'center' }, gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#1E293B' }}>Argument Clarity:</Typography>
                        <Select
                          size="small"
                          value={formData.score_clarity}
                          onChange={(e) => setFormData({ ...formData, score_clarity: parseInt(e.target.value) })}
                          sx={{ bgcolor: '#FFFFFF', borderRadius: 2, height: 32, fontSize: '0.8rem', fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
                        >
                          <MenuItem value={5}>5 - Lucid & Clear</MenuItem>
                          <MenuItem value={4}>4 - Well Written</MenuItem>
                          <MenuItem value={3}>3 - Readable</MenuItem>
                          <MenuItem value={2}>2 - Unclear</MenuItem>
                          <MenuItem value={1}>1 - Incoherent</MenuItem>
                        </Select>
                      </Paper>
                    </Grid>
                  </Grid>
                </Box>

                {/* Review Comments */}
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: 0.8, display: 'block', mb: 1 }}>
                    Detailed Review Feedback (Shared with Author & Editor) *
                  </Typography>
                  <TextField
                    multiline
                    rows={5}
                    fullWidth
                    required
                    value={formData.review_comments}
                    onChange={(e) => setFormData({ ...formData, review_comments: e.target.value })}
                    placeholder="Provide structured feedback covering scholarly contributions, theoretical strengths, and areas for revision..."
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 3,
                        bgcolor: '#F8FAFC',
                        fontSize: '0.88rem',
                      },
                    }}
                  />
                </Box>

                {/* Confidential Remarks */}
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#334155', textTransform: 'uppercase', letterSpacing: 0.8, display: 'block', mb: 1 }}>
                    Confidential Remarks (For Journal Editors Only)
                  </Typography>
                  <TextField
                    multiline
                    rows={3}
                    fullWidth
                    value={formData.confidential_comments}
                    onChange={(e) => setFormData({ ...formData, confidential_comments: e.target.value })}
                    placeholder="Private remarks to the editor regarding suitability for special issues or confidential reservations..."
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 3,
                        bgcolor: '#F8FAFC',
                        fontSize: '0.88rem',
                      },
                    }}
                  />
                </Box>

              </Stack>
            </DialogContent>

            <DialogActions sx={{ px: { xs: 1.5, sm: 3 }, py: 2, flexDirection: { xs: 'column-reverse', sm: 'row' }, gap: { xs: 1.5, sm: 0 }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}>
              <Button
                onClick={() => setActiveReviewModal(null)}
                sx={{ color: '#64748B', fontWeight: 700, textTransform: 'none' }}
              >
                Cancel
              </Button>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                <Button
                  variant="outlined"
                  startIcon={<SaveIcon />}
                  disabled={submitting}
                  onClick={() => handleSubmitReview(true)}
                  sx={{ borderRadius: 2.5, fontWeight: 700, textTransform: 'none', borderColor: '#CBD5E1', color: '#334155' }}
                >
                  Save Draft Notes
                </Button>

                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<CheckCircleIcon />}
                  disabled={submitting}
                  sx={{
                    bgcolor: '#0F172A',
                    '&:hover': { bgcolor: '#1E293B' },
                    borderRadius: 2.5,
                    fontWeight: 800,
                    textTransform: 'none',
                    px: 3,
                  }}
                >
                  {submitting ? 'Submitting...' : 'Submit Final Evaluation'}
                </Button>
              </Stack>
            </DialogActions>
          </form>
        )}
      </Dialog>

      {/* 8. LaTeX Editor Modal */}
      <LatexEditorModal
        isOpen={!!activeLatexArticle}
        onClose={() => setActiveLatexArticle(null)}
        articleId={activeLatexArticle?.id}
        articleTitle={activeLatexArticle?.title}
        initialLatex={activeLatexArticle?.latex}
        readOnly={false}
        onSaved={() => {
          fetchReviews();
        }}
      />

      {/* 9. MS Word (.docx) Editor Modal */}
      <DocxEditorModal
        isOpen={!!activeDocxReview}
        onClose={() => setActiveDocxReview(null)}
        review={activeDocxReview}
        onSaved={async (updatedHtml) => {
          if (!activeDocxReview) return;
          try {
            await apiFetch(`/reviews?id=${activeDocxReview.review_id}`, {
              method: 'PUT',
              body: {
                review_comments: updatedHtml,
              },
            });
            await fetchReviews();
          } catch (err) {
            console.error('Failed to sync Word comments:', err);
            throw err;
          }
        }}
      />

    </Box>
  );
};

export default ReviewerDashboard;
