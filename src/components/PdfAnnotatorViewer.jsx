import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Highlight as HighlightIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';
const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';

const HIGHLIGHT_COLORS = [
  { color: 'rgba(254, 240, 138, 0.55)', solid: '#FEF08A', label: 'Yellow' },
  { color: 'rgba(187, 247, 208, 0.55)', solid: '#BBF7D0', label: 'Green' },
  { color: 'rgba(186, 230, 253, 0.55)', solid: '#BAE6FD', label: 'Cyan' },
  { color: 'rgba(251, 207, 232, 0.55)', solid: '#FBCFE8', label: 'Pink' },
];

export default function PdfAnnotatorViewer({ pdfUrl, initialComments = [], onCommentsChange }) {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [numPages, setNumPages] = useState(0);
  const [highlightColor, setHighlightColor] = useState(HIGHLIGHT_COLORS[0]);
  const [comments, setComments] = useState(initialComments);
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');

  useEffect(() => {
    setComments(initialComments);
  }, [initialComments]);

  useEffect(() => {
    if (!pdfUrl) return undefined;
    let cancelled = false;

    const renderPdf = async () => {
      setLoading(true);
      setError('');
      try {
        const pdfjsLib = await import(/* @vite-ignore */ PDFJS_CDN);
        pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;

        const res = await fetch(pdfUrl);
        if (!res.ok) throw new Error(`Failed to load PDF (${res.status})`);
        const arrayBuffer = await res.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        if (cancelled) return;

        setNumPages(pdf.numPages);
        const container = containerRef.current;
        if (!container) return;
        container.innerHTML = '';

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const scale = 1.35;
          const viewport = page.getViewport({ scale });

          const pageWrapper = document.createElement('div');
          pageWrapper.style.position = 'relative';
          pageWrapper.style.width = `${viewport.width}px`;
          pageWrapper.style.height = `${viewport.height}px`;
          pageWrapper.style.margin = '0 auto 24px auto';
          pageWrapper.style.backgroundColor = '#FFFFFF';
          pageWrapper.style.boxShadow = '0 4px 20px rgba(0,0,0,0.25)';

          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.display = 'block';
          pageWrapper.appendChild(canvas);

          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;

          // Selectable text layer on top of canvas
          const textLayerDiv = document.createElement('div');
          textLayerDiv.style.position = 'absolute';
          textLayerDiv.style.inset = '0';
          textLayerDiv.style.overflow = 'hidden';
          textLayerDiv.style.lineHeight = '1';
          textLayerDiv.style.userSelect = 'text';
          pageWrapper.appendChild(textLayerDiv);

          const textContent = await page.getTextContent();
          if (pdfjsLib.TextLayer) {
            const textLayer = new pdfjsLib.TextLayer({
              textContentSource: textContent,
              container: textLayerDiv,
              viewport,
            });
            await textLayer.render();
          } else {
            // Fallback: position spans manually
            textContent.items.forEach((item) => {
              if (!item.str) return;
              const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
              const span = document.createElement('span');
              span.textContent = item.str;
              span.style.position = 'absolute';
              span.style.left = `${tx[4]}px`;
              span.style.top = `${tx[5] - Math.hypot(tx[2], tx[3])}px`;
              span.style.fontSize = `${Math.hypot(tx[2], tx[3])}px`;
              span.style.fontFamily = 'sans-serif';
              span.style.color = 'transparent';
              span.style.whiteSpace = 'pre';
              textLayerDiv.appendChild(span);
            });
          }

          container.appendChild(pageWrapper);
        }
      } catch (err) {
        console.error('PDF render error:', err);
        if (!cancelled) setError(err?.message || 'Could not render PDF.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  const handleHighlightSelection = (colorObj) => {
    setHighlightColor(colorObj);
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      toast.info('Please select text directly on the PDF first.');
      return;
    }
    const range = sel.getRangeAt(0);
    if (!containerRef.current || !containerRef.current.contains(range.commonAncestorContainer)) {
      toast.info('Please select text inside the PDF.');
      return;
    }
    const quote = sel.toString().trim();
    if (!quote) return;

    const commentId = `pdf_c_${Date.now()}`;
    const mark = document.createElement('mark');
    mark.setAttribute('data-comment-id', commentId);
    mark.style.backgroundColor = colorObj.color;
    mark.style.borderBottom = '2px solid #D97706';
    mark.style.cursor = 'pointer';

    try {
      const fragment = range.extractContents();
      mark.appendChild(fragment);
      range.insertNode(mark);
      sel.removeAllRanges();
    } catch {
      toast.error('Could not highlight across this selection. Try selecting within a line.');
      return;
    }

    const next = [...comments, { id: commentId, quote, comment: '', color: colorObj.solid }];
    setComments(next);
    if (onCommentsChange) onCommentsChange(next);
    setActiveCommentId(commentId);
    setCommentDraft('');
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#1E293B' }}>
      {/* Toolbar */}
      <Box
        sx={{
          bgcolor: '#F8FAFC',
          borderBottom: '1px solid #CBD5E1',
          px: 2,
          py: 0.8,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexWrap: 'wrap',
        }}
      >
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ bgcolor: '#fff', p: '4px 10px', borderRadius: 1.5, border: '1px solid #CBD5E1' }}>
          <HighlightIcon sx={{ fontSize: 16, color: '#475569' }} />
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', mr: 0.5, fontSize: '0.75rem' }}>
            Select PDF text &amp; Highlight:
          </Typography>
          {HIGHLIGHT_COLORS.map((h) => (
            <Tooltip key={h.label} title={`Highlight (${h.label}) & Add Comment`}>
              <Box
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleHighlightSelection(h)}
                sx={{
                  width: 18,
                  height: 18,
                  bgcolor: h.solid,
                  borderRadius: '50%',
                  cursor: 'pointer',
                  border: highlightColor.solid === h.solid ? '2px solid #0F172A' : '1px solid #CBD5E1',
                  '&:hover': { transform: 'scale(1.2)' },
                }}
              />
            </Tooltip>
          ))}
        </Stack>
        <Chip
          label={`${numPages || '…'} Pages • ${comments.length} Comment${comments.length === 1 ? '' : 's'}`}
          size="small"
          sx={{ bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 700, fontSize: '0.72rem' }}
        />
      </Box>

      {/* Main area: PDF pages + Comments sidebar */}
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        <Box
          sx={{ flex: 1, overflowY: 'auto', p: 3 }}
          onClick={(e) => {
            const markEl = e.target.closest('mark[data-comment-id]');
            if (markEl) {
              const cid = markEl.getAttribute('data-comment-id');
              setActiveCommentId(cid);
              const existing = comments.find((c) => c.id === cid);
              setCommentDraft(existing ? existing.comment : '');
            }
          }}
        >
          {loading && (
            <Typography sx={{ color: '#CBD5E1', textAlign: 'center', mt: 4 }}>
              Rendering PDF pages…
            </Typography>
          )}
          {error && (
            <Typography sx={{ color: '#FCA5A5', textAlign: 'center', mt: 4 }}>
              {error}
            </Typography>
          )}
          <div ref={containerRef} />
        </Box>

        {/* Comments Sidebar */}
        <Paper
          elevation={0}
          sx={{
            width: { xs: 260, md: 320 },
            flexShrink: 0,
            bgcolor: '#FFFFFF',
            borderLeft: '1px solid #CBD5E1',
            borderRadius: 0,
            p: 2,
            overflowY: 'auto',
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0F172A', mb: 1.5 }}>
            PDF Comments ({comments.length})
          </Typography>
          {comments.length === 0 ? (
            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', lineHeight: 1.5 }}>
              Select any text on the PDF pages and click a Highlight color above to attach a comment.
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              {comments.map((c) => {
                const isActive = activeCommentId === c.id;
                return (
                  <Box
                    key={c.id}
                    onClick={() => {
                      setActiveCommentId(c.id);
                      setCommentDraft(c.comment);
                      const el = containerRef.current?.querySelector(`mark[data-comment-id="${c.id}"]`);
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
                          placeholder="Write your comment..."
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
                              const el = containerRef.current?.querySelector(`mark[data-comment-id="${c.id}"]`);
                              if (el) {
                                const parent = el.parentNode;
                                while (el.firstChild) parent.insertBefore(el.firstChild, el);
                                parent.removeChild(el);
                              }
                              const next = comments.filter((item) => item.id !== c.id);
                              setComments(next);
                              if (onCommentsChange) onCommentsChange(next);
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
                              const next = comments.map((item) =>
                                item.id === c.id ? { ...item, comment: commentDraft } : item
                              );
                              setComments(next);
                              if (onCommentsChange) onCommentsChange(next);
                              setActiveCommentId(null);
                              toast.success('Comment saved!');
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
  );
}

