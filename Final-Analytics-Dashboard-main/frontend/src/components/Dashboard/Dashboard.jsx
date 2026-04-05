import React, { useState, useEffect } from 'react';
import FileUpload from '../FileUpload/FileUpload';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const [files, setFiles]   = useState([]);
  const navigate            = useNavigate();

  const load = () => {
    const stored = JSON.parse(localStorage.getItem('uploadedFiles') || '[]');
    setFiles(stored);
  };

  useEffect(() => { load(); }, []);

  const totalLeads    = files.reduce((s, f) => s + (f.summary?.totalLeads    || 0), 0);
  const totalAttempts = files.reduce((s, f) => s + (f.summary?.totalAttempt  || 0), 0);
  const totalQual     = files.reduce((s, f) => s + (f.summary?.qualified     || 0), 0);

  const kpis = [
    { label: 'Files Uploaded',   value: files.length,                  icon: '📁', color: 'kpi--indigo' },
    { label: 'Total Leads',      value: totalLeads.toLocaleString(),   icon: '👥', color: 'kpi--purple' },
    { label: 'Total Attempts',   value: totalAttempts.toLocaleString(),icon: '📞', color: 'kpi--cyan'   },
    { label: 'Total Qualified',  value: totalQual.toLocaleString(),    icon: '✅', color: 'kpi--green'  },
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-hero">
        <h1 className="dashboard-title">Welcome back 👋</h1>
        <p className="dashboard-sub">Upload your call center data and get instant analytics</p>
      </div>

      {/* KPI Row */}
      <div className="dashboard-kpis">
        {kpis.map((k, i) => (
          <div key={i} className={`kpi-box ${k.color}`} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="kpi-icon">{k.icon}</div>
            <div className="kpi-val">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Upload */}
      <FileUpload onUploadSuccess={load} />

      {/* Recent Files */}
      <div className="recent-card">
        <div className="recent-header">
          <h2>📂 Recent Uploads</h2>
          {files.length > 0 && (
            <button className="btn-text" onClick={() => navigate('/history')}>View All →</button>
          )}
        </div>

        {files.length === 0 ? (
          <div className="recent-empty">
            <div className="recent-empty-icon">📤</div>
            <p>No files yet. Upload your first Excel file above!</p>
          </div>
        ) : (
          <div className="recent-list">
            {files.slice(0, 5).map((f, i) => (
              <div
                key={f.id}
                className="recent-item"
                style={{ animationDelay: `${i * 60}ms` }}
                onClick={() => navigate(`/analytics/${f.id}`)}
              >
                <div className="recent-item-icon">
                  {f.type === 'csv' ? '📄' : '📊'}
                </div>
                <div className="recent-item-info">
                  <div className="recent-item-name">{f.name}</div>
                  <div className="recent-item-meta">
                    {f.summary?.totalLeads || 0} leads &nbsp;•&nbsp;
                    {new Date(f.uploadDate).toLocaleDateString()}
                  </div>
                </div>
                <div className="recent-item-badge">
                  {f.summary?.connectedPct || 0}% connected
                </div>
                <div className="recent-item-arrow">›</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
