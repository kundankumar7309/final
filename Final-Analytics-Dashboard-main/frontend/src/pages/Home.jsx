import React from 'react';
import FileUpload from '../components/FileUpload/FileUpload';
import { useNavigate } from 'react-router-dom';

const FEATURES = [
  { icon: '📊', title: 'Instant Analytics',   desc: 'Upload Excel/CSV and get all KPIs in seconds' },
  { icon: '🎯', title: '100% Accurate',        desc: 'Exact metrics: Leads, Connect%, Q-to-V%, Intensity' },
  { icon: '📧', title: 'Email Reports',        desc: 'Send beautiful reports directly via email' },
];

const Home = () => {
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Hero */}
      <div className="dashboard-hero" style={{ textAlign: 'center' }}>
        <h1 className="dashboard-title" style={{ fontSize: '1.8rem' }}>
          📊 Call Center Analytics Dashboard
        </h1>
        <p className="dashboard-sub" style={{ fontSize: '1rem', marginTop: 8 }}>
          Upload your dialer Excel file and get instant, accurate insights
        </p>
      </div>

      {/* Features */}
      <div className="dashboard-kpis">
        {FEATURES.map((f, i) => (
          <div key={i} className="kpi-box kpi--indigo" style={{ animationDelay: `${i * 100}ms` }}>
            <div className="kpi-icon">{f.icon}</div>
            <div className="kpi-val" style={{ fontSize: '1rem' }}>{f.title}</div>
            <div className="kpi-label">{f.desc}</div>
          </div>
        ))}
      </div>

      {/* Upload */}
      <FileUpload onUploadSuccess={() => navigate('/history')} />
    </div>
  );
};

export default Home;
