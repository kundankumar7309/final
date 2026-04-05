import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

// ============================================================
// VERIFIED FORMULAS - same as backend analyticsService.js
// ============================================================

const ZOHO_POSITIVE   = ['qualified','pre qualified','in follow up',
                         'site visit scheduled','visit to be scheduled','purchased outside truva'];
const ZOHO_NOT_QUAL   = ['not qualified'];
const ZOHO_CALL_LATER = ['call later'];
const ZOHO_INACTIVE   = ['inactive'];
const ZOHO_ATC        = ['attempted to contact','receiver is busy','duplicate'];
const ZOHO_CONNECT    = [...ZOHO_POSITIVE, ...ZOHO_NOT_QUAL];
const ZOHO_QTOV_DENOM = ZOHO_POSITIVE;

// Dialer disposition codes for ATC+Inactive Attempts (POTr excluded)
const ATC_INACTIVE_DISP = [
  'ATC','NOANS','RTOUT','RCBUS','INC','NRCHB','NETWK',
  'SYFAL','QMISS','UNDIS','CLDRP','NWTOO','CHISS','HUSAG','CREJT'
];

const norm = (v) => (v || '').toString().toLowerCase().trim();

// Excel serial date → JS Date
const excelDateToMonth = (serial) => {
  if (!serial || typeof serial !== 'number') return null;
  const d = new Date(Math.round((serial - 25569) * 86400 * 1000));
  return d.toLocaleString('default', { month: 'short', year: 'numeric' });
};

// ── Compute from Zoho sheet ──────────────────────────────
const computeFromZoho = (zohoData, dialerData, visitedCount, fileName) => {
  const totalLeads = zohoData.length;
  let meaningfulConnect = 0, qualified = 0, notQualified = 0;
  let callLater = 0, visited = 0, atc = 0, inactive = 0, qToVDenom = 0;

  zohoData.forEach(row => {
    const s = norm(row['Lead Status'] || row['Status'] || '');
    if (ZOHO_CONNECT.includes(s))    meaningfulConnect++;
    if (ZOHO_POSITIVE.includes(s))   qualified++;
    if (ZOHO_NOT_QUAL.includes(s))   notQualified++;
    if (ZOHO_CALL_LATER.includes(s)) callLater++;
    if (ZOHO_INACTIVE.includes(s))   inactive++;
    if (ZOHO_ATC.includes(s))        atc++;
    if (ZOHO_QTOV_DENOM.includes(s)) qToVDenom++;
    if (s === 'site visit scheduled' || s === 'visit to be scheduled') visited++;
  });

  // Override visited with Visited Leads sheet count if available
  if (visitedCount !== null) visited = visitedCount;

  const totalAttempt = dialerData ? dialerData.length : 0;

  // ATC+Inactive Attempts = dialer rows with ATC_INACTIVE_DISP codes
  let atcInactiveAttempts = 0;
  if (dialerData) {
    dialerData.forEach(r => {
      if (ATC_INACTIVE_DISP.includes(r['Disposition Code'])) atcInactiveAttempts++;
    });
  }

  const atcPlusInactive      = atc + inactive;
  const connectedPct         = pct(meaningfulConnect, totalLeads);
  const leadQuaPct           = pct(qualified, totalLeads);
  const qToVPct              = pct(visited, qToVDenom);
  const attIntensity         = avg(totalAttempt, totalLeads);
  const atcInactiveIntensity = avg(atcInactiveAttempts, atcPlusInactive);

  // Month from Created Time
  let month = 'N/A';
  const firstRow = zohoData.find(r => r['Created Time']);
  if (firstRow) {
    const m = excelDateToMonth(firstRow['Created Time']);
    if (m) month = m;
  }

  return {
    fileName, month, totalLeads, totalAttempt,
    meaningfulConnect, connectedPct,
    qualified, leadQuaPct,
    attemptedToContact: atc, inactive, notQualified, callLater, visited,
    qToVPct, attIntensity,
    atcPlusInactive, atcInactiveAttempts, atcInactiveIntensity,
  };
};

// ── Compute from Dialer only (fallback) ─────────────────
const computeFromDialer = (dialerData, fileName) => {
  const leadMap = {};
  dialerData.forEach(row => {
    const id = row['Lead ID'] || row['Customer Number'] || row['Phone'];
    if (!id) return;
    if (!leadMap[id]) leadMap[id] = { attempts: 0, callStatuses: [], dispCodes: [] };
    leadMap[id].attempts++;
    leadMap[id].callStatuses.push(row['Call Status'] || '');
    leadMap[id].dispCodes.push(row['Disposition Code'] || '');
  });

  const totalLeads   = Object.keys(leadMap).length;
  const totalAttempt = dialerData.length;
  let meaningfulConnect = 0, qualified = 0, notQualified = 0;
  let callLater = 0, visited = 0, atc = 0, inactive = 0;

  Object.values(leadMap).forEach(lead => {
    const hasAnswered = lead.callStatuses.includes('Answered');
    let finalDisp = '';
    for (let i = lead.dispCodes.length - 1; i >= 0; i--) {
      const dc = lead.dispCodes[i];
      if (dc && !ATC_INACTIVE_DISP.includes(dc)) { finalDisp = dc; break; }
    }
    if (!finalDisp) finalDisp = lead.dispCodes[lead.dispCodes.length - 1] || '';

    if (hasAnswered)                        meaningfulConnect++;
    if (finalDisp === 'Qua')                qualified++;
    if (finalDisp === 'NQA')                notQualified++;
    if (finalDisp === 'CBK')                callLater++;
    if (['VSC','SVSC'].includes(finalDisp)) visited++;
    if (finalDisp === 'ATC')                atc++;
    if (ATC_INACTIVE_DISP.includes(finalDisp) && !hasAnswered) inactive++;
  });

  const atcInactiveAttempts = dialerData.filter(r =>
    ATC_INACTIVE_DISP.includes(r['Disposition Code'])
  ).length;

  const atcPlusInactive      = atc + inactive;
  const connectedPct         = pct(meaningfulConnect, totalLeads);
  const leadQuaPct           = pct(qualified, totalLeads);
  const qToVPct              = pct(visited, qualified);
  const attIntensity         = avg(totalAttempt, totalLeads);
  const atcInactiveIntensity = avg(atcInactiveAttempts, atcPlusInactive);

  let month = 'N/A';
  const firstRow = dialerData.find(r => r['Call Start Date']);
  if (firstRow) {
    const m = excelDateToMonth(firstRow['Call Start Date']);
    if (m) month = m;
  }

  return {
    fileName, month, totalLeads, totalAttempt,
    meaningfulConnect, connectedPct,
    qualified, leadQuaPct,
    attemptedToContact: atc, inactive, notQualified, callLater, visited,
    qToVPct, attIntensity,
    atcPlusInactive, atcInactiveAttempts, atcInactiveIntensity,
  };
};

// ── Main entry point ─────────────────────────────────────
export const computeSummary = (workbook, fileName) => {
  const sheetNames = workbook.SheetNames;

  const zohoName    = sheetNames.find(n => n.toLowerCase().includes('zoho'));
  const dialerName  = sheetNames.find(n =>
    n.toLowerCase().includes('dialer') || n.toLowerCase().includes('dump'));
  const visitedName = sheetNames.find(n => n.toLowerCase().includes('visited'));

  const zohoData   = zohoName   ? XLSX.utils.sheet_to_json(workbook.Sheets[zohoName],   { defval: '' }) : null;
  const dialerData = dialerName ? XLSX.utils.sheet_to_json(workbook.Sheets[dialerName], { defval: '' }) : null;
  const visitedCount = visitedName
    ? XLSX.utils.sheet_to_json(workbook.Sheets[visitedName], { defval: '' }).length
    : null;

  // Single-sheet fallback
  if (!zohoData && !dialerData) {
    const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetNames[0]], { defval: '' });
    const cols = Object.keys(data[0] || {});
    if (cols.includes('Lead Status')) return computeFromZoho(data, null, null, fileName);
    return computeFromDialer(data, fileName);
  }

  if (!zohoData) return computeFromDialer(dialerData, fileName);
  return computeFromZoho(zohoData, dialerData, visitedCount, fileName);
};

const pct = (a, b) => b ? +((a / b) * 100).toFixed(2) : 0;
const avg = (a, b) => b ? +(a / b).toFixed(2) : 0;

// ============================================================
// COMPONENT
// ============================================================
const FileUpload = ({ onUploadSuccess }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const navigate = useNavigate();

  const processFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          setStatusMsg('Parsing file...');
          setProgress(30);
          const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
          setProgress(60);
          setStatusMsg('Computing analytics...');
          const summary = computeSummary(wb, file.name);
          setProgress(90);
          resolve(summary);
        } catch (err) { reject(err); }
      };
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsArrayBuffer(file);
    });

  const onDrop = useCallback(async (accepted) => {
    const file = accepted[0];
    if (!file) return;
    setUploading(true);
    setProgress(10);
    setStatusMsg('Reading file...');
    try {
      const summary = await processFile(file);
      if (!summary) throw new Error('Could not compute summary. Check file format.');

      const fileId = Date.now().toString();
      const fileData = {
        id: fileId, name: file.name, size: file.size,
        type: file.name.split('.').pop(),
        uploadDate: new Date().toISOString(),
        summary,
      };
      const existing = JSON.parse(localStorage.getItem('uploadedFiles') || '[]');
      existing.unshift(fileData);
      localStorage.setItem('uploadedFiles', JSON.stringify(existing));
      localStorage.setItem('currentFileId', fileId);

      setProgress(100);
      toast.success(`✅ ${summary.totalLeads} leads processed!`);
      if (onUploadSuccess) onUploadSuccess();
      setTimeout(() => navigate(`/analytics/${fileId}`), 400);
    } catch (err) {
      console.error(err);
      toast.error('Error: ' + err.message);
    } finally {
      setUploading(false);
    }
  }, [navigate, onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx', '.xls'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
  });

  return (
    <div className="upload-card">
      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'dropzone-active' : ''}`}>
        <input {...getInputProps()} />
        <div className="dropzone-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.338-2.32 5.75 5.75 0 0 1 1.023 11.095" />
          </svg>
        </div>
        <p className="dropzone-title">
          {isDragActive ? 'Drop it here!' : 'Drag & drop your Excel file'}
        </p>
        <p className="dropzone-sub">Supports .xlsx with Zoho + Dialer sheets</p>
        <button type="button" className="btn-upload">Browse File</button>
      </div>

      {uploading && (
        <div className="progress-wrap">
          <div className="progress-header">
            <span>{statusMsg}</span>
            <span>{progress}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
