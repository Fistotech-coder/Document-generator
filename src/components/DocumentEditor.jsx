import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  Save,
  FileDown,
  FileText,
  Image as ImageIcon,
  CloudUpload,
  RotateCcw,
  Plus,
  List,
  Scissors,
  Trash2,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FolderPlus,
  X,
  ArrowLeft,
  Undo2,
  Redo2,
  Upload,
  PenTool,
  Move,
} from 'lucide-react';
import { getTemplateById, DEFAULT_CUSTOMIZATION } from '../data/templates';
import {
  numberToIndianWords,
  calculateExperience,
  calculateIncrement,
  formatDate,
  formatCurrency,
} from '../utils/numberToWords';
import {
  generateProfessionalFilename,
  generatePDFBlob,
  generateImageBlob,
  generateDOCXBlob,
  downloadBlob,
} from '../utils/exportDocument';
import {
  ensureFistoFolderStructure,
  listDriveFolders,
  createDriveFolder,
  uploadFileToDrive,
  TEMPLATE_TO_FOLDER_MAP,
} from '../utils/googleDrive';

function interpolate(text, fields) {
  if (!text) return '';
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = fields[key];
    if (val === undefined || val === null || val === '') return `[${key}]`;
    if (key.toLowerCase().includes('date') && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return formatDate(val);
    }
    return val;
  });
}

export default function DocumentEditor({
  docState,
  setDocState,
  onBack,
  onSaveDraft,
  driveAuth,
  onNavigateDrive,
}) {
  const template = useMemo(() => getTemplateById(docState.templateId), [docState.templateId]);
  const previewRef = useRef(null);

  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  const updateWithHistory = useCallback(
    (updater) => {
      setDocState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next !== prev) {
          setHistory((h) => [...h.slice(-39), prev]);
          setFuture([]);
        }
        return next;
      });
    },
    [setDocState]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [docState, ...f]);
    setDocState(previous);
  }, [history, docState, setDocState]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-39), docState]);
    setDocState(next);
  }, [future, docState, setDocState]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Move to Drive Modal state
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [driveFormat, setDriveFormat] = useState('pdf');
  const [driveFolders, setDriveFolders] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState('');

  // Signature state
  const [sigMode, setSigMode] = useState('upload'); // 'upload' | 'draw'
  const sigCanvasRef = useRef(null);
  const [isDrawingSig, setIsDrawingSig] = useState(false);
  const [draggingSig, setDraggingSig] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const updateField = (key, value) => {
    updateWithHistory((prev) => {
      const nextFields = { ...prev.fields, [key]: value };

      // Auto-calculations
      if (prev.templateId === 'on-role-offer' && key === 'monthlySalary') {
        nextFields.salaryInWords = numberToIndianWords(value);
      }
      if (prev.templateId === 'experience-letter' && (key === 'joiningDate' || key === 'relievingDate')) {
        nextFields.totalExperience = calculateExperience(
          nextFields.joiningDate,
          nextFields.relievingDate
        );
      }
      if (prev.templateId === 'appraisal-letter' && (key === 'currentSalary' || key === 'revisedSalary')) {
        const calc = calculateIncrement(nextFields.currentSalary, nextFields.revisedSalary);
        nextFields.incrementAmount = String(calc.incrementAmount);
        nextFields.incrementPercentage = `${calc.incrementPercentage}%`;
        nextFields.revisedAnnualCTC = String(calc.revisedAnnualCTC);
      }

      return { ...prev, fields: nextFields };
    });
  };

  const updateCustomization = (key, value) => {
    updateWithHistory((prev) => ({
      ...prev,
      customization: { ...prev.customization, [key]: value },
    }));
  };

  const applyInlineOrGlobal = (command, key) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const container = range.commonAncestorContainer;
      const el = container.nodeType === 1 ? container : container.parentElement;
      if (el && el.closest('.a4-page')) {
        document.execCommand(command, false, null);
        return;
      }
    }
    updateCustomization(key, !c[key]);
  };

  const applyTextColor = (color) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const container = range.commonAncestorContainer;
      const el = container.nodeType === 1 ? container : container.parentElement;
      if (el && el.closest('.a4-page')) {
        document.execCommand('foreColor', false, color);
        return;
      }
    }
    updateCustomization('textColor', color);
  };

  const applyFontSize = (sizePt) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const container = range.commonAncestorContainer;
      const el = container.nodeType === 1 ? container : container.parentElement;
      if (el && el.closest('.a4-page')) {
        const span = document.createElement('span');
        span.style.fontSize = `${sizePt}pt`;
        try {
          range.surroundContents(span);
        } catch {
          const frag = range.extractContents();
          span.appendChild(frag);
          range.insertNode(span);
        }
        return;
      }
    }
    updateCustomization('fontSize', sizePt);
  };

  const updateBlockText = (blockId, text) => {
    updateWithHistory((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === blockId ? { ...b, text } : b)),
    }));
  };

  const addBlock = (type) => {
    const newBlock = {
      id: `blk_${Date.now()}`,
      type,
      text:
        type === 'heading'
          ? 'NEW SECTION HEADING'
          : type === 'bullet'
          ? 'New bullet point item'
          : type === 'page-break'
          ? ''
          : 'Click to edit this new paragraph...',
    };
    updateWithHistory((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
  };

  const deleteBlock = (blockId) => {
    updateWithHistory((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== blockId),
    }));
  };

  const handleResetTemplate = () => {
    setDocState((prev) => ({
      ...prev,
      fields: { ...template.defaultFields },
      blocks: template.defaultBlocks.map((b) => ({ ...b })),
      headerText: template.headerText,
      footerText: template.footerText,
      signatureName: template.signatureName,
      signatureTitle: template.signatureTitle,
      signatureImage: null,
      signatureOffset: { x: 0, y: 0 },
      customization: { ...DEFAULT_CUSTOMIZATION },
    }));
    showToast('Template reset to default');
  };

  const handleSigUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateWithHistory((prev) => ({
        ...prev,
        signatureImage: reader.result,
        signatureOffset: prev.signatureOffset || { x: 0, y: 0 },
      }));
    };
    reader.readAsDataURL(file);
  };

  const startDrawSig = (e) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawingSig(true);
  };

  const drawSig = (e) => {
    if (!isDrawingSig) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endDrawSig = () => {
    if (!isDrawingSig) return;
    setIsDrawingSig(false);
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    updateWithHistory((prev) => ({
      ...prev,
      signatureImage: dataUrl,
      signatureOffset: prev.signatureOffset || { x: 0, y: 0 },
    }));
  };

  const clearDrawSig = () => {
    const canvas = sigCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    updateWithHistory((prev) => ({ ...prev, signatureImage: null }));
  };

  const onSigMouseDown = (e) => {
    e.preventDefault();
    const curr = docState.signatureOffset || { x: 0, y: 0 };
    dragStartRef.current = { x: e.clientX, y: e.clientY, origX: curr.x, origY: curr.y };
    setDraggingSig(true);
  };

  useEffect(() => {
    if (!draggingSig) return;
    const onMove = (e) => {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setDocState((prev) => ({
        ...prev,
        signatureOffset: {
          x: dragStartRef.current.origX + dx,
          y: dragStartRef.current.origY + dy,
        },
      }));
    };
    const onUp = () => setDraggingSig(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingSig, setDocState]);

  // Payslip calculations
  const payslipSummary = useMemo(() => {
    if (docState.templateId !== 'payslip') return null;
    const f = docState.fields;
    const n = (k) => Number(f[k]) || 0;
    const grossEarnings =
      n('basic') + n('da') + n('hra') + n('conveyance') + n('medicalAllowance') + n('incentive') + n('otherEarnings');
    const totalDeductions =
      n('leaveDeduction') + n('pf') + n('esi') + n('professionalTax') + n('otherDeductions');
    const netSalary = Math.max(0, grossEarnings - totalDeductions);
    return {
      grossEarnings,
      totalDeductions,
      netSalary,
      salaryInWords: numberToIndianWords(netSalary),
    };
  }, [docState.templateId, docState.fields]);

  // Split blocks into pages by 'page-break'
  const pages = useMemo(() => {
    const result = [[]];
    for (const block of docState.blocks) {
      if (block.type === 'page-break') {
        result.push([]);
      } else {
        result[result.length - 1].push(block);
      }
    }
    return result;
  }, [docState.blocks]);

  // Export handlers
  const handleDownload = async (format) => {
    try {
      setExporting(true);
      const filename = generateProfessionalFilename(docState.templateId, docState.fields, format);
      let blob;
      if (format === 'pdf') {
        blob = await generatePDFBlob(previewRef.current);
      } else if (format === 'png' || format === 'jpg') {
        blob = await generateImageBlob(previewRef.current, format);
      } else if (format === 'docx') {
        blob = await generateDOCXBlob(docState);
      }
      downloadBlob(blob, filename);
      showToast(`Downloaded ${filename}`);
    } catch (err) {
      showToast(err.message || 'Export failed', 'error');
    } finally {
      setExporting(false);
    }
  };

  // Open Move to Drive Modal
  const openDriveModal = async () => {
    setUploadResult(null);
    setUploadError('');
    setUploadProgress(0);
    setDriveModalOpen(true);

    if (driveAuth && driveAuth.accessToken && !driveAuth.expired) {
      try {
        const folders = await listDriveFolders(driveAuth.accessToken, 'root');
        setDriveFolders(folders);
      } catch {
        // ignore
      }
    }
  };

  const handleCreateFistoFolders = async () => {
    if (!driveAuth?.accessToken) return;
    try {
      setUploading(true);
      const { subFolders } = await ensureFistoFolderStructure(driveAuth.accessToken);
      const targetName = TEMPLATE_TO_FOLDER_MAP[docState.templateId];
      if (targetName && subFolders[targetName]) {
        setSelectedFolderId(subFolders[targetName].id);
      }
      const folders = await listDriveFolders(driveAuth.accessToken, 'root');
      setDriveFolders(folders);
      showToast('FIST-O HR Documents folder structure ready!');
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCustomFolder = async () => {
    if (!newFolderName.trim() || !driveAuth?.accessToken) return;
    try {
      const created = await createDriveFolder(driveAuth.accessToken, newFolderName.trim(), 'root');
      setDriveFolders((prev) => [...prev, created]);
      setSelectedFolderId(created.id);
      setNewFolderName('');
    } catch (err) {
      setUploadError(err.message);
    }
  };

  const handleUploadToDrive = async () => {
    if (!driveAuth?.accessToken || driveAuth.expired) {
      setUploadError('Google Drive is not connected. Please connect your account first.');
      return;
    }
    try {
      setUploading(true);
      setUploadError('');
      setUploadProgress(10);

      const fileName = generateProfessionalFilename(docState.templateId, docState.fields, driveFormat);
      let blob;
      let mimeType = 'application/pdf';

      if (driveFormat === 'pdf') {
        blob = await generatePDFBlob(previewRef.current);
        mimeType = 'application/pdf';
      } else if (driveFormat === 'png') {
        blob = await generateImageBlob(previewRef.current, 'png');
        mimeType = 'image/png';
      } else if (driveFormat === 'jpg') {
        blob = await generateImageBlob(previewRef.current, 'jpg');
        mimeType = 'image/jpeg';
      } else if (driveFormat === 'docx') {
        blob = await generateDOCXBlob(docState);
        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      }

      const res = await uploadFileToDrive(driveAuth.accessToken, {
        blob,
        fileName,
        mimeType,
        folderId: selectedFolderId || undefined,
        onProgress: (pct) => setUploadProgress(pct),
      });

      setUploadResult(res);
      showToast(`Uploaded ${res.name} to Google Drive!`);
    } catch (err) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const c = docState.customization;
  const isCertificate = docState.templateId === 'internship-certificate';

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top Action Bar */}
      <div
        style={{ height: '3.2vw', padding: '0 1.2vw', gap: '0.8vw' }}
        className="bg-white border-b border-slate-200 flex items-center justify-between shrink-0"
      >
        <div className="flex items-center" style={{ gap: '0.6vw' }}>
          <button
            onClick={onBack}
            style={{ padding: '0.38vw 0.7vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.76vw' }}
            className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
          >
            <ArrowLeft style={{ width: '0.88vw', height: '0.88vw' }} />
            <span>Back</span>
          </button>
          <input
            type="text"
            value={docState.title}
            onChange={(e) => setDocState((prev) => ({ ...prev, title: e.target.value }))}
            style={{ fontSize: '0.88vw', padding: '0.3vw 0.6vw', borderRadius: '0.35vw', width: '16vw' }}
            className="font-semibold text-slate-900 bg-slate-50 border border-slate-200 focus:border-blue-500 outline-none"
          />
          <div className="flex items-center" style={{ gap: '0.25vw' }}>
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              title="Undo (Ctrl+Z)"
              style={{ padding: '0.35vw 0.5vw', borderRadius: '0.35vw' }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Undo2 style={{ width: '0.88vw', height: '0.88vw' }} />
            </button>
            <button
              onClick={handleRedo}
              disabled={future.length === 0}
              title="Redo (Ctrl+Y)"
              style={{ padding: '0.35vw 0.5vw', borderRadius: '0.35vw' }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Redo2 style={{ width: '0.88vw', height: '0.88vw' }} />
            </button>
            <button
              onClick={handleResetTemplate}
              title="Reset to Default Template"
              style={{ padding: '0.35vw 0.6vw', gap: '0.25vw', borderRadius: '0.35vw', fontSize: '0.72vw' }}
              className="flex items-center bg-rose-50 hover:bg-rose-100 text-rose-600 font-medium cursor-pointer"
            >
              <RotateCcw style={{ width: '0.8vw', height: '0.8vw' }} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="flex items-center" style={{ gap: '0.45vw' }}>
          <button
            onClick={() => {
              onSaveDraft(docState);
              showToast('Draft saved to IndexedDB');
            }}
            style={{ padding: '0.38vw 0.7vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.74vw' }}
            className="flex items-center bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium cursor-pointer"
          >
            <Save style={{ width: '0.85vw', height: '0.85vw' }} />
            <span>Save Draft</span>
          </button>

          <button
            disabled={exporting}
            onClick={() => handleDownload('pdf')}
            style={{ padding: '0.38vw 0.7vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.74vw' }}
            className="flex items-center bg-rose-600 hover:bg-rose-700 text-white font-medium cursor-pointer disabled:opacity-50"
          >
            <FileDown style={{ width: '0.85vw', height: '0.85vw' }} />
            <span>PDF</span>
          </button>

          <button
            disabled={exporting}
            onClick={() => handleDownload('docx')}
            style={{ padding: '0.38vw 0.7vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.74vw' }}
            className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer disabled:opacity-50"
          >
            <FileText style={{ width: '0.85vw', height: '0.85vw' }} />
            <span>Word</span>
          </button>

          <button
            disabled={exporting}
            onClick={() => handleDownload('png')}
            style={{ padding: '0.38vw 0.7vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.74vw' }}
            className="flex items-center bg-slate-700 hover:bg-slate-800 text-white font-medium cursor-pointer disabled:opacity-50"
          >
            <ImageIcon style={{ width: '0.85vw', height: '0.85vw' }} />
            <span>PNG</span>
          </button>

          <button
            disabled={exporting}
            onClick={() => handleDownload('jpg')}
            style={{ padding: '0.38vw 0.7vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.74vw' }}
            className="flex items-center bg-slate-700 hover:bg-slate-800 text-white font-medium cursor-pointer disabled:opacity-50"
          >
            <ImageIcon style={{ width: '0.85vw', height: '0.85vw' }} />
            <span>JPG</span>
          </button>

          <button
            onClick={openDriveModal}
            style={{ padding: '0.38vw 0.85vw', gap: '0.4vw', borderRadius: '0.4vw', fontSize: '0.74vw' }}
            className="flex items-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-sm"
          >
            <CloudUpload style={{ width: '0.9vw', height: '0.9vw' }} />
            <span>Move to Drive</span>
          </button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          style={{ top: '4.2vw', right: '1.5vw', padding: '0.6vw 1vw', borderRadius: '0.5vw', fontSize: '0.78vw' }}
          className={`fixed z-50 shadow-lg font-medium text-white ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Three-Panel Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT PANEL: Employee Details */}
        <div
          style={{ width: '20vw', padding: '1vw', gap: '0.75vw' }}
          className="bg-white border-r border-slate-200 flex flex-col overflow-y-auto shrink-0"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-[0.5vw]">
            <h2 style={{ fontSize: '0.85vw' }} className="font-bold text-slate-900">
              Employee Details
            </h2>
          </div>

          <div style={{ gap: '0.65vw' }} className="flex flex-col">
            {template.fieldDefs.map((field) => (
              <div key={field.key} style={{ gap: '0.25vw' }} className="flex flex-col">
                <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
                  {field.label}
                </label>
                {field.type === 'textarea' ? (
                  <textarea
                    rows={3}
                    value={docState.fields[field.key] || ''}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    style={{ fontSize: '0.76vw', padding: '0.4vw 0.55vw', borderRadius: '0.35vw' }}
                    className="border border-slate-200 focus:border-blue-500 outline-none bg-slate-50 focus:bg-white resize-none"
                  />
                ) : (
                  <input
                    type={field.type}
                    readOnly={field.readonly}
                    value={docState.fields[field.key] || ''}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    style={{ fontSize: '0.76vw', padding: '0.38vw 0.55vw', borderRadius: '0.35vw' }}
                    className={`border border-slate-200 outline-none ${
                      field.readonly
                        ? 'bg-slate-100 text-slate-500 cursor-not-allowed'
                        : 'bg-slate-50 focus:bg-white focus:border-blue-500'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CENTER PANEL: Live A4 Document */}
        <div
          style={{ padding: '1.5vw' }}
          className="flex-1 bg-slate-200/80 overflow-y-auto flex flex-col items-center"
        >
          {/* A4 Pages */}
          <div ref={previewRef} className="a4-pages-container">
            {pages.map((pageBlocks, pageIdx) => (
              <div
                key={pageIdx}
                className="a4-page"
                style={{
                  fontFamily: c.fontFamily,
                  fontSize: `${c.fontSize}pt`,
                  color: c.textColor,
                  lineHeight: c.lineHeight,
                  paddingTop: `${c.marginTop}mm`,
                  paddingBottom: `${c.marginBottom}mm`,
                  paddingLeft: `${c.marginLeft}mm`,
                  paddingRight: `${c.marginRight}mm`,
                  border: isCertificate ? '6px double #b45309' : 'none',
                }}
              >
                {/* Header */}
                <div>
                  {/* Top Lime-Green Bar */}
                  {!isCertificate && (
                    <div
                      style={{
                        height: '12px',
                        backgroundColor: '#a3c614',
                        marginTop: `-${c.marginTop}mm`,
                        marginLeft: `-${c.marginLeft}mm`,
                        marginRight: `-${c.marginRight}mm`,
                        marginBottom: '34px',
                      }}
                    />
                  )}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '18px',
                    }}
                  >
                    {pageIdx === 0 && (docState.fields.referenceNumber || docState.fields.issueDate || docState.fields.offerDate || docState.fields.documentDate) ? (
                      <div style={{ textAlign: 'left', color: '#000000' }}>
                        {docState.fields.referenceNumber && (
                          <div style={{ fontWeight: 700, fontSize: '13pt', lineHeight: 1.3 }}>
                            REF: {docState.fields.referenceNumber}
                          </div>
                        )}
                        <div style={{ fontSize: '10.5pt', color: '#111827', marginTop: '2px' }}>
                          {formatDate(
                            docState.fields.documentDate ||
                              docState.fields.issueDate ||
                              docState.fields.offerDate
                          )}
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}

                    <img
                      src="/fisto-logo.png"
                      alt="FIST-O TECH PVT LTD"
                      style={{ height: `${Math.max(48, c.logoSize)}px`, objectFit: 'contain' }}
                    />
                  </div>

                  {/* Body Blocks */}
                  <div>
                    {pageBlocks.map((block) => (
                      <div
                        key={block.id}
                        className="group relative"
                        style={{ marginBottom: `${c.paragraphSpacing}px` }}
                      >
                        {block.type === 'heading' ? (
                          <h2
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) => updateBlockText(block.id, e.currentTarget.textContent)}
                            style={{
                              fontSize: '14.5pt',
                              fontWeight: 700,
                              textAlign: 'center',
                              color: '#000000',
                              marginTop: '6px',
                              marginBottom: '12px',
                              textDecoration: 'underline',
                              textUnderlineOffset: '4px',
                            }}
                          >
                            {interpolate(block.text, docState.fields)}
                          </h2>
                        ) : block.type === 'bullet' ? (
                          <div style={{ display: 'flex', gap: '8px', paddingLeft: '12px' }}>
                            <span>•</span>
                            <div
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => updateBlockText(block.id, e.currentTarget.textContent)}
                              style={{
                                flex: 1,
                                fontWeight: c.bold ? 700 : 400,
                                fontStyle: c.italic ? 'italic' : 'normal',
                                textDecoration: c.underline ? 'underline' : 'none',
                                textAlign: c.textAlign,
                              }}
                            >
                              {interpolate(block.text, docState.fields)}
                            </div>
                          </div>
                        ) : (
                          <p
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) => updateBlockText(block.id, e.currentTarget.textContent)}
                            style={{
                              fontWeight: c.bold ? 700 : 400,
                              fontStyle: c.italic ? 'italic' : 'normal',
                              textDecoration: c.underline ? 'underline' : 'none',
                              textAlign: isCertificate ? 'center' : c.textAlign,
                            }}
                          >
                            {interpolate(block.text, docState.fields)}
                          </p>
                        )}
                        <button
                          onClick={() => deleteBlock(block.id)}
                          title="Delete block"
                          className="opacity-0 group-hover:opacity-100 absolute -right-5 top-0 text-rose-500 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}

                    {/* Payslip Table (only on Page 1 of Payslip) */}
                    {docState.templateId === 'payslip' && pageIdx === 0 && payslipSummary && (
                      <div style={{ marginTop: '12px', fontSize: '9.5pt' }}>
                        <table
                          style={{
                            width: '100%',
                            borderCollapse: 'collapse',
                            marginBottom: '12px',
                          }}
                        >
                          <tbody>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                                <strong>Employee Name:</strong> {docState.fields.employeeName}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                                <strong>Employee ID:</strong> {docState.fields.employeeId}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                                <strong>Designation:</strong> {docState.fields.designation}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                                <strong>Department:</strong> {docState.fields.department}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                                <strong>Paid Days:</strong> {docState.fields.paidDays}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>
                                <strong>LOP Days:</strong> {docState.fields.lopDays}
                              </td>
                            </tr>
                          </tbody>
                        </table>

                        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }}>
                          <thead>
                            <tr style={{ backgroundColor: '#f1f5f9' }}>
                              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'left' }}>
                                Earnings
                              </th>
                              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>
                                Amount
                              </th>
                              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'left' }}>
                                Deductions
                              </th>
                              <th style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>
                                Amount
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Basic</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.basic)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Leave Deduction</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.leaveDeduction)}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>DA</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.da)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>PF</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.pf)}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>HRA</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.hra)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>ESI</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.esi)}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Conveyance</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.conveyance)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Professional Tax</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.professionalTax)}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Medical Allowance</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.medicalAllowance)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Other Deductions</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.otherDeductions)}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Incentive</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.incentive)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}></td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}></td>
                            </tr>
                            <tr>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}>Other Earnings</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px', textAlign: 'right' }}>
                                {formatCurrency(docState.fields.otherEarnings)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}></td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}></td>
                            </tr>
                            <tr style={{ backgroundColor: '#f8fafc', fontWeight: 700 }}>
                              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>Gross Earnings</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>
                                {formatCurrency(payslipSummary.grossEarnings)}
                              </td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}>Total Deductions</td>
                              <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px', textAlign: 'right' }}>
                                {formatCurrency(payslipSummary.totalDeductions)}
                              </td>
                            </tr>
                          </tbody>
                        </table>

                        <div
                          style={{
                            backgroundColor: '#ecfdf5',
                            border: '1px solid #a7f3d0',
                            padding: '8px 12px',
                            borderRadius: '4px',
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '10.5pt', color: '#065f46' }}>
                            Net Salary: {formatCurrency(payslipSummary.netSalary)}
                          </div>
                          <div style={{ fontSize: '9pt', color: '#047857' }}>
                            In Words: {payslipSummary.salaryInWords}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Signature & Footer */}
                <div>
                  {pageIdx === pages.length - 1 && (
                    <>
                      {docState.templateId === 'experience-letter' && (
                        <div
                          style={{
                            textAlign: 'center',
                            fontWeight: 700,
                            fontSize: '16pt',
                            color: '#111827',
                            marginTop: '18px',
                            marginBottom: '10px',
                          }}
                        >
                          Thank you
                        </div>
                      )}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent:
                            c.signatureAlign === 'left'
                              ? 'flex-start'
                              : c.signatureAlign === 'center'
                              ? 'center'
                              : 'flex-end',
                          marginTop: '10px',
                          marginBottom: '18px',
                        }}
                      >
                        <div style={{ textAlign: 'center', minWidth: '180px' }}>
                          <div
                            onMouseDown={docState.signatureImage ? onSigMouseDown : undefined}
                            title={docState.signatureImage ? 'Drag to move signature' : ''}
                            style={{
                              height: `${c.signatureSize}px`,
                              marginBottom: '4px',
                              display: 'flex',
                              alignItems: 'flex-end',
                              justifyContent: 'center',
                              fontStyle: 'italic',
                              color: '#1e3a8a',
                              fontSize: '10pt',
                              transform: `translate(${docState.signatureOffset?.x || 0}px, ${docState.signatureOffset?.y || 0}px)`,
                              cursor: docState.signatureImage ? 'move' : 'default',
                            }}
                          >
                            {docState.signatureImage ? (
                              <img
                                src={docState.signatureImage}
                                alt="Digital Signature"
                                style={{ maxHeight: `${c.signatureSize + 14}px`, objectFit: 'contain', pointerEvents: 'none' }}
                              />
                            ) : (
                              docState.signatureName
                            )}
                          </div>
                          <div
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) =>
                              setDocState((prev) => ({ ...prev, signatureName: e.currentTarget.textContent }))
                            }
                            style={{ fontWeight: 700, fontSize: '10.5pt', color: '#111827' }}
                          >
                            {docState.signatureName}
                          </div>
                          <div
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) =>
                              setDocState((prev) => ({ ...prev, signatureTitle: e.currentTarget.textContent }))
                            }
                            style={{ fontSize: '9.5pt', color: '#111827', whiteSpace: 'pre-line' }}
                          >
                            {docState.signatureTitle}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  <div
                    style={{
                      paddingTop: '8px',
                      fontSize: '8.5pt',
                      color: '#111827',
                      lineHeight: 1.4,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '11pt', marginBottom: '2px' }}>
                      FISTO TECH PRIVATE LIMITED
                    </div>
                    <div>11/12, Sundaram Brothers Layout, Ramanathapuram, Coimbatore, Tamil Nadu - 641045</div>
                    <div>
                      P : +91 99944 25147,+91 7530025147 &nbsp; E :{' '}
                      <span style={{ textDecoration: 'underline' }}>info@fist-o.com</span> &nbsp;&nbsp; W :{' '}
                      <span style={{ textDecoration: 'underline' }}>www.fist-o.com</span>
                    </div>
                  </div>
                  <div
                    style={{
                      height: '10px',
                      backgroundColor: '#a3c614',
                      marginTop: '10px',
                      marginLeft: `-${c.marginLeft}mm`,
                      marginRight: `-${c.marginRight}mm`,
                      marginBottom: `-${c.marginBottom}mm`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL: Document Customization */}
        <div
          style={{ width: '19vw', padding: '1vw', gap: '0.85vw' }}
          className="bg-white border-l border-slate-200 flex flex-col overflow-y-auto shrink-0"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-[0.5vw]">
            <h2 style={{ fontSize: '0.85vw' }} className="font-bold text-slate-900">
              Customization
            </h2>
          </div>

          {/* Font Family */}
          <div style={{ gap: '0.25vw' }} className="flex flex-col">
            <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
              Font Family
            </label>
            <select
              value={c.fontFamily}
              onChange={(e) => updateCustomization('fontFamily', e.target.value)}
              style={{ fontSize: '0.76vw', padding: '0.38vw 0.5vw', borderRadius: '0.35vw' }}
              className="border border-slate-200 bg-slate-50 outline-none"
            >
              <option value="Inter">Inter (Modern Sans)</option>
              <option value="Roboto">Roboto</option>
              <option value="Merriweather">Merriweather (Serif)</option>
              <option value="Lora">Lora (Editorial)</option>
              <option value="Playfair Display">Playfair Display</option>
            </select>
          </div>

          {/* Font Size & Color */}
          <div style={{ gap: '0.6vw' }} className="grid grid-cols-2">
            <div style={{ gap: '0.25vw' }} className="flex flex-col">
              <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
                Font Size (pt)
              </label>
              <input
                type="number"
                min={8}
                max={24}
                value={c.fontSize}
                onChange={(e) => applyFontSize(Number(e.target.value))}
                style={{ fontSize: '0.76vw', padding: '0.35vw 0.5vw', borderRadius: '0.35vw' }}
                className="border border-slate-200 bg-slate-50 outline-none"
              />
            </div>
            <div style={{ gap: '0.25vw' }} className="flex flex-col">
              <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
                Text Color
              </label>
              <input
                type="color"
                value={c.textColor}
                onChange={(e) => applyTextColor(e.target.value)}
                style={{ height: '1.9vw', borderRadius: '0.35vw' }}
                className="w-full border border-slate-200 cursor-pointer"
              />
            </div>
          </div>

          {/* Bold / Italic / Underline */}
          <div style={{ gap: '0.4vw' }} className="flex items-center">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyInlineOrGlobal('bold', 'bold')}
              style={{ padding: '0.4vw', borderRadius: '0.35vw' }}
              className={`flex-1 flex justify-center border cursor-pointer ${
                c.bold ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <Bold style={{ width: '0.85vw', height: '0.85vw' }} />
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyInlineOrGlobal('italic', 'italic')}
              style={{ padding: '0.4vw', borderRadius: '0.35vw' }}
              className={`flex-1 flex justify-center border cursor-pointer ${
                c.italic ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <Italic style={{ width: '0.85vw', height: '0.85vw' }} />
            </button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyInlineOrGlobal('underline', 'underline')}
              style={{ padding: '0.4vw', borderRadius: '0.35vw' }}
              className={`flex-1 flex justify-center border cursor-pointer ${
                c.underline ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <Underline style={{ width: '0.85vw', height: '0.85vw' }} />
            </button>
          </div>

          {/* Text Alignment */}
          <div style={{ gap: '0.25vw' }} className="flex flex-col">
            <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
              Text Alignment
            </label>
            <div style={{ gap: '0.3vw' }} className="flex">
              {[
                { id: 'left', icon: AlignLeft },
                { id: 'center', icon: AlignCenter },
                { id: 'right', icon: AlignRight },
                { id: 'justify', icon: AlignJustify },
              ].map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    onClick={() => updateCustomization('textAlign', a.id)}
                    style={{ padding: '0.38vw', borderRadius: '0.35vw' }}
                    className={`flex-1 flex justify-center border cursor-pointer ${
                      c.textAlign === a.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <Icon style={{ width: '0.85vw', height: '0.85vw' }} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Line & Paragraph Spacing */}
          <div style={{ gap: '0.6vw' }} className="grid grid-cols-2">
            <div style={{ gap: '0.25vw' }} className="flex flex-col">
              <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
                Line Spacing
              </label>
              <input
                type="number"
                step="0.05"
                min={1}
                max={2.5}
                value={c.lineHeight}
                onChange={(e) => updateCustomization('lineHeight', Number(e.target.value))}
                style={{ fontSize: '0.76vw', padding: '0.35vw 0.5vw', borderRadius: '0.35vw' }}
                className="border border-slate-200 bg-slate-50 outline-none"
              />
            </div>
            <div style={{ gap: '0.25vw' }} className="flex flex-col">
              <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
                Para Gap (px)
              </label>
              <input
                type="number"
                min={2}
                max={30}
                value={c.paragraphSpacing}
                onChange={(e) => updateCustomization('paragraphSpacing', Number(e.target.value))}
                style={{ fontSize: '0.76vw', padding: '0.35vw 0.5vw', borderRadius: '0.35vw' }}
                className="border border-slate-200 bg-slate-50 outline-none"
              />
            </div>
          </div>

          {/* Digital Signature (Upload or Digi Pen) */}
          <div style={{ gap: '0.4vw', paddingTop: '0.5vw' }} className="flex flex-col border-t border-slate-100">
            <label style={{ fontSize: '0.72vw' }} className="font-semibold text-slate-600">
              Digital Signature
            </label>
            <div style={{ gap: '0.35vw' }} className="flex">
              <button
                onClick={() => setSigMode('upload')}
                style={{ padding: '0.35vw', borderRadius: '0.35vw', fontSize: '0.72vw', gap: '0.25vw' }}
                className={`flex-1 flex items-center justify-center border cursor-pointer ${
                  sigMode === 'upload' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Upload style={{ width: '0.8vw', height: '0.8vw' }} />
                <span>Upload</span>
              </button>
              <button
                onClick={() => setSigMode('draw')}
                style={{ padding: '0.35vw', borderRadius: '0.35vw', fontSize: '0.72vw', gap: '0.25vw' }}
                className={`flex-1 flex items-center justify-center border cursor-pointer ${
                  sigMode === 'draw' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <PenTool style={{ width: '0.8vw', height: '0.8vw' }} />
                <span>Digi Pen</span>
              </button>
            </div>

            {sigMode === 'upload' ? (
              <label
                style={{ padding: '0.45vw', borderRadius: '0.35vw', fontSize: '0.72vw' }}
                className="border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-center text-slate-600 cursor-pointer"
              >
                <span>Choose Signature Image</span>
                <input type="file" accept="image/*" onChange={handleSigUpload} className="hidden" />
              </label>
            ) : (
              <div style={{ gap: '0.3vw' }} className="flex flex-col">
                <canvas
                  ref={sigCanvasRef}
                  width={220}
                  height={80}
                  onMouseDown={startDrawSig}
                  onMouseMove={drawSig}
                  onMouseUp={endDrawSig}
                  onMouseLeave={endDrawSig}
                  style={{ borderRadius: '0.35vw' }}
                  className="w-full border border-slate-300 bg-white cursor-crosshair"
                />
                <button
                  onClick={clearDrawSig}
                  style={{ fontSize: '0.7vw', padding: '0.25vw' }}
                  className="text-rose-600 hover:underline text-right cursor-pointer"
                >
                  Clear Signature
                </button>
              </div>
            )}

            {docState.signatureImage && (
              <button
                onClick={() => setDocState((prev) => ({ ...prev, signatureOffset: { x: 0, y: 0 } }))}
                style={{ padding: '0.38vw 0.6vw', borderRadius: '0.35vw', fontSize: '0.72vw' }}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium border border-slate-200 cursor-pointer"
              >
                Reset Position
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Move to Drive Modal */}
      {driveModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center">
          <div
            style={{ width: '34vw', padding: '1.5vw', borderRadius: '0.8vw', gap: '1vw' }}
            className="bg-white shadow-xl flex flex-col"
          >
            <div className="flex items-center justify-between">
              <h3 style={{ fontSize: '1.05vw' }} className="font-bold text-slate-900">
                Move Document to Google Drive
              </h3>
              <button
                onClick={() => setDriveModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X style={{ width: '1.1vw', height: '1.1vw' }} />
              </button>
            </div>

            {!driveAuth || !driveAuth.accessToken || driveAuth.expired ? (
              <div
                style={{ padding: '1vw', borderRadius: '0.5vw', gap: '0.6vw' }}
                className="bg-amber-50 border border-amber-200 flex flex-col"
              >
                <div className="flex items-center" style={{ gap: '0.5vw' }}>
                  <AlertCircle style={{ width: '1.1vw', height: '1.1vw' }} className="text-amber-600" />
                  <span style={{ fontSize: '0.82vw' }} className="font-semibold text-amber-900">
                    Google Drive is disconnected
                  </span>
                </div>
                <p style={{ fontSize: '0.76vw' }} className="text-amber-800">
                  Please connect your Google account in the Google Drive page to upload documents.
                </p>
                <button
                  onClick={() => {
                    setDriveModalOpen(false);
                    onNavigateDrive();
                  }}
                  style={{ padding: '0.45vw 0.9vw', borderRadius: '0.4vw', fontSize: '0.78vw' }}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-semibold w-fit cursor-pointer"
                >
                  Go to Google Drive Settings
                </button>
              </div>
            ) : (
              <>
                <div style={{ gap: '0.35vw' }} className="flex flex-col">
                  <label style={{ fontSize: '0.76vw' }} className="font-semibold text-slate-700">
                    Export Format
                  </label>
                  <select
                    value={driveFormat}
                    onChange={(e) => setDriveFormat(e.target.value)}
                    style={{ fontSize: '0.8vw', padding: '0.45vw 0.6vw', borderRadius: '0.4vw' }}
                    className="border border-slate-200 bg-slate-50 outline-none"
                  >
                    <option value="pdf">PDF Document (.pdf)</option>
                    <option value="docx">Word Document (.docx)</option>
                    <option value="png">PNG Image (.png)</option>
                    <option value="jpg">JPG Image (.jpg)</option>
                  </select>
                </div>

                <div style={{ gap: '0.35vw' }} className="flex flex-col">
                  <div className="flex items-center justify-between">
                    <label style={{ fontSize: '0.76vw' }} className="font-semibold text-slate-700">
                      Destination Folder
                    </label>
                    <button
                      onClick={handleCreateFistoFolders}
                      style={{ fontSize: '0.7vw' }}
                      className="text-blue-600 hover:underline font-medium cursor-pointer"
                    >
                      Auto-Setup FIST-O Folders
                    </button>
                  </div>
                  <select
                    value={selectedFolderId}
                    onChange={(e) => setSelectedFolderId(e.target.value)}
                    style={{ fontSize: '0.8vw', padding: '0.45vw 0.6vw', borderRadius: '0.4vw' }}
                    className="border border-slate-200 bg-slate-50 outline-none"
                  >
                    <option value="">My Drive (Root)</option>
                    {driveFolders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ gap: '0.4vw' }} className="flex items-center">
                  <input
                    type="text"
                    placeholder="Or create new folder..."
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    style={{ fontSize: '0.76vw', padding: '0.4vw 0.6vw', borderRadius: '0.4vw' }}
                    className="flex-1 border border-slate-200 outline-none"
                  />
                  <button
                    onClick={handleCreateCustomFolder}
                    style={{ padding: '0.4vw 0.7vw', borderRadius: '0.4vw', fontSize: '0.74vw', gap: '0.3vw' }}
                    className="flex items-center bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
                  >
                    <FolderPlus style={{ width: '0.85vw', height: '0.85vw' }} />
                    <span>Create</span>
                  </button>
                </div>

                {uploading && (
                  <div style={{ gap: '0.3vw' }} className="flex flex-col">
                    <div className="w-full bg-slate-100 rounded-full overflow-hidden" style={{ height: '0.45vw' }}>
                      <div
                        className="bg-emerald-600 h-full transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <span style={{ fontSize: '0.72vw' }} className="text-slate-500">
                      Uploading... {uploadProgress}%
                    </span>
                  </div>
                )}

                {uploadError && (
                  <div style={{ fontSize: '0.76vw', padding: '0.5vw' }} className="bg-rose-50 text-rose-700 rounded">
                    {uploadError}
                  </div>
                )}

                {uploadResult && (
                  <div
                    style={{ padding: '0.75vw', borderRadius: '0.5vw', gap: '0.4vw' }}
                    className="bg-emerald-50 border border-emerald-200 flex flex-col"
                  >
                    <div className="flex items-center" style={{ gap: '0.4vw' }}>
                      <CheckCircle2 style={{ width: '1vw', height: '1vw' }} className="text-emerald-600" />
                      <span style={{ fontSize: '0.8vw' }} className="font-semibold text-emerald-900">
                        Uploaded: {uploadResult.name}
                      </span>
                    </div>
                    {uploadResult.webViewLink && (
                      <a
                        href={uploadResult.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '0.76vw', gap: '0.3vw' }}
                        className="text-emerald-700 hover:underline font-medium flex items-center"
                      >
                        <span>Open in Google Drive</span>
                        <ExternalLink style={{ width: '0.8vw', height: '0.8vw' }} />
                      </a>
                    )}
                  </div>
                )}

                <div className="flex justify-end" style={{ gap: '0.6vw' }}>
                  <button
                    onClick={() => setDriveModalOpen(false)}
                    style={{ padding: '0.45vw 0.9vw', borderRadius: '0.4vw', fontSize: '0.78vw' }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    disabled={uploading}
                    onClick={handleUploadToDrive}
                    style={{ padding: '0.45vw 1vw', borderRadius: '0.4vw', fontSize: '0.78vw', gap: '0.35vw' }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center cursor-pointer disabled:opacity-50"
                  >
                    <CloudUpload style={{ width: '0.9vw', height: '0.9vw' }} />
                    <span>Upload Now</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

