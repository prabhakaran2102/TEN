import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, CheckCircle2, AlertTriangle, Bug, XCircle, Minimize2, Trash2 } from 'lucide-react';
import './BottomPanel.css';

export default function BottomPanel({
  activeTab,
  onSelectTab,
  outputLogs,
  onClearLogs,
  problems,
  terminalHistory,
  terminals = [],
  activeTerminalId,
  onSelectTerminal,
  onNewTerminal,
  onCloseTerminal,
  onSendTerminalInput,
  onClosePanel
}) {
  const activeTerminal = terminals.find(t => t.id === activeTerminalId) || null;
  const terminalBuffer = activeTerminal ? activeTerminal.buffer : '';
  const [terminalInput, setTerminalInput] = useState('');
  const terminalEndRef = useRef(null);
  const terminalInputRef = useRef(null);

  useEffect(() => {
    if (activeTab === 'terminal') {
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalBuffer, activeTab]);

  const handleTerminalSubmit = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSendTerminalInput(terminalInput + '\r\n');
      setTerminalInput('');
    }
  };

  return (
    <div className="bottom-panel-container">
      {/* Header Tabs Bar */}
      <div className="bottom-panel-header">
        <div className="panel-tabs-group">
          <button
            className={`bottom-tab-btn ${activeTab === 'terminal' ? 'active' : ''}`}
            onClick={() => onSelectTab('terminal')}
          >
            <TerminalIcon size={13} />
            <span>Terminal</span>
          </button>

          <button
            className={`bottom-tab-btn ${activeTab === 'output' ? 'active' : ''}`}
            onClick={() => onSelectTab('output')}
          >
            <CheckCircle2 size={13} />
            <span>Output</span>
          </button>

          <button
            className={`bottom-tab-btn ${activeTab === 'problems' ? 'active' : ''}`}
            onClick={() => onSelectTab('problems')}
          >
            <AlertTriangle size={13} />
            <span>Problems</span>
            {problems.length > 0 && <span className="tab-badge">{problems.length}</span>}
          </button>

          <button
            className={`bottom-tab-btn ${activeTab === 'debug' ? 'active' : ''}`}
            onClick={() => onSelectTab('debug')}
          >
            <Bug size={13} />
            <span>Debug Console</span>
          </button>
        </div>

        <div className="bottom-panel-actions">
          <button className="panel-action-btn" onClick={onClearLogs} title="Clear Terminal/Output">
            <Trash2 size={13} />
          </button>
          <button className="panel-action-btn" onClick={onClosePanel} title="Minimize Panel">
            <Minimize2 size={13} />
          </button>
        </div>
      </div>

      {/* Content Body */}
      <div className="panel-content-area" style={activeTab === 'terminal' ? { padding: 0 } : undefined}>
        {/* TERMINAL TAB */}
        {activeTab === 'terminal' && (
          <div className="terminal-container" style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
            {/* Terminal Sub-Tabs Bar */}
            <div className="terminal-tab-bar" style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--bg-toolbar)',
              borderBottom: '1px solid var(--border-color)',
              padding: '6px 12px',
              gap: '6px'
            }}>
              {terminals.map(term => (
                <div
                  key={term.id}
                  onClick={() => onSelectTerminal(term.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: term.id === activeTerminalId ? 'var(--bg-active)' : 'transparent',
                    border: '1px solid',
                    borderColor: term.id === activeTerminalId ? 'var(--border-accent)' : 'transparent',
                    color: term.id === activeTerminalId ? 'var(--accent-primary)' : 'var(--text-muted)',
                    transition: 'all 0.15s ease',
                    boxShadow: term.id === activeTerminalId ? '0 0 8px var(--accent-glow)' : 'none'
                  }}
                >
                  <span>{term.name}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTerminal(term.id);
                    }}
                    style={{
                      fontSize: '12px',
                      opacity: 0.6,
                      marginLeft: '6px',
                      cursor: 'pointer',
                      fontWeight: 'normal',
                      lineHeight: 1
                    }}
                    onMouseEnter={e => e.currentTarget.style.opacity = 1}
                    onMouseLeave={e => e.currentTarget.style.opacity = 0.6}
                  >
                    ×
                  </span>
                </div>
              ))}
              <button
                onClick={onNewTerminal}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  transition: 'color 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-primary)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
              >
                + New Terminal
              </button>
            </div>

            {/* Active Terminal Stream */}
            {activeTerminal ? (
              <div className="terminal-wrapper" onClick={() => terminalInputRef.current?.focus()} style={{ flex: 1, padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
                <div className="terminal-history" style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
                  <pre className="terminal-stream-pre" style={{ margin: 0, padding: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'monospace', color: 'var(--text-main)', fontSize: '13px', lineHeight: '1.5' }}>
                    {terminalBuffer}
                  </pre>
                  <div className="terminal-prompt-line" style={{ display: 'flex', alignItems: 'center', marginTop: '4px' }}>
                    <input
                      ref={terminalInputRef}
                      type="text"
                      className="terminal-input"
                      value={terminalInput}
                      onChange={(e) => setTerminalInput(e.target.value)}
                      onKeyDown={handleTerminalSubmit}
                      style={{ background: 'transparent', border: 'none', outline: 'none', flex: 1, fontFamily: 'monospace', color: 'var(--text-main)', fontSize: '13px' }}
                      autoFocus
                    />
                  </div>
                  <div ref={terminalEndRef} />
                </div>
              </div>
            ) : (
              <div style={{ padding: '30px', color: 'var(--text-dim)', textAlign: 'center', fontSize: '12px' }}>
                No active terminal sessions. Click "+ New Terminal" to start one.
              </div>
            )}
          </div>
        )}

        {/* OUTPUT TAB */}
        {activeTab === 'output' && (() => {
          const isTraceLine = (line) => {
            const t = line.trim();
            if (!t) return true;
            return (
              t.startsWith('[TRACE]') ||
              t.startsWith('[DUMP]') ||
              t.startsWith('[DISPATCH]') ||
              t.startsWith('[LANGUAGE_DETECTION]') ||
              t.startsWith('[ENGLISH_FRONTEND]') ||
              t.startsWith('[LANGUAGE_DISPATCHER]') ||
              t.startsWith('ℹ') ||
              t.startsWith('✓') ||
              t.startsWith('Running program') ||
              t.startsWith('---') ||
              t.startsWith('Unit') ||
              t.startsWith('[Error]')
            );
          };

          const traceLogs = outputLogs.filter(isTraceLine);
          const programOutput = outputLogs.filter(line => !isTraceLine(line));

          return (
            <div className="output-tab-content" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {outputLogs.length === 0 ? (
                <div style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>
                  No execution logs yet. Click "Run" in the toolbar to execute your program.
                </div>
              ) : (
                <>
                  {programOutput.length > 0 ? (
                    <div className="output-box-wrapper">
                      <div className="output-box-header">
                        <div className="output-badge">Program Output</div>
                      </div>
                      <div className="output-box-body">
                        {programOutput.map((log, idx) => (
                          <div key={idx} className="output-log-line">
                            <span className="output-tag">&gt;</span>
                            <span className="output-text">{log}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: 'var(--text-dim)', fontStyle: 'italic', fontSize: '12px', padding: '4px' }}>
                      Program executed successfully with no print output logs.
                    </div>
                  )}

                  {traceLogs.length > 0 && (
                    <div className="trace-logs-box">
                      <details>
                        <summary style={{ cursor: 'pointer', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, userSelect: 'none' }}>
                          Developer Execution Details ({traceLogs.length} traces)
                        </summary>
                        <div className="trace-logs-body" style={{ marginTop: '8px', fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '3px', opacity: 0.8 }}>
                          {traceLogs.map((log, idx) => (
                            <div key={idx} className="trace-log-line" style={{ fontFamily: 'var(--font-code)', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                              {log}
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })()}

        {/* PROBLEMS TAB */}
        {activeTab === 'problems' && (
          <div>
            {problems.length === 0 ? (
              <div style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>
                No problems detected in workspace.
              </div>
            ) : (
              <table className="problems-table">
                <thead>
                  <tr>
                    <th>Severity</th>
                    <th>Message</th>
                    <th>File</th>
                    <th>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {problems.map((prob) => (
                    <tr key={prob.id}>
                      <td>
                        <span className={`severity-tag ${prob.severity}`}>
                          {prob.severity === 'warning' ? <AlertTriangle size={12} /> : <XCircle size={12} />}
                          {prob.severity.toUpperCase()}
                        </span>
                      </td>
                      <td>{prob.message}</td>
                      <td style={{ color: 'var(--accent-primary)' }}>{prob.file}</td>
                      <td>Ln {prob.line}, Col {prob.column}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* DEBUG CONSOLE TAB */}
        {activeTab === 'debug' && (
          <div>
            <div style={{ color: 'var(--text-dim)', marginBottom: '8px' }}>
              [MyLang LLVM Debugger Session Active]
            </div>
            <div style={{ color: 'var(--accent-info)' }}>
              &gt; Attach breakpoint listener: OK
            </div>
            <div style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
              Variables in scope (main):
              <br />
              - limit: Int = 12
              <br />
              - origin: Point &#123; x: 0.0, y: 0.0 &#125;
              <br />
              - target: Point &#123; x: 10.5, y: 20.2 &#125;
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
