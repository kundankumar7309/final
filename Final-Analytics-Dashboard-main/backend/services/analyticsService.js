const XLSX = require('xlsx');
const File = require('../models/File');

// ============================================================
// VERIFIED FORMULAS (tested against "Copy of Over All Zoho + Dialer.xlsx")
//
// Zoho Sheet:
//   Total Leads        = row count
//   Meaningful Connect = Qualified+PreQual+IFU+SVS+VTBS+POT + NotQualified
//   Qualified          = Qualified+PreQual+IFU+SVS+VTBS+POT  (all positive outcomes)
//   Not Qualified      = "Not Qualified"
//   Call Later         = "Call Later"
//   Inactive           = "Inactive"
//   ATC                = "Attempted to Contact" + "Receiver is Busy" + "Duplicate"
//   ATC+Inactive       = ATC + Inactive  (= 315)
//   Q to V %           = Visited / (Qual+PreQual+SVS+VTBS+IFU+POT)  = 107/420 = 25.48%
//
// Dialer Sheet:
//   Total Attempt           = row count
//   ATC+Inactive Attempts   = rows where Disposition Code is in ATC_INACTIVE_DISP (excl. POTr)
//   ATC+Inactive Intensity  = ATC+Inactive Attempts / ATC+Inactive Leads
//   Att Intensity           = Total Attempt / Total Leads
// ============================================================

// Zoho Lead Status categories
const ZOHO_POSITIVE   = ['qualified','pre qualified','in follow up',
                         'site visit scheduled','visit to be scheduled','purchased outside truva'];
const ZOHO_NOT_QUAL   = ['not qualified'];
const ZOHO_CALL_LATER = ['call later'];
const ZOHO_INACTIVE   = ['inactive'];
const ZOHO_ATC        = ['attempted to contact','receiver is busy','duplicate'];
// Meaningful Connect = positive + not qualified
const ZOHO_CONNECT    = [...ZOHO_POSITIVE, ...ZOHO_NOT_QUAL];
// Q to V denominator = all positive outcomes
const ZOHO_QTOV_DENOM = ZOHO_POSITIVE;

// Dialer Disposition Codes that count as ATC+Inactive attempts (POTr excluded)
const ATC_INACTIVE_DISP = [
  'ATC','NOANS','RTOUT','RCBUS','INC','NRCHB','NETWK',
  'SYFAL','QMISS','UNDIS','CLDRP','NWTOO','CHISS','HUSAG','CREJT'
];

const norm = (v) => (v || '').toString().toLowerCase().trim();

// ============================================================
const processExcelFile = async (fileId, filePath) => {
  try {
    const workbook = XLSX.readFile(filePath);
    const summary  = computeSummary(workbook);
    await File.findByIdAndUpdate(fileId, { status: 'completed', summary });
    return summary;
  } catch (error) {
    await File.findByIdAndUpdate(fileId, { status: 'failed' });
    throw error;
  }
};

// ============================================================
const computeSummary = (workbook, fileName) => {
  const sheetNames = workbook.SheetNames;

  const zohoName    = sheetNames.find(n => n.toLowerCase().includes('zoho'));
  const dialerName  = sheetNames.find(n =>
    n.toLowerCase().includes('dialer') || n.toLowerCase().includes('dump'));
  const visitedName = sheetNames.find(n => n.toLowerCase().includes('visited'));

  let zohoData   = zohoName   ? XLSX.utils.sheet_to_json(workbook.Sheets[zohoName],   { defval: '' }) : null;
  let dialerData = dialerName ? XLSX.utils.sheet_to_json(workbook.Sheets[dialerName], { defval: '' }) : null;
  let visitedCount = visitedName
    ? XLSX.utils.sheet_to_json(workbook.Sheets[visitedName], { defval: '' }).length
    : null;

  // Single-sheet fallback
  if (!zohoData && !dialerData) {
    const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetNames[0]], { defval: '' });
    const cols = Object.keys(data[0] || {});
    if (cols.includes('Lead Status')) zohoData = data;
    else dialerData = data;
  }

  if (!zohoData && dialerData) return computeFromDialer(dialerData, fileName);

  const result = computeFromZoho(zohoData, dialerData, fileName);

  // Override visited with Visited Leads sheet row count if present
  if (visitedCount !== null) {
    result.visited = visitedCount;
    result.qToVPct = pct(visitedCount, result._qToVDenom);
  }

  return result;
};

// ============================================================
// PRIMARY: Zoho sheet
// ============================================================
const computeFromZoho = (zohoData, dialerData, fileName) => {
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
    // visited from Zoho (overridden by Visited Leads sheet if present)
    if (s === 'site visit scheduled' || s === 'visit to be scheduled') visited++;
  });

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
  const month                = getMonth(zohoData, dialerData);

  return {
    fileName: fileName || 'Report',
    month,
    totalLeads,
    totalAttempt,
    meaningfulConnect,
    connectedPct,
    qualified,
    leadQuaPct,
    attemptedToContact: atc,
    inactive,
    notQualified,
    callLater,
    visited,
    qToVPct,
    attIntensity,
    atcPlusInactive,
    atcInactiveAttempts,
    atcInactiveIntensity,
    _qToVDenom: qToVDenom,
  };
};

// ============================================================
// FALLBACK: Dialer-only
// ============================================================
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

    if (hasAnswered)                    meaningfulConnect++;
    if (finalDisp === 'Qua')            qualified++;
    if (finalDisp === 'NQA')            notQualified++;
    if (finalDisp === 'CBK')            callLater++;
    if (['VSC','SVSC'].includes(finalDisp)) visited++;
    if (finalDisp === 'ATC')            atc++;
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
  const month                = getMonthFromDialer(dialerData);

  return {
    fileName: fileName || 'Report',
    month,
    totalLeads,
    totalAttempt,
    meaningfulConnect,
    connectedPct,
    qualified,
    leadQuaPct,
    attemptedToContact: atc,
    inactive,
    notQualified,
    callLater,
    visited,
    qToVPct,
    attIntensity,
    atcPlusInactive,
    atcInactiveAttempts,
    atcInactiveIntensity,
  };
};

// ============================================================
const getMonth = (zohoData, dialerData) => {
  const row = zohoData && zohoData.find(r => r['Created Time']);
  if (row) {
    const ct = row['Created Time'];
    if (typeof ct === 'number') {
      const d = XLSX.SSF.parse_date_code(ct);
      if (d) return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.m-1] + ' ' + d.y;
    }
  }
  return getMonthFromDialer(dialerData);
};

const getMonthFromDialer = (dialerData) => {
  if (!dialerData) return 'N/A';
  const row = dialerData.find(r => r['Call Start Date']);
  if (!row) return 'N/A';
  const ct = row['Call Start Date'];
  if (typeof ct === 'number') {
    const d = XLSX.SSF.parse_date_code(ct);
    if (d) return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.m-1] + ' ' + d.y;
  }
  return 'N/A';
};

const pct = (a, b) => b ? +((a / b) * 100).toFixed(2) : 0;
const avg = (a, b) => b ? +(a / b).toFixed(2) : 0;

module.exports = { processExcelFile, computeSummary };
