import React from 'react';
import { Blocks, CheckCircle, Download } from 'lucide-react';
import './Explorer.css';

export default function PluginsPanel() {
  const plugins = [
    { name: "MyLang Language Support", version: "v1.4.2", installed: true, desc: "Syntax highlighting, autocompletion & AST parsing for MyLang." },
    { name: "MyLang Linter & Formatter", version: "v2.0.1", installed: true, desc: "Enforces code style and static error detection." },
    { name: "LLVM Compiler Backend", version: "v0.9.5", installed: true, desc: "Optimized native machine code generator." },
    { name: "MyLang AI Assistant Tooling", version: "v3.1.0", installed: true, desc: "Deep context AI integration for custom language code generation." }
  ];

  return (
    <div className="side-panel">
      <div className="panel-header">
        <span>Plugins & Toolchains</span>
      </div>

      <div className="plugins-list">
        {plugins.map((plugin, i) => (
          <div key={i} className="plugin-card">
            <div className="plugin-title">
              <span>{plugin.name}</span>
              <span className="plugin-badge">{plugin.version}</span>
            </div>
            <div className="plugin-desc">{plugin.desc}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: 'var(--accent-run)', marginTop: '4px' }}>
              <CheckCircle size={11} />
              <span>Active</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
