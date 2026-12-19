import React, { useState, useRef, useEffect } from 'react';
import { Play, Terminal as TerminalIcon, FileText, FolderOpen, ChevronDown, Plus, Moon, Sun } from 'lucide-react';
import './Toolbar.css';

export default function Toolbar({
  onRunCode,
  onNewTerminal,
  onSaveActiveFile,
  onNewFile,
  onOpenFile,
  onOpenFolder,
  onSaveAll,
  activeFile,
  workspaceName,
  theme,
  onToggleTheme
}) {
  const [activeMenu, setActiveMenu] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setActiveMenu(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleMenu = (menuName) => {
    setActiveMenu(activeMenu === menuName ? null : menuName);
  };

  return (
    <header className="ide-toolbar" ref={menuRef}>
      <div className="toolbar-left">
        <div className="brand-badge">
          <img
            src="/ten-logo.png"
            alt="TEN Logo"
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 8px var(--accent-glow))'
            }}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span style={{ fontSize: '16px', fontWeight: 'bold', fontFamily: 'var(--font-brand)', color: 'var(--accent-primary)', marginLeft: '8px', letterSpacing: '0.5px' }}>TEN</span>
          {workspaceName && (
            <span style={{ marginLeft: '10px', fontSize: '12px', opacity: 0.65, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}
              title={workspaceName}>
              📁 {workspaceName}
            </span>
          )}
        </div>

        <div className="toolbar-menu-group">
          {/* FILE MENU */}
          <div className="toolbar-item">
            <button
              className={`toolbar-button ${activeMenu === 'file' ? 'active' : ''}`}
              onClick={() => toggleMenu('file')}
            >
              <FileText size={14} />
              <span>File</span>
              <ChevronDown size={12} />
            </button>

            {activeMenu === 'file' && (
              <div className="dropdown-menu">
                <button className="dropdown-item" onClick={() => { onNewFile(); setActiveMenu(null); }}>
                  <span>New File</span>
                  <span className="dropdown-shortcut">Ctrl+N</span>
                </button>
                <button className="dropdown-item" onClick={() => { onOpenFile(); setActiveMenu(null); }}>
                  <span>Open File...</span>
                  <span className="dropdown-shortcut">Ctrl+O</span>
                </button>
                <button className="dropdown-item" onClick={() => { onOpenFolder(); setActiveMenu(null); }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FolderOpen size={13} />
                    Open Folder...
                  </span>
                </button>
                <div className="dropdown-divider" />
                <button className="dropdown-item" onClick={() => { onSaveActiveFile(); setActiveMenu(null); }}>
                  <span>Save File</span>
                  <span className="dropdown-shortcut">Ctrl+S</span>
                </button>
                <button className="dropdown-item" onClick={() => { onSaveAll(); setActiveMenu(null); }}>
                  <span>Save All</span>
                </button>
              </div>
            )}
          </div>

          {/* RUN BUTTON */}
          <div className="toolbar-item">
            <button className="toolbar-button run-button" onClick={onRunCode} title="Execute active TEN program">
              <Play size={13} fill="currentColor" />
              <span>Run</span>
            </button>
          </div>

          {/* TERMINAL MENU */}
          <div className="toolbar-item">
            <button
              className={`toolbar-button ${activeMenu === 'terminal' ? 'active' : ''}`}
              onClick={() => toggleMenu('terminal')}
            >
              <TerminalIcon size={14} />
              <span>Terminal</span>
              <ChevronDown size={12} />
            </button>

            {activeMenu === 'terminal' && (
              <div className="dropdown-menu">
                <button className="dropdown-item" onClick={() => { onNewTerminal(); setActiveMenu(null); }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Plus size={13} />
                    New Terminal
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="toolbar-right">


        {/* THEME TOGGLE BUTTON (Moon for Dark, Sun for Light) */}
        <button
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          title={theme === 'dark' ? "Switch to Light Theme" : "Switch to Dark Theme"}
        >
          {theme === 'dark' ? (
            <>
              <Moon size={14} fill="var(--accent-primary)" />
              <span>Dark</span>
            </>
          ) : (
            <>
              <Sun size={14} fill="var(--accent-primary)" />
              <span>Light</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
