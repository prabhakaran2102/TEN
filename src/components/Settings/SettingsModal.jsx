import React, { useState } from 'react';
import { X, Sliders } from 'lucide-react';
import './Settings.css';

export default function SettingsModal({ isOpen, onClose }) {
  const [fontSize, setFontSize] = useState('13');
  const [tabWidth, setTabWidth] = useState('4');
  const [compilerTarget, setCompilerTarget] = useState('LLVM Native');
  const [autoSave, setAutoSave] = useState(true);

  if (!isOpen) return null;

  return (
    <div className="settings-modal-backdrop" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={16} style={{ color: 'var(--accent-primary)' }} />
            <span>IDE & Compiler Settings</span>
          </div>
          <button className="panel-action-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-section-title">Editor Preferences</div>
          
          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Font Size (px)</span>
              <span className="setting-desc">Font size for code editor lines and line numbers</span>
            </div>
            <select
              className="setting-input"
              value={fontSize}
              onChange={(e) => setFontSize(e.target.value)}
            >
              <option value="12">12px</option>
              <option value="13">13px (Default)</option>
              <option value="14">14px</option>
              <option value="16">16px</option>
            </select>
          </div>

          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Tab Indentation Width</span>
              <span className="setting-desc">Number of spaces per Tab character</span>
            </div>
            <select
              className="setting-input"
              value={tabWidth}
              onChange={(e) => setTabWidth(e.target.value)}
            >
              <option value="2">2 Spaces</option>
              <option value="4">4 Spaces (Default)</option>
            </select>
          </div>

          <div className="settings-section-title" style={{ marginTop: '12px' }}>MyLang Compiler Engine</div>

          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Compilation Target</span>
              <span className="setting-desc">Backend code generation engine</span>
            </div>
            <select
              className="setting-input"
              value={compilerTarget}
              onChange={(e) => setCompilerTarget(e.target.value)}
            >
              <option value="LLVM Native">LLVM Native JIT</option>
              <option value="WebAssembly">WebAssembly (WASM)</option>
              <option value="Bytecode VM">MyLang Bytecode Interpreter</option>
            </select>
          </div>

          <div className="setting-row">
            <div className="setting-label-group">
              <span className="setting-name">Auto-Save Files</span>
              <span className="setting-desc">Automatically save dirty files on focus change</span>
            </div>
            <input
              type="checkbox"
              checked={autoSave}
              onChange={(e) => setAutoSave(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: 'var(--accent-primary)' }}
            />
          </div>
        </div>

        <div className="settings-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={onClose}>Save & Apply</button>
        </div>
      </div>
    </div>
  );
}
