import { toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  BorderStyle,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';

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

export async function generatePDFBlob(pagesContainer) {
  const pageElements = pagesContainer.querySelectorAll('.a4-page');
  if (!pageElements.length) throw new Error('No document pages found to export');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let i = 0; i < pageElements.length; i++) {
    const pageEl = pageElements[i];
    const imgData = await toJpeg(pageEl, {
      quality: 0.95,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    });
    if (i > 0) pdf.addPage();
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  }

  return pdf.output('blob');
}

export async function generateImageBlob(pagesContainer, format = 'png') {
  const pageEl = pagesContainer.querySelector('.a4-page');
  if (!pageEl) throw new Error('No document page found to export');

  const dataUrl =
    format === 'jpg' || format === 'jpeg'
      ? await toJpeg(pageEl, { quality: 0.95, pixelRatio: 2, backgroundColor: '#ffffff' })
      : await toPng(pageEl, { pixelRatio: 2, backgroundColor: '#ffffff' });

  const res = await fetch(dataUrl);
  return res.blob();
}

function interpolateForDocx(text, fields = {}) {
  if (!text) return '';
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = fields[key];
    if (val === undefined || val === null || val === '') return `[${key}]`;
    if (key.toLowerCase().includes('date') && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
      }
    }
    return String(val);
  });
}

export async function generateDOCXBlob(docState) {
  const { templateId, fields, blocks, signatureName, signatureTitle, signatureImage } = docState;
  const children = [];

  // Load FIST-O logo for header
  let logoBuffer = null;
  try {
    const res = await fetch('/fisto-logo.png');
    if (res.ok) logoBuffer = await res.arrayBuffer();
  } catch {
    // ignore if logo fetch fails
  }

  const noBorders = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  };

  const dateKey = fields?.documentDate ? 'documentDate' : fields?.issueDate ? 'issueDate' : 'offerDate';
  const dateText = fields?.[dateKey] ? interpolateForDocx(`{{${dateKey}}}`, fields) : '';

  // Header Table: REF + Date on Left, FIST-O Logo on Right
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: noBorders,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 60, type: WidthType.PERCENTAGE },
              borders: noBorders,
              children: [
                ...(fields?.referenceNumber
                  ? [
                      new Paragraph({
                        children: [new TextRun({ text: `REF: ${fields.referenceNumber}`, bold: true, size: 26 })],
                        spacing: { after: 60 },
                      }),
                    ]
                  : []),
                ...(dateText
                  ? [
                      new Paragraph({
                        children: [new TextRun({ text: dateText, size: 22 })],
                        spacing: { after: 120 },
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 40, type: WidthType.PERCENTAGE },
              borders: noBorders,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: logoBuffer
                    ? [
                        new ImageRun({
                          data: logoBuffer,
                          transformation: { width: 115, height: 48 },
                        }),
                      ]
                    : [new TextRun({ text: 'FIST-O TECH PVT LTD', bold: true, size: 24 })],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({ text: '', spacing: { after: 180 } })
  );

  // Document blocks (exact live content with generous spacing)
  for (const block of blocks || []) {
    if (block.type === 'page-break') {
      children.push(new Paragraph({ pageBreakBefore: true, text: '' }));
      continue;
    }
    const resolvedText = interpolateForDocx(block.text, fields);
    if (block.type === 'heading') {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: resolvedText, bold: true, underline: {}, size: 28 })],
          alignment: AlignmentType.CENTER,
          spacing: { before: 220, after: 220 },
        })
      );
    } else if (block.type === 'bullet') {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: resolvedText, size: 24 })],
          bullet: { level: 0 },
          spacing: { after: 120, line: 340 },
        })
      );
    } else {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: resolvedText, size: 24 })],
          spacing: { after: 220, line: 360 },
        })
      );
    }
  }

  if (templateId === 'experience-letter') {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: 'Thank you', bold: true, size: 30 })],
        alignment: AlignmentType.CENTER,
        spacing: { before: 340, after: 240 },
      })
    );
  }

  // Digital Signature Image (if uploaded or drawn)
  if (signatureImage && signatureImage.startsWith('data:image')) {
    try {
      const sigRes = await fetch(signatureImage);
      const sigBuf = await sigRes.arrayBuffer();
      children.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [
            new ImageRun({
              data: sigBuf,
              transformation: { width: 110, height: 42 },
            }),
          ],
          spacing: { before: 160, after: 40 },
        })
      );
    } catch {
      // ignore
    }
  }

  // Right-aligned Signatory
  if (signatureName) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: signatureName, bold: true, size: 22 })],
        alignment: AlignmentType.RIGHT,
        spacing: { before: signatureImage ? 40 : 280, after: 40 },
      })
    );
  }
  if (signatureTitle) {
    for (const line of signatureTitle.split('\n')) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: line, size: 20 })],
          alignment: AlignmentType.RIGHT,
          spacing: { after: 40 },
        })
      );
    }
  }

  // Company Footer
  children.push(
    new Paragraph({
      children: [new TextRun({ text: 'FISTO TECH PRIVATE LIMITED', bold: true, size: 22 })],
      spacing: { before: 360, after: 40 },
      border: { top: { color: 'A3C614', space: 6, style: BorderStyle.SINGLE, size: 18 } },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: '11/12, Sundaram Brothers Layout, Ramanathapuram, Coimbatore, Tamil Nadu - 641045',
          size: 18,
        }),
      ],
      spacing: { after: 40 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'P : +91 99944 25147,+91 7530025147   E : info@fist-o.com   W : www.fist-o.com',
          size: 18,
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export function downloadBlob(blob, filename) {
  saveAs(blob, filename);
}

