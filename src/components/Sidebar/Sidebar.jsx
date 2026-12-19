import React from 'react';
import { Home, Compass, Puzzle, Settings } from 'lucide-react';
import './Sidebar.css';

export default function Sidebar({ activeSection, onSelectSection }) {
  return (
    <aside className="ide-sidebar">
      <div className="sidebar-top">
        <button
          className={`sidebar-icon-btn ${activeSection === 'explorer' ? 'active' : ''}`}
          onClick={() => onSelectSection(activeSection === 'explorer' ? null : 'explorer')}
          data-tooltip="Explore"
          aria-label="Explore"
        >
          <Home size={20} />
        </button>

        <button
          className={`sidebar-icon-btn ${activeSection === 'search' ? 'active' : ''}`}
          onClick={() => onSelectSection(activeSection === 'search' ? null : 'search')}
          data-tooltip="Search"
          aria-label="Search"
        >
          <Compass size={20} />
        </button>

        <button
          className={`sidebar-icon-btn ${activeSection === 'plugins' ? 'active' : ''}`}
          onClick={() => onSelectSection(activeSection === 'plugins' ? null : 'plugins')}
          data-tooltip="Plugins"
          aria-label="Plugins"
        >
          <Puzzle size={20} />
        </button>
      </div>

      <div className="sidebar-bottom">
        <button
          className={`sidebar-icon-btn ${activeSection === 'settings' ? 'active' : ''}`}
          onClick={() => onSelectSection(activeSection === 'settings' ? null : 'settings')}
          data-tooltip="Settings"
          aria-label="Settings"
        >
          <Settings size={20} />
        </button>
      </div>
    </aside>
  );
}
