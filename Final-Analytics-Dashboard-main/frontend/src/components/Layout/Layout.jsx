import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../Sidebar/Sidebar';

const TITLES = {
  '/':          'Upload & Analyze',
  '/dashboard': 'Dashboard',
  '/history':   'My Files',
  '/profile':   'Profile',
};

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();

  const title = Object.entries(TITLES).find(([path]) =>
    location.pathname === path || location.pathname.startsWith(path + '/')
  )?.[1] || 'Analytics';

  return (
    <div className="layout">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className={`layout-main ${sidebarOpen ? 'layout-main--shifted' : ''}`}>
        {/* Header */}
        <header className="layout-header">
          <button
            className="header-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            <span /><span /><span />
          </button>

          <h2 className="header-title">{title}</h2>

          <div className="header-right">
            <div className="header-badge">
              <span className="header-badge-dot" />
              Live
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="layout-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
