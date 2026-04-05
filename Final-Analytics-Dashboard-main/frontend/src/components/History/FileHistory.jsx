import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const FileHistory = () => {
  const [files, setFiles] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    setFiles(JSON.parse(localStorage.getItem('uploadedFiles') || '[]'));
  }, []);

  const handleDelete = (id) => {
    if (!window.confirm('Delete this file?')) return;
    const updated = files.filter(f => f.id !== id);
    localStorage.setItem('uploadedFiles', JSON.stringify(updated));
    setFiles(updated);
    toast.success('Deleted');
  };

  const fmt = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-hero">
        <h1 className="dashboard-title">📁 My Files</h1>
        <p className="dashboard-sub">{files.length} file{files.length !== 1 ? 's' : ''} uploaded</p>
      </div>

      <div className="recent-card">
        {files.length === 0 ? (
          <div className="recent-empty">
            <div className="recent-empty-icon">📤</div>
            <p>No files yet. Upload your first Excel file!</p>
            <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/')}>
              Upload File
            </button>
          </div>
        ) : (
          <div className="summary-table-wrap">
            <table className="summary-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Size</th>
                  <th>Leads</th>
                  <th>Connected %</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {files.map((f, i) => (
                  <tr
                    key={f.id}
                    className={i % 2 === 0 ? 'row-even' : 'row-odd'}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="row-label" onClick={() => navigate(`/analytics/${f.id}`)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '1.4rem' }}>{f.type === 'csv' ? '📄' : '📊'}</span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{f.name}</div>
                          <div style={{ fontSize: '.72rem', color: '#6b7280' }}>{f.type?.toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="row-label">{fmt(f.size)}</td>
                    <td className="row-value" style={{ color: '#6366f1' }}>{f.summary?.totalLeads || '—'}</td>
                    <td className="row-value" style={{ color: '#10b981' }}>
                      {f.summary?.connectedPct != null ? f.summary.connectedPct + '%' : '—'}
                    </td>
                    <td className="row-label">{new Date(f.uploadDate).toLocaleDateString()}</td>
                    <td className="row-label">
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="btn-primary"
                          style={{ padding: '6px 12px', fontSize: '.78rem' }}
                          onClick={() => navigate(`/analytics/${f.id}`)}
                        >
                          View
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '.78rem' }}
                          onClick={() => handleDelete(f.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileHistory;
