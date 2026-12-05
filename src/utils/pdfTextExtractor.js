const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';
const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Extracts text from all pages of a PDF URL using PDF.js and returns formatted HTML.
 */
export async function extractPdfPagesHtml(pdfUrl, title = 'Manuscript', articleId = '') {
  const pdfjsLib = await import(/* @vite-ignore */ PDFJS_CDN);
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;

  const response = await fetch(pdfUrl);
  if (!response.ok) throw new Error(`Failed to fetch PDF: ${response.status}`);
  const arrayBuffer = await response.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageSections = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Group items by approximate Y coordinate into lines
    const linesMap = new Map();
    for (const item of textContent.items) {
      const text = item.str;
      if (!text || !text.trim()) continue;
      const y = Math.round(item.transform[5] / 4) * 4;
      if (!linesMap.has(y)) linesMap.set(y, []);
      linesMap.get(y).push(text);
    }

    const sortedYs = Array.from(linesMap.keys()).sort((a, b) => b - a);
    const lines = sortedYs.map((y) => linesMap.get(y).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean);

    if (lines.length > 0) {
      const paragraphsHtml = lines
        .map((line) => `<p style="margin-bottom: 10px; font-size: 11pt; line-height: 1.6; color: #1E293B;">${escapeHtml(line)}</p>`)
        .join('\n');

      pageSections.push(`
        <div style="margin-bottom: 28px; padding-bottom: 16px; border-bottom: 1px dashed #CBD5E1;">
          <div style="font-size: 8.5pt; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px;">
            Page ${pageNum} of ${pdf.numPages}
          </div>
          ${paragraphsHtml}
        </div>
      `);
    }
  }

  if (pageSections.length === 0) return null;

  return `
    <div style="font-family: 'Calibri', sans-serif; color: #1E293B;">
      <div style="border-bottom: 2px solid #E2E8F0; padding-bottom: 14px; margin-bottom: 22px;">
        <span style="display: inline-block; background-color: #FEF3C7; color: #92400E; font-size: 8.5pt; font-weight: bold; padding: 3px 10px; border-radius: 4px; margin-bottom: 10px; font-family: monospace;">
          DOUBLE-BLIND PEER REVIEW COPY (AUTHOR DETAILS REMOVED)
        </span>
        <h1 style="font-size: 16pt; color: #0F172A; font-weight: bold; line-height: 1.3; margin: 0 0 8px 0;">
          ${escapeHtml(title)}
        </h1>
        <p style="color: #64748B; font-size: 9.5pt; margin: 0;">
          Manuscript ID: #${escapeHtml(articleId || 'N/A')} | Total Pages: ${pdf.numPages}
        </p>
      </div>
      ${pageSections.join('\n')}
    </div>
  `;
}

