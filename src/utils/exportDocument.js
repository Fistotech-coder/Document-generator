import { toJpeg } from 'html-to-image';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import inter400Url from '../assets/fonts/Inter-Regular.ttf?url';
import inter500Url from '../assets/fonts/Inter-Medium.ttf?url';
import inter600Url from '../assets/fonts/Inter-SemiBold.ttf?url';
import inter700Url from '../assets/fonts/Inter-Bold.ttf?url';

const TEMPLATE_NAMES = {
  'internship-offer': 'Internship_Offer_Letter',
  'internship-certificate': 'Internship_Certificate',
  'on-role-offer': 'On_Role_Offer_Letter',
  'relieving-letter': 'Relieving_Letter',
  'experience-letter': 'Experience_Letter',
  payslip: 'Payslip',
  'appraisal-letter': 'Appraisal_Letter',
};

export function generateProfessionalFilename(templateId, fields = {}, ext = 'pdf') {
  const typeLabel = TEMPLATE_NAMES[templateId] || 'HR_Document';
  const rawName = fields.employeeName || fields.candidateName || fields.internName || 'Employee';
  const safeName = rawName.trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const dateStr = (fields.documentDate || fields.issueDate || fields.offerDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  return `FISTO_${typeLabel}_${safeName}_${dateStr}.${ext}`;
}

function parseCssColor(colorStr) {
  if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') return null;
  const m = colorStr.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!m) return null;
  const a = m[4] !== undefined ? parseFloat(m[4]) : 1;
  if (a === 0) return null;
  return {
    color: rgb(Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255),
    opacity: a,
  };
}

async function embedImageFromUrl(pdfDoc, url) {
  const res = await fetch(url);
  const bytes = await res.arrayBuffer();
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('jpeg') || contentType.includes('jpg') || /\.jpe?g(\?|$)/i.test(url)) {
    return pdfDoc.embedJpg(bytes);
  }
  return pdfDoc.embedPng(bytes);
}

export async function generatePDFBlob(pagesContainer) {
  const pageElements = pagesContainer.querySelectorAll('.a4-page');
  if (!pageElements.length) throw new Error('No document pages found to export');

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const prevZoom = pagesContainer.style.zoom;
  pagesContainer.style.zoom = '1';

  try {
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    const [f400, f500, f600, f700] = await Promise.all([
      fetch(inter400Url).then((r) => r.arrayBuffer()),
      fetch(inter500Url).then((r) => r.arrayBuffer()),
      fetch(inter600Url).then((r) => r.arrayBuffer()),
      fetch(inter700Url).then((r) => r.arrayBuffer()),
    ]);

    const fonts = {
      400: await pdfDoc.embedFont(f400),
      500: await pdfDoc.embedFont(f500),
      600: await pdfDoc.embedFont(f600),
      700: await pdfDoc.embedFont(f700),
    };

    const pickFont = (weightStr) => {
      const w = parseInt(weightStr, 10) || (weightStr === 'bold' ? 700 : 400);
      if (w >= 700) return fonts[700];
      if (w >= 600) return fonts[600];
      if (w >= 500) return fonts[500];
      return fonts[400];
    };

    for (let i = 0; i < pageElements.length; i++) {
      const pageEl = pageElements[i];
      const pageRect = pageEl.getBoundingClientRect();
      const isLandscape = pageRect.width > pageRect.height;

      const pdfWidth = isLandscape ? 841.89 : 595.28;
      const pdfHeight = isLandscape ? 595.28 : 841.89;
      const scaleX = pdfWidth / pageRect.width;
      const scaleY = pdfHeight / pageRect.height;

      const pdfPage = pdfDoc.addPage([pdfWidth, pdfHeight]);

      // 1. Page background color & background image
      pdfPage.drawRectangle({
        x: 0,
        y: 0,
        width: pdfWidth,
        height: pdfHeight,
        color: rgb(1, 1, 1),
      });

      const pageStyle = window.getComputedStyle(pageEl);
      if (pageStyle.backgroundImage && pageStyle.backgroundImage !== 'none') {
        const urlMatch = pageStyle.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
        if (urlMatch && urlMatch[1]) {
          const bgImg = await embedImageFromUrl(pdfDoc, urlMatch[1]);
          pdfPage.drawImage(bgImg, { x: 0, y: 0, width: pdfWidth, height: pdfHeight });
        }
      }

      // 2. Element backgrounds & borders (e.g. lime-green bars, table headers, dividers)
      const allElements = pageEl.querySelectorAll('*');
      for (const el of allElements) {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        const x = (rect.left - pageRect.left) * scaleX;
        const y = pdfHeight - (rect.bottom - pageRect.top) * scaleY;
        const w = rect.width * scaleX;
        const h = rect.height * scaleY;

        const bg = parseCssColor(style.backgroundColor);
        if (bg) {
          pdfPage.drawRectangle({ x, y, width: w, height: h, color: bg.color, opacity: bg.opacity });
        }

        const borderTopW = parseFloat(style.borderTopWidth) || 0;
        if (borderTopW > 0) {
          const bc = parseCssColor(style.borderTopColor);
          if (bc) {
            pdfPage.drawRectangle({
              x,
              y: y + h - borderTopW * scaleY,
              width: w,
              height: borderTopW * scaleY,
              color: bc.color,
              opacity: bc.opacity,
            });
          }
        }
        const borderBottomW = parseFloat(style.borderBottomWidth) || 0;
        if (borderBottomW > 0) {
          const bc = parseCssColor(style.borderBottomColor);
          if (bc) {
            pdfPage.drawRectangle({
              x,
              y,
              width: w,
              height: borderBottomW * scaleY,
              color: bc.color,
              opacity: bc.opacity,
            });
          }
        }
      }

      // 3. Images (logos, signatures)
      const images = pageEl.querySelectorAll('img');
      for (const img of images) {
        const style = window.getComputedStyle(img);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const rect = img.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0 || !img.src) continue;
        try {
          const embeddedImg = await embedImageFromUrl(pdfDoc, img.src);
          pdfPage.drawImage(embeddedImg, {
            x: (rect.left - pageRect.left) * scaleX,
            y: pdfHeight - (rect.bottom - pageRect.top) * scaleY,
            width: rect.width * scaleX,
            height: rect.height * scaleY,
          });
        } catch {
          // Skip unloadable image
        }
      }

      // 4. Vector Text (walk text nodes line-by-line via Range)
      const walker = document.createTreeWalker(pageEl, NodeFilter.SHOW_TEXT, null);
      let node;
      let prevLineY = null;
      let prevEndX = null;
      let prevBrowserEndX = null;
      let prevHadTrailingSpace = false;
      let lastFooterLineY = null;
      let footerLineIdx = -1;

      while ((node = walker.nextNode())) {
        const rawText = node.nodeValue;
        if (!rawText || !rawText.trim()) continue;
        const parent = node.parentElement;
        if (!parent) continue;
        const style = window.getComputedStyle(parent);
        if (style.display === 'none' || style.visibility === 'hidden') continue;

        const fontSizePx = parseFloat(style.fontSize) || 16;
        const fontSizePt = fontSizePx * scaleY + 2;
        const font = pickFont(style.fontWeight);
        const textColor = parseCssColor(style.color)?.color || rgb(0.07, 0.09, 0.15);

        // Split text into visual lines using Range
        const range = document.createRange();
        let lineStart = 0;
        let lastTop = null;
        const lines = [];

        for (let idx = 0; idx < rawText.length; idx++) {
          range.setStart(node, idx);
          range.setEnd(node, idx + 1);
          const rects = range.getClientRects();
          if (!rects.length) continue;
          const r = rects[0];
          if (lastTop !== null && Math.abs(r.top - lastTop) > fontSizePx * 0.4) {
            lines.push({ text: rawText.slice(lineStart, idx), startIdx: lineStart, endIdx: idx });
            lineStart = idx;
          }
          lastTop = r.top;
        }
        lines.push({ text: rawText.slice(lineStart), startIdx: lineStart, endIdx: rawText.length });

        for (const line of lines) {
          let s = line.startIdx;
          let e = line.endIdx;
          while (s < e && /\s/.test(rawText[s])) s++;
          while (e > s && /\s/.test(rawText[e - 1])) e--;
          if (s >= e) continue;

          const hadLeadingSpace = s > line.startIdx;
          const hadTrailingSpace = e < line.endIdx;

          if (style.textAlign === 'justify') {
            prevLineY = null;
            prevEndX = null;
            prevBrowserEndX = null;
            prevHadTrailingSpace = false;

            let pos = s;
            while (pos < e) {
              while (pos < e && /\s/.test(rawText[pos])) pos++;
              if (pos >= e) break;
              let wordEnd = pos;
              while (wordEnd < e && !/\s/.test(rawText[wordEnd])) wordEnd++;

              const word = rawText.slice(pos, wordEnd);
              range.setStart(node, pos);
              range.setEnd(node, wordEnd);
              const wordRects = range.getClientRects();
              if (wordRects.length) {
                const wr = wordRects[0];
                const x = (wr.left - pageRect.left) * scaleX;
                const y = pdfHeight - (wr.bottom - pageRect.top) * scaleY + fontSizePt * 0.18;

                pdfPage.drawText(word, {
                  x,
                  y,
                  size: fontSizePt,
                  font,
                  color: textColor,
                });
              }
              pos = wordEnd;
            }
          } else {
            const cleanLine = rawText.slice(s, e).replace(/\s+/g, ' ');
            range.setStart(node, s);
            range.setEnd(node, e);
            const lineRects = range.getClientRects();
            if (!lineRects.length) continue;
            const lr = lineRects[0];

            const browserX = (lr.left - pageRect.left) * scaleX;
            const browserEndX = (lr.right - pageRect.left) * scaleX;
            let y = pdfHeight - (lr.bottom - pageRect.top) * scaleY + fontSizePt * 0.18;

            const isFooter = Boolean(parent.closest('[data-pdf-footer="true"]'));
            if (isFooter) {
              if (lastFooterLineY === null || Math.abs(y - lastFooterLineY) > fontSizePt * 0.4) {
                footerLineIdx += 1;
                lastFooterLineY = y;
              }
              y += (2 - footerLineIdx) * 3;
            }

            const isSameVisualLine =
              prevLineY !== null &&
              Math.abs(y - prevLineY) <= fontSizePt * 0.4 &&
              prevBrowserEndX !== null &&
              browserX >= prevBrowserEndX - 5 &&
              browserX <= prevBrowserEndX + 20;

            let drawX = browserX;
            if (isSameVisualLine) {
              const spaceW = prevHadTrailingSpace || hadLeadingSpace ? font.widthOfTextAtSize(' ', fontSizePt) : 0;
              drawX = prevEndX + spaceW;
            }

            pdfPage.drawText(cleanLine, {
              x: drawX,
              y,
              size: fontSizePt,
              font,
              color: textColor,
            });

            prevLineY = y;
            prevEndX = drawX + font.widthOfTextAtSize(cleanLine, fontSizePt);
            prevBrowserEndX = browserEndX;
            prevHadTrailingSpace = hadTrailingSpace;
          }
        }
      }
    }

    const pdfBytes = await pdfDoc.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
  } finally {
    pagesContainer.style.zoom = prevZoom;
  }
}

export async function generateImageBlob(pagesContainer, folderName = 'Document_Pages') {
  const pageElements = pagesContainer.querySelectorAll('.a4-page');
  if (!pageElements.length) throw new Error('No document page found to export');

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const prevZoom = pagesContainer.style.zoom;
  pagesContainer.style.zoom = '1';

  try {
    if (pageElements.length === 1) {
      const dataUrl = await toJpeg(pageElements[0], {
        quality: 1.0,
        pixelRatio: 3,
        backgroundColor: '#ffffff',
      });
      const res = await fetch(dataUrl);
      return res.blob();
    }

    const zip = new JSZip();
    const folder = zip.folder(folderName);

    for (let i = 0; i < pageElements.length; i++) {
      const dataUrl = await toJpeg(pageElements[i], {
        quality: 1.0,
        pixelRatio: 3,
        backgroundColor: '#ffffff',
      });
      const base64Data = dataUrl.split(',')[1];
      folder.file(`Page_${i + 1}.jpg`, base64Data, { base64: true });
    }

    return await zip.generateAsync({ type: 'blob' });
  } finally {
    pagesContainer.style.zoom = prevZoom;
  }
}

export function downloadBlob(blob, filename) {
  saveAs(blob, filename);
}
