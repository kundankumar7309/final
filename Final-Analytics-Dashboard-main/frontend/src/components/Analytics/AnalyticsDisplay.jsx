import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

// ── Animated counter hook ──────────────────────────────────
const useCountUp = (target, duration = 1200) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target && target !== 0) return;
    const num = parseFloat(target);
    if (isNaN(num)) { setVal(target); return; }
    let start = 0;
    const step = num / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= num) { setVal(num); clearInterval(timer); }
      else setVal(parseFloat(start.toFixed(2)));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return val;
};

// ── Metric Card ────────────────────────────────────────────
const MetricCard = ({ label, value, suffix = '', color, delay = 0, icon }) => {
  const [visible, setVisible] = useState(false);
  const animated = useCountUp(visible ? parseFloat(value) || 0 : 0);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const display = typeof value === 'string' && isNaN(parseFloat(value)) ? value : animated;

  return (
    <div className={`metric-card metric-card--${color}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="metric-icon">{icon}</div>
      <div className="metric-value">
        {typeof display === 'number' ? display.toLocaleString() : display}
        {suffix && <span className="metric-suffix">{suffix}</span>}
      </div>
      <div className="metric-label">{label}</div>
    </div>
  );
};

// ── Email Modal ────────────────────────────────────────────
const EmailModal = ({ summary, onClose }) => {
  const [email, setEmail]     = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!email) return toast.error('Enter email address');
    setSending(true);
    try {
      // Build HTML report
      const html = buildEmailHTML(summary);
      const res = await fetch('/api/email/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: email, subject: `Analytics Report – ${summary.fileName}`, html }),
      });
      if (res.ok) { toast.success('Report sent! 📧'); onClose(); }
      else toast.error('Failed to send email');
    } catch {
      // Fallback: mailto
      const body = buildEmailText(summary);
      window.location.href = `mailto:${email}?subject=Analytics Report&body=${encodeURIComponent(body)}`;
      toast.success('Opening email client...');
      onClose();
    } finally { setSending(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">📧 Send Report via Email</h3>
        <input
          className="modal-input"
          type="email"
          placeholder="recipient@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={send} disabled={sending}>
            {sending ? 'Sending...' : 'Send Report'}
          </button>
        </div>
      </div>
    </div>
  );
};

const buildEmailText = (s) => `
Analytics Report – ${s.fileName}
Month: ${s.month}
Total Leads: ${s.totalLeads}
Total Attempts: ${s.totalAttempt}
Meaningful Connect: ${s.meaningfulConnect}
Connected %: ${s.connectedPct}%
Qualified: ${s.qualified}
Lead-Qua%: ${s.leadQuaPct}%
Attempted to Contact: ${s.attemptedToContact}
Inactive: ${s.inactive}
Not Qualified: ${s.notQualified}
Call Later: ${s.callLater}
Visited: ${s.visited}
Q to V %: ${s.qToVPct}%
Att Intensity: ${s.attIntensity}
ATC + Inactive: ${s.atcPlusInactive}
ATC + Inactive Attempts: ${s.atcInactiveAttempts}
ATC + Inactive Intensity: ${s.atcInactiveIntensity}
`;

const buildEmailHTML = (s) => `
<h2 style="color:#4f46e5">Analytics Report – ${s.fileName}</h2>
<table border="1" cellpadding="8" style="border-collapse:collapse;font-family:sans-serif">
  <tr style="background:#4f46e5;color:#fff"><th>Metric</th><th>${s.month}</th></tr>
  <tr><td>Total Leads</td><td>${s.totalLeads}</td></tr>
  <tr><td>Total Attempt</td><td>${s.totalAttempt}</td></tr>
  <tr><td>Meaningful Connect</td><td>${s.meaningfulConnect}</td></tr>
  <tr><td>Connected %</td><td>${s.connectedPct}%</td></tr>
  <tr><td>Qualified</td><td>${s.qualified}</td></tr>
  <tr><td>Lead - Qua%</td><td>${s.leadQuaPct}%</td></tr>
  <tr><td>Attempted to Contact</td><td>${s.attemptedToContact}</td></tr>
  <tr><td>Inactive</td><td>${s.inactive}</td></tr>
  <tr><td>Not Qualified</td><td>${s.notQualified}</td></tr>
  <tr><td>Call Later</td><td>${s.callLater}</td></tr>
  <tr><td>Visited</td><td>${s.visited}</td></tr>
  <tr><td>Q to V %</td><td>${s.qToVPct}%</td></tr>
  <tr><td>Att Intensity</td><td>${s.attIntensity}</td></tr>
  <tr><td>ATC + Inactive</td><td>${s.atcPlusInactive}</td></tr>
  <tr><td>ATC + Inactive Attempts</td><td>${s.atcInactiveAttempts}</td></tr>
  <tr><td>ATC + Inactive Intensity</td><td>${s.atcInactiveIntensity}</td></tr>
</table>`;

// ── Mini Bar ───────────────────────────────────────────────
const Bar = ({ value, max, color }) => {
  const [w, setW] = useState(0);
  useEffect(() => { setTimeout(() => setW(max ? (value / max) * 100 : 0), 300); }, [value, max]);
  return (
    <div className="mini-bar-bg">
      <div className="mini-bar-fill" style={{ width: `${w}%`, background: color, transition: 'width 1s ease' }} />
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────
const AnalyticsDisplay = () => {
  const { fileId }          = useParams();
  const navigate            = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEmail, setShowEmail] = useState(false);

  useEffect(() => {
    const files = JSON.parse(localStorage.getItem('uploadedFiles') || '[]');
    const f = files.find(x => x.id === fileId);
    if (f?.summary) setSummary(f.summary);
    setLoading(false);
  }, [fileId]);

  const downloadCSV = () => {
    if (!summary) return;
    const rows = [
      ['Metric', summary.month],
      ['Total Leads', summary.totalLeads],
      ['Total Attempt', summary.totalAttempt],
      ['Meaningful Connect', summary.meaningfulConnect],
      ['Connected %', summary.connectedPct + '%'],
      ['Qualified', summary.qualified],
      ['Lead - Qua%', summary.leadQuaPct + '%'],
      ['Attempted to Contact', summary.attemptedToContact],
      ['Inactive', summary.inactive],
      ['Not Qualified', summary.notQualified],
      ['Call Later', summary.callLater],
      ['Visited', summary.visited],
      ['Q to V %', summary.qToVPct + '%'],
      ['Att Intensity', summary.attIntensity],
      ['ATC + Inactive', summary.atcPlusInactive],
      ['ATC + Inactive Attempts', summary.atcInactiveAttempts],
      ['ATC + Inactive Intensity', summary.atcInactiveIntensity],
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `report_${summary.fileName}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV downloaded!');
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner-ring" />
      <p>Loading analytics...</p>
    </div>
  );

  if (!summary) return (
    <div className="empty-state">
      <div className="empty-icon">📂</div>
      <h2>No analytics found</h2>
      <p>Upload a file to see your dashboard</p>
      <button className="btn-primary" onClick={() => navigate('/')}>Upload File</button>
    </div>
  );

  const s = summary;
  const tableRows = [
    { label: 'Total Leads',              value: s.totalLeads,            raw: s.totalLeads,            color: '#6366f1' },
    { label: 'Total Attempt',            value: s.totalAttempt,          raw: s.totalAttempt,          color: '#8b5cf6' },
    { label: 'Meaningful Connect',       value: s.meaningfulConnect,     raw: s.meaningfulConnect,     color: '#06b6d4' },
    { label: 'Connected %',              value: s.connectedPct + '%',    raw: s.connectedPct,          color: '#06b6d4' },
    { label: 'Qualified',                value: s.qualified,             raw: s.qualified,             color: '#10b981' },
    { label: 'Lead - Qua%',              value: s.leadQuaPct + '%',      raw: s.leadQuaPct,            color: '#10b981' },
    { label: 'Attempted to Contact',     value: s.attemptedToContact,    raw: s.attemptedToContact,    color: '#f59e0b' },
    { label: 'Inactive',                 value: s.inactive,              raw: s.inactive,              color: '#ef4444' },
    { label: 'Not Qualified',            value: s.notQualified,          raw: s.notQualified,          color: '#ef4444' },
    { label: 'Call Later',               value: s.callLater,             raw: s.callLater,             color: '#f97316' },
    { label: 'Visited',                  value: s.visited,               raw: s.visited,               color: '#3b82f6' },
    { label: 'Q to V %',                 value: s.qToVPct + '%',         raw: s.qToVPct,               color: '#3b82f6' },
    { label: 'Att Intensity',            value: s.attIntensity,          raw: s.attIntensity,          color: '#a855f7' },
    { label: 'ATC + Inactive',           value: s.atcPlusInactive,       raw: s.atcPlusInactive,       color: '#ec4899' },
    { label: 'ATC + Inactive Attempts',  value: s.atcInactiveAttempts,   raw: s.atcInactiveAttempts,   color: '#ec4899' },
    { label: 'ATC + Inactive Intensity', value: s.atcInactiveIntensity,  raw: s.atcInactiveIntensity,  color: '#ec4899' },
  ];

  const maxVal = Math.max(...tableRows.map(r => parseFloat(r.raw) || 0));

  return (
    <div className="analytics-page">
      {showEmail && <EmailModal summary={s} onClose={() => setShowEmail(false)} />}

      {/* ── Header ── */}
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title">📊 Call Center Analytics</h1>
          <p className="analytics-sub">{s.fileName} &nbsp;•&nbsp; {s.month}</p>
        </div>
        <div className="header-actions">
          <button className="btn-outline" onClick={() => setShowEmail(true)}>📧 Email Report</button>
          <button className="btn-primary" onClick={downloadCSV}>⬇ Download CSV</button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="kpi-grid">
        <MetricCard label="Total Leads"        value={s.totalLeads}        color="indigo"  delay={0}   icon="👥" />
        <MetricCard label="Total Attempts"     value={s.totalAttempt}      color="purple"  delay={80}  icon="📞" />
        <MetricCard label="Connected"          value={s.meaningfulConnect} color="cyan"    delay={160} icon="🔗" />
        <MetricCard label="Connected %"        value={s.connectedPct}      suffix="%" color="cyan"  delay={240} icon="📈" />
        <MetricCard label="Qualified"          value={s.qualified}         color="green"   delay={320} icon="✅" />
        <MetricCard label="Lead-Qua%"          value={s.leadQuaPct}        suffix="%" color="green" delay={400} icon="🎯" />
        <MetricCard label="Not Qualified"      value={s.notQualified}      color="red"     delay={480} icon="❌" />
        <MetricCard label="Call Later"         value={s.callLater}         color="orange"  delay={560} icon="🔄" />
      </div>

      {/* ── Main Summary Table ── */}
      <div className="summary-card">
        <div className="summary-card-header">
          <h2>📋 Summary – {s.month}</h2>
        </div>
        <div className="summary-table-wrap">
          <table className="summary-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>{s.month}</th>
                <th className="bar-col">Distribution</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'row-even' : 'row-odd'}>
                  <td className="row-label">{row.label}</td>
                  <td className="row-value" style={{ color: row.color }}>{row.value}</td>
                  <td className="bar-col">
                    <Bar value={parseFloat(row.raw) || 0} max={maxVal} color={row.color} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Breakdown Cards ── */}
      <div className="breakdown-grid">
        <div className="breakdown-card">
          <h3>🎯 Conversion Funnel</h3>
          <div className="funnel">
            {[
              { label: 'Total Leads',    val: s.totalLeads,        pct: 100 },
              { label: 'Connected',      val: s.meaningfulConnect, pct: s.connectedPct },
              { label: 'Qualified',      val: s.qualified,         pct: s.leadQuaPct },
              { label: 'Visited',        val: s.visited,           pct: s.qToVPct },
            ].map((item, i) => (
              <div key={i} className="funnel-step">
                <div className="funnel-bar-wrap">
                  <div className="funnel-bar" style={{ width: `${item.pct}%` }} />
                </div>
                <div className="funnel-info">
                  <span>{item.label}</span>
                  <span className="funnel-num">{item.val} <small>({item.pct}%)</small></span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="breakdown-card">
          <h3>📊 Status Breakdown</h3>
          <div className="donut-list">
            {[
              { label: 'Qualified',     val: s.qualified,         color: '#10b981' },
              { label: 'Not Qualified', val: s.notQualified,      color: '#ef4444' },
              { label: 'Call Later',    val: s.callLater,         color: '#f97316' },
              { label: 'Visited',       val: s.visited,           color: '#3b82f6' },
              { label: 'Inactive',      val: s.inactive,          color: '#6b7280' },
              { label: 'ATC',           val: s.attemptedToContact,color: '#f59e0b' },
            ].map((item, i) => (
              <div key={i} className="donut-row">
                <span className="donut-dot" style={{ background: item.color }} />
                <span className="donut-label">{item.label}</span>
                <span className="donut-val">{item.val}</span>
                <div className="donut-bar-bg">
                  <div className="donut-bar-fill" style={{
                    width: `${s.totalLeads ? (item.val / s.totalLeads * 100) : 0}%`,
                    background: item.color
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="breakdown-card">
          <h3>⚡ Intensity Metrics</h3>
          <div className="intensity-list">
            {[
              { label: 'Att Intensity',           val: s.attIntensity,         desc: 'Avg attempts per lead' },
              { label: 'ATC+Inactive Intensity',  val: s.atcInactiveIntensity, desc: 'Avg attempts (non-connect)' },
              { label: 'Q to V %',                val: s.qToVPct + '%',        desc: 'Qualified → Visited rate' },
              { label: 'ATC + Inactive',          val: s.atcPlusInactive,      desc: 'Total unreached leads' },
            ].map((item, i) => (
              <div key={i} className="intensity-row">
                <div className="intensity-val">{item.val}</div>
                <div>
                  <div className="intensity-label">{item.label}</div>
                  <div className="intensity-desc">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDisplay;
