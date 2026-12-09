import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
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

  const firstEl = pageElements[0];
  const isLandscape = firstEl.offsetWidth > firstEl.offsetHeight;
  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let i = 0; i < pageElements.length; i++) {
    const pageEl = pageElements[i];
    const pageLandscape = pageEl.offsetWidth > pageEl.offsetHeight;
    const imgData = await toJpeg(pageEl, {
      quality: 0.95,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    });
    if (i > 0) pdf.addPage('a4', pageLandscape ? 'landscape' : 'portrait');
    pdf.addImage(imgData, 'JPEG', 0, 0, pageLandscape ? 297 : 210, pageLandscape ? 210 : 297);
  }

  return pdf.output('blob');
}

export async function generateImageBlob(pagesContainer) {
  const pageEl = pagesContainer.querySelector('.a4-page');
  if (!pageEl) throw new Error('No document page found to export');

  const dataUrl = await toJpeg(pageEl, { quality: 0.95, pixelRatio: 2, backgroundColor: '#ffffff' });
  const res = await fetch(dataUrl);
  return res.blob();
}

export function downloadBlob(blob, filename) {
  saveAs(blob, filename);
}

