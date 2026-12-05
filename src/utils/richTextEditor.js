/**
 * Shared helpers for the reviewer "Word file" rich-text editors.
 *
 * The editors are plain contentEditable surfaces driven by document.execCommand.
 * Two things commonly break in that setup:
 *
 *  1. Clicking a toolbar button moves focus out of the editable area, so the
 *     current selection (and therefore the formatting command) is lost.
 *  2. Saved review comments may be plain text rather than HTML, in which case
 *     newlines collapse when injected into the editor.
 *
 * These helpers keep the selection alive and normalise saved content.
 */

/** True when a string already contains HTML markup. */
export const looksLikeHtml = (value = '') => /<\/?[a-z][\s\S]*>/i.test(value);

/** Escapes text that is about to be injected into editor HTML. */
export const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Normalises stored review content into safe HTML for the editor surface.
 * Plain text is converted to paragraphs so line breaks are preserved.
 */
export const toEditorHtml = (value = '') => {
  const raw = typeof value === 'string' ? value : '';
  if (!raw.trim()) return '';
  if (looksLikeHtml(raw)) return raw;

  return raw
    .split(/\r?\n/)
    .map((line) =>
      line.trim()
        ? `<p style="margin: 0 0 12px 0;">${escapeHtml(line)}</p>`
        : '<p style="margin: 0 0 12px 0;"><br></p>',
    )
    .join('');
};

/**
 * Converts stored editor HTML into plain text for the normal review form,
 * which is a simple textarea and must not display raw markup.
 */
export const htmlToPlainText = (value = '') => {
  const raw = typeof value === 'string' ? value : '';
  if (!raw.trim() || !looksLikeHtml(raw)) return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, 'text/html');
    doc.querySelectorAll('p, div, br, li, h1, h2, h3, h4, h5, h6, tr').forEach((el) => {
      el.appendChild(doc.createTextNode('\n'));
    });
    return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim();
  } catch {
    return raw.replace(/<[^>]*>/g, ' ').replace(/\s{2,}/g, ' ').trim();
  }
};

/**
 * Remembers the current selection inside the editor so it can be restored
 * after a toolbar control steals focus. Returns the cloned range or null.
 */
export const saveEditorSelection = (editorEl, rangeRef) => {
  if (!editorEl || !rangeRef) return null;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!editorEl.contains(range.commonAncestorContainer)) return null;
  rangeRef.current = range.cloneRange();
  return rangeRef.current;
};

/** Restores a previously saved selection and focuses the editor. */
export const restoreEditorSelection = (editorEl, rangeRef) => {
  if (!editorEl) return false;
  const saved = rangeRef?.current;

  if (saved && editorEl.contains(saved.commonAncestorContainer)) {
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(saved);
    }
    editorEl.focus({ preventScroll: true });
    return true;
  }

  // No usable saved range: at least return focus so typing works.
  editorEl.focus({ preventScroll: true });
  return false;
};

/**
 * Runs a rich-text command against the editor, restoring focus/selection first.
 */
export const runEditorCommand = (editorEl, rangeRef, command, value = null) => {
  if (!editorEl) return;
  restoreEditorSelection(editorEl, rangeRef);
  try {
    // Prefer CSS based output (background-color, font-size, ...) over the
    // legacy <font> tag HTML so exported Word files keep their styling.
    document.execCommand('styleWithCSS', false, true);
    const applied = document.execCommand(command, false, value);
    // Firefox ignores hiliteColor; backColor is its equivalent.
    if (!applied && command === 'hiliteColor') {
      document.execCommand('backColor', false, value);
    }
  } finally {
    saveEditorSelection(editorEl, rangeRef);
  }
};

/** Maps the font-size choices in the ribbon to execCommand's 1-7 scale. */
export const FONT_SIZE_COMMAND_VALUES = {
  '10pt': '2',
  '11pt': '3',
  '14pt': '4',
  '18pt': '5',
};

/**
 * Downloads editor HTML as a Word-compatible file. Word opens the resulting
 * .doc (HTML based) document natively and keeps the inline formatting.
 */
export const downloadWordDocument = (html, fileName) => {
  const header =
    "<html xmlns:o='urn:schemas-microsoft-com:office:office' " +
    "xmlns:w='urn:schemas-microsoft-com:office:word' " +
    "xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'>" +
    '<title>Peer Review Document</title><style>' +
    'body { font-family: Calibri, sans-serif; line-height: 1.6; padding: 40px; }' +
    'h1, h2, h3 { color: #0F172A; } mark { background-color: #FEF08A; }' +
    '</style></head><body>';
  const footer = '</body></html>';
  const blob = new Blob([header + (html || '') + footer], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || 'Peer_Review_Manuscript.doc';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
