import React from 'react';
import { X, FileCode, FileText } from 'lucide-react';
import './EditorTabs.css';

export default function EditorTabs({ openTabs, activeTabId, onSelectTab, onCloseTab }) {
  if (!openTabs || openTabs.length === 0) {
    return (
      <div className="tabs-empty-header">
        <span>No open files</span>
      </div>
    );
  }

  const renderTabIcon = (fileName) => {
    if (fileName.endsWith('.my')) {
      return <FileCode size={13} style={{ color: '#ff79c6' }} />;
    }
    return <FileText size={13} style={{ color: '#a78bfa' }} />;
  };

  return (
    <div className="editor-tabs-bar">
      {openTabs.map((file) => {
        const isActive = file.id === activeTabId;
        return (
          <div
            key={file.id}
            className={`tab-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelectTab(file.id)}
            title={file.path || file.name}
          >
            <div className="tab-title-group">
              {renderTabIcon(file.name)}
              <span className="tab-name">{file.name}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {file.isModified && <span className="unsaved-dot" title="Unsaved changes" />}
              <button
                className="tab-close-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(file.id);
                }}
                title="Close tab"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
