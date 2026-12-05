import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Button,
  IconButton,
  Typography,
  Stack,
  Divider,
  Tooltip,
  Select,
  MenuItem,
  Chip,
  Paper
} from '@mui/material';
import {
  Close as CloseIcon,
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
  Save as SaveIcon,
  Download as DownloadIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  Title as TitleIcon,
  FormatQuote as QuoteIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { apiFetch } from '../utils/api';
import { extractPdfPagesHtml } from '../utils/pdfTextExtractor';
import {
  FONT_SIZE_COMMAND_VALUES,
  downloadWordDocument,
  runEditorCommand,
  saveEditorSelection,
  toEditorHtml,
} from '../utils/richTextEditor';

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const DocxEditorModal = ({ isOpen, onClose, review, onSaved }) => {
  const editorRef = useRef(null);
  const selectionRangeRef = useRef(null);
  const loadedReviewRef = useRef(null);
  const [highlightColor, setHighlightColor] = useState('#FEF08A'); // Default yellow
  const [fontFamily, setFontFamily] = useState('Calibri');
  const [fontSize, setFontSize] = useState('11pt');
  const [activeTab, setActiveTab] = useState('Home');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingContent, setIsLoadingContent] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      loadedReviewRef.current = null;
      return undefined;
    }

    // Load the document only when the modal opens (or a different review is
    // opened) so React re-renders cannot wipe what the reviewer is typing.
    const reviewKey = `${review?.review_id ?? ''}:${review?.article_id ?? ''}`;
    if (loadedReviewRef.current === reviewKey) return undefined;
    loadedReviewRef.current = reviewKey;

    let cancelled = false;
    const applyHtml = (html) => {
      if (!cancelled && editorRef.current) {
        editorRef.current.innerHTML = html;
        selectionRangeRef.current = null;
      }
    };

    // Fetch real manuscript file content from backend
    const loadRealManuscript = async () => {
      setIsLoadingContent(true);
      try {
        const articleId = review?.article_id;
        if (!articleId) throw new Error('Missing article id');
        const res = await apiFetch(`/docs/content?article_id=${articleId}`);
        if (res?.data?.html) {
          const isFallbackAbstract = res.data.html.includes('Abstract & Core Thesis');
          const fileUrl = res.data.file_url;
          if (isFallbackAbstract && fileUrl && /\.pdf(\?|$)/i.test(fileUrl)) {
            try {
              const fullPdfHtml = await extractPdfPagesHtml(fileUrl, res.data.title || review?.article_title, articleId);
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
        console.error('Failed to load real manuscript content:', err);
        applyHtml(`
            <h2 style="font-family: 'Calibri', sans-serif; color: #1E293B; margin-bottom: 8px;">
              ${escapeHtml(review?.article_title || 'Manuscript Document')}
            </h2>
            <p style="color: #64748B; font-size: 10pt; margin-bottom: 24px; border-bottom: 1px solid #E2E8F0; padding-bottom: 8px;">
              Double-Blind Review Copy | Manuscript ID: #${escapeHtml(review?.article_id || 'N/A')}
            </p>
            <div style="background-color: #F8FAFC; border-left: 4px solid #185ABD; padding: 16px; margin-bottom: 24px;">
              <h3 style="font-size: 12pt; color: #185ABD; margin-top: 0;">Abstract</h3>
              <p style="line-height: 1.6; color: #334155;">${escapeHtml(review?.article_abstract || 'No abstract text available.')}</p>
            </div>
            <p><mark style="background-color: #FEF08A;">[Click here to begin typing direct reviewer notes and annotations...]</mark></p>
          `);
      } finally {
        if (!cancelled) setIsLoadingContent(false);
      }
    };

    loadRealManuscript();

    return () => {
      cancelled = true;
    };
  }, [isOpen, review?.review_id, review?.article_id]);

  const executeCmd = (command, value = null) => {
    runEditorCommand(editorRef.current, selectionRangeRef, command, value);
  };

  const handleApplyHighlight = (color) => {
    setHighlightColor(color);
    executeCmd('hiliteColor', color);
  };

  const handleFontChange = (e) => {
    const font = e.target.value;
    setFontFamily(font);
    executeCmd('fontName', font);
  };

  const handleFontSizeChange = (e) => {
    const size = e.target.value;
    setFontSize(size);
    executeCmd('fontSize', FONT_SIZE_COMMAND_VALUES[size] || '3');
  };

  const handleExportDocx = () => {
    if (!editorRef.current) {
      toast.info('There is no document content to export yet.');
      return;
    }
    const content = editorRef.current.innerHTML;
    downloadWordDocument(content, `Peer_Review_${review?.article_id || 'Manuscript'}.doc`);
    toast.success('Downloaded the annotated Word document successfully!');
  };

  const handleSave = async () => {
    if (!editorRef.current || isSaving) return;
    const updatedHtml = editorRef.current.innerHTML;
    setIsSaving(true);
    try {
      if (onSaved) {
        await onSaved(updatedHtml);
      }
      toast.success('Document changes saved to review feedback!');
      onClose();
    } catch (err) {
      console.error('Failed to save Word document changes:', err);
      toast.error(err?.message || 'Failed to save the document changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          height: '92vh',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#F1F5F9',
          overflow: 'hidden'
        }
      }}
    >
      {/* 1. Word Header Bar */}
      <Box sx={{ bgcolor: '#185ABD', color: '#fff', px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ width: 28, height: 28, bgcolor: '#fff', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#185ABD', fontSize: 16 }}>
            W
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, lineHeight: 1.1, color: '#fff' }}>
              {review?.article_title ? `${review.article_title.substring(0, 50)}...` : 'Review Document'} - Word
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem' }}>
              Manuscript Editor & Annotation Suite (.docx)
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            size="small"
            variant="contained"
            startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
            onClick={handleExportDocx}
            sx={{ bgcolor: '#2B579A', '&:hover': { bgcolor: '#1B3F73' }, textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', px: 1.5 }}
          >
            Export Word
          </Button>
          <IconButton size="small" onClick={onClose} sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      {/* 2. Ribbon Tabs */}
      <Box sx={{ bgcolor: '#FFFFFF', borderBottom: '1px solid #E2E8F0', px: 2, pt: 0.5, display: 'flex', gap: 1 }}>
        {['Home', 'Review', 'View'].map((tab) => (
          <Button
            key={tab}
            size="small"
            onClick={() => setActiveTab(tab)}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.8rem',
              color: activeTab === tab ? '#185ABD' : '#64748B',
              borderBottom: activeTab === tab ? '2.5px solid #185ABD' : '2.5px solid transparent',
              borderRadius: 0,
              pb: 0.8,
              minWidth: 64,
            }}
          >
            {tab}
          </Button>
        ))}
      </Box>

      {/* 3. Ribbon Action Toolbar (Read-Only: Highlight & Comment Only) */}
      <Box
        sx={{ bgcolor: '#F8FAFC', borderBottom: '1px solid #CBD5E1', px: 2, py: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mr: 0.5 }}>
          Select text to highlight:
        </Typography>

        {/* Highlighter Tool */}
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ bgcolor: '#fff', p: '2px 6px', borderRadius: 1, border: '1px solid #E2E8F0' }}>
          <HighlightIcon sx={{ fontSize: 18, color: '#475569' }} />
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mr: 0.5 }}>Highlight:</Typography>
          {[
            { color: '#FEF08A', label: 'Yellow' },
            { color: '#BBF7D0', label: 'Green' },
            { color: '#BAE6FD', label: 'Cyan' },
            { color: '#FBCFE8', label: 'Pink' },
          ].map((h) => (
            <Tooltip key={h.color} title={h.label}>
              <Box
                onClick={() => handleApplyHighlight(h.color)}
                sx={{
                  width: 18,
                  height: 18,
                  bgcolor: h.color,
                  borderRadius: '50%',
                  cursor: 'pointer',
                  border: highlightColor === h.color ? '2px solid #0F172A' : '1px solid #CBD5E1',
                  '&:hover': { transform: 'scale(1.15)' }
                }}
              />
            </Tooltip>
          ))}
        </Stack>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* Paragraph & Alignment */}
        <Tooltip title="Align Left">
          <IconButton size="small" onClick={() => executeCmd('justifyLeft')}>
            <AlignLeftIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Align Center">
          <IconButton size="small" onClick={() => executeCmd('justifyCenter')}>
            <AlignCenterIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Align Right">
          <IconButton size="small" onClick={() => executeCmd('justifyRight')}>
            <AlignRightIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Justify">
          <IconButton size="small" onClick={() => executeCmd('justifyFull')}>
            <AlignJustifyIcon fontSize="small" />
          </IconButton>
        </Tooltip>

        <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

        {/* Lists */}
        <Tooltip title="Bulleted List">
          <IconButton size="small" onClick={() => executeCmd('insertUnorderedList')}>
            <BulletListIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Numbered List">
          <IconButton size="small" onClick={() => executeCmd('insertOrderedList')}>
            <NumberedListIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* 4. Canvas Page (Word Document Paper View) */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          p: { xs: 2, sm: 4 },
          display: 'flex',
          justifyContent: 'center',
          bgcolor: '#E2E8F0',
        }}
      >
        <Paper
          elevation={4}
          sx={{
            width: '100%',
            maxWidth: 820,
            minHeight: '1000px',
            bgcolor: '#FFFFFF',
            p: { xs: 4, sm: 6 },
            borderRadius: 1,
            border: '1px solid #CBD5E1',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
            cursor: 'text',
          }}
          onClick={() => {
            if (editorRef.current) editorRef.current.focus();
          }}
        >
          <div
            ref={editorRef}
            contentEditable={false}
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
        </Paper>
      </Box>

      {/* 5. Footer Actions */}
      <Box sx={{ bgcolor: '#FFFFFF', borderTop: '1px solid #E2E8F0', px: 3, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Chip label="Word (.docx) Formatting Active" size="small" sx={{ bgcolor: '#EFF6FF', color: '#1D4ED8', fontWeight: 700, fontSize: '0.72rem' }} />
          <Typography variant="caption" sx={{ color: '#64748B' }}>
            Edits synchronize directly with your peer review comments.
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1.5}>
          <Button onClick={onClose} sx={{ color: '#64748B', fontWeight: 700, textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={isSaving || isLoadingContent}
            sx={{
              bgcolor: '#185ABD',
              '&:hover': { bgcolor: '#114694' },
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: 2,
              px: 3,
            }}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default DocxEditorModal;
