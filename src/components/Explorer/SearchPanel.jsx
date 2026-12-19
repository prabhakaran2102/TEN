import React, { useState, useMemo, useEffect } from 'react';
import { Search as SearchIcon, FileCode, ChevronRight, ChevronDown } from 'lucide-react';
import './Explorer.css';

export default function SearchPanel({ files, onSearchResult }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [collapsed, setCollapsed] = useState({});

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 150);
    return () => clearTimeout(handler);
  }, [query]);

  // Compute search results: array of { fileId, fileName, matches: [{ lineNumber, lineContent }] }
  const results = useMemo(() => {
    if (!debouncedQuery.trim()) return [];
    const q = debouncedQuery.toLowerCase();
    const matchesList = [];
    let matchCount = 0;

    for (const file of files) {
      if (matchCount >= 100) break;
      const lines = (file.content || '').split('\n');
      const fileMatches = [];

      for (let idx = 0; idx < lines.length; idx++) {
        const line = lines[idx];
        if (line.toLowerCase().includes(q)) {
          fileMatches.push({ lineNumber: idx + 1, lineContent: line });
          matchCount++;
          if (matchCount >= 100) break;
        }
      }

      if (fileMatches.length > 0) {
        matchesList.push({ fileId: file.id, fileName: file.name, matches: fileMatches });
      }
    }
    return matchesList;
  }, [debouncedQuery, files]);

  const totalMatches = results.reduce((sum, r) => sum + r.matches.length, 0);

  const toggleCollapse = (fileId) => {
    setCollapsed(prev => ({ ...prev, [fileId]: !prev[fileId] }));
  };

  // Helper to highlight the query within a line
  const highlightLine = (line, q) => {
    if (!q.trim()) return line;
    const parts = [];
    const lowerLine = line.toLowerCase();
    const lowerQuery = q.toLowerCase();
    let lastIndex = 0;
    let idx = lowerLine.indexOf(lowerQuery, lastIndex);
    while (idx !== -1) {
      if (idx > lastIndex) parts.push(<span key={`t${lastIndex}`}>{line.slice(lastIndex, idx)}</span>);
      parts.push(
        <mark key={`m${idx}`} style={{
          background: 'var(--accent-primary)',
          color: '#000',
          borderRadius: '2px',
          padding: '0 1px',
          fontWeight: 600
        }}>
          {line.slice(idx, idx + q.length)}
        </mark>
      );
      lastIndex = idx + q.length;
      idx = lowerLine.indexOf(lowerQuery, lastIndex);
    }
    if (lastIndex < line.length) parts.push(<span key={`t${lastIndex}`}>{line.slice(lastIndex)}</span>);
    return parts;
  };

  return (
    <div className="side-panel">
      <div className="panel-header">
        <span>Search in Code</span>
      </div>

      <div className="search-container">
        <div className="search-input-wrapper">
          <SearchIcon size={14} className="search-icon-inside" />
          <input
            type="text"
            className="search-input"
            placeholder="Search words in code..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {query && (
          <div style={{ fontSize: '11px', color: 'var(--text-dim)', padding: '4px 0' }}>
            {totalMatches} match{totalMatches !== 1 ? 'es' : ''} in {results.length} file{results.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      <div className="explorer-tree" style={{ padding: '4px 8px', overflowY: 'auto' }}>
        {results.length === 0 && query.trim() && (
          <div style={{ fontSize: '11px', color: 'var(--text-dim)', padding: '12px 8px', textAlign: 'center' }}>
            No matches found
          </div>
        )}

        {results.map(result => (
          <div key={result.fileId} style={{ marginBottom: '6px' }}>
            {/* File header — collapsible */}
            <div
              onClick={() => toggleCollapse(result.fileId)}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '5px 6px', fontSize: '12px', fontWeight: 600,
                color: 'var(--accent-primary)', borderRadius: '4px', cursor: 'pointer',
                background: 'var(--accent-run-bg)',
                transition: 'background 0.15s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-active)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-run-bg)'}
            >
              {collapsed[result.fileId]
                ? <ChevronRight size={13} />
                : <ChevronDown size={13} />
              }
              <FileCode size={13} />
              <span style={{ flex: 1 }}>{result.fileName}</span>
              <span style={{
                fontSize: '10px', color: 'var(--text-dim)',
                background: 'rgba(255,255,255,0.06)', padding: '1px 6px',
                borderRadius: '8px'
              }}>
                {result.matches.length}
              </span>
            </div>

            {/* Matching lines */}
            {!collapsed[result.fileId] && result.matches.map(match => (
              <div
                key={`${result.fileId}-${match.lineNumber}`}
                onClick={() => onSearchResult(result.fileId, match.lineNumber, debouncedQuery)}
                style={{
                  display: 'flex', gap: '8px', padding: '3px 8px 3px 28px',
                  fontSize: '11px', cursor: 'pointer', borderRadius: '4px',
                  color: 'var(--text-muted)', transition: 'background 0.12s',
                  alignItems: 'flex-start', lineHeight: '1.6'
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <span style={{
                  color: 'var(--text-dim)', minWidth: '28px', fontFamily: 'monospace',
                  fontSize: '10px', paddingTop: '2px', opacity: 0.7
                }}>
                  L{match.lineNumber}
                </span>
                <span style={{
                  fontFamily: 'monospace', overflow: 'hidden',
                  textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1
                }}>
                  {highlightLine(match.lineContent.trim(), debouncedQuery)}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
