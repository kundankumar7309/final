import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../services/auth';
import RealTimeClock from './RealTimeClock';

const NAV = [
  { name: 'Dashboard',    href: '/dashboard', emoji: '🏠' },
  { name: 'Upload File',  href: '/',          emoji: '⬆️' },
  { name: 'My Files',     href: '/history',   emoji: '📁' },
  { name: 'Profile',      href: '/profile',   emoji: '👤' },
];

const Sidebar = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : 'sidebar--closed'}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">📊</div>
          <div>
            <div className="sidebar-logo-title">Analytics Pro</div>
            <div className="sidebar-logo-sub">Call Center Intelligence</div>
          </div>
        </div>

        {/* User */}
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name || 'User'}</div>
            <div className="sidebar-user-email">{user?.email || ''}</div>
          </div>
          <div className="sidebar-user-badge">Pro</div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV.map((item, i) => (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`
              }
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span className="sidebar-link-emoji">{item.emoji}</span>
              <span>{item.name}</span>
              <span className="sidebar-link-arrow">›</span>
            </NavLink>
          ))}
        </nav>

        {/* Clock */}
        <div className="sidebar-clock-wrap">
          <RealTimeClock />
        </div>

        {/* Stats */}
        <div className="sidebar-stats">
          <div className="sidebar-stat">
            <div className="sidebar-stat-val">
              {JSON.parse(localStorage.getItem('uploadedFiles') || '[]').length}
            </div>
            <div className="sidebar-stat-label">Files</div>
          </div>
          <div className="sidebar-stat-divider" />
          <div className="sidebar-stat">
            <div className="sidebar-stat-val">∞</div>
            <div className="sidebar-stat-label">Insights</div>
          </div>
        </div>

        {/* Logout */}
        <button className="sidebar-logout" onClick={handleLogout}>
          <span>🚪</span>
          <span>Logout</span>
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
