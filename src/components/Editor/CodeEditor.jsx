import React, { useRef, useEffect, useState } from 'react';
import { Code2, FileCode } from 'lucide-react';
import './CodeEditor.css';

// Syntax Highlighter for MyLang
function highlightMyLang(code) {
  if (!code) return '';

  const lines = code.split('\n');

  return lines.map((line, lIdx) => {
    // Handle comments
    if (line.trim().startsWith('//')) {
      return `<span class="token-comment">${escapeHtml(line)}</span>`;
    }

    let inlineComment = '';
    let codePart = line;
    const commentIdx = line.indexOf('//');
    if (commentIdx !== -1) {
      codePart = line.substring(0, commentIdx);
      inlineComment = `<span class="token-comment">${escapeHtml(line.substring(commentIdx))}</span>`;
    }

    // Tokenize codePart
    let tokenized = escapeHtml(codePart);

    // Strings
    tokenized = tokenized.replace(/"([^"\\]|\\.)*"/g, '<span class="token-string">$&</span>');

    // Keywords
    const keywords = ['fn', 'let', 'mut', 'return', 'if', 'else', 'while', 'for', 'in', 'struct', 'import', 'export', 'async', 'await', 'true', 'false', 'null', 'மாறி', 'செயல்', 'முதன்மை', 'செயல்பாடு', 'முடி', 'வகுப்பு', 'முயற்சி', 'பிடி', 'எறி', 'ஒத்திசையாத', 'காத்திரு', 'உண்மை', 'பொய்', 'மதிப்பு', 'திருப்பு', 'ஒவ்வொரு', 'இல்', 'என்றால்', 'இல்லையெனில்'];
    keywords.forEach(kw => {
      const regex = new RegExp(`\\b(${kw})\\b`, 'g');
      tokenized = tokenized.replace(regex, '<span class="token-keyword">$1</span>');
    });

    // Types
    const types = ['Int', 'Float', 'String', 'Bool', 'Array', 'Map', 'Void', 'Point', 'int', 'bool', 'string', 'எண்', 'உரை', 'சரம்', 'மெய்'];
    types.forEach(t => {
      const regex = new RegExp(`\\b(${t})\\b`, 'g');
      tokenized = tokenized.replace(regex, '<span class="token-type">$1</span>');
    });

    // Builtins
    const builtins = ['println', 'print', 'len', 'range', 'assert', 'read_input', 'push', 'sqrt', 'எழுது', 'அச்சிடு', 'நீளம்', 'சேர்'];
    builtins.forEach(b => {
      const regex = new RegExp(`\\b(${b})\\b`, 'g');
      tokenized = tokenized.replace(regex, '<span class="token-builtin">$1</span>');
    });

    // Numbers
    tokenized = tokenized.replace(/\b(\d+(\.\d+)?)\b/g, '<span class="token-number">$1</span>');

    // Functions definitions (fn fnName)
    tokenized = tokenized.replace(/<span class="token-keyword">fn<\/span>\s+([a-zA-Z_]\w*)/g, '<span class="token-keyword">fn</span> <span class="token-fn">$1</span>');
    tokenized = tokenized.replace(/<span class="token-keyword">செயல்<\/span>\s+([a-zA-Z_]\w*)/g, '<span class="token-keyword">செயல்</span> <span class="token-fn">$1</span>');

    return tokenized + inlineComment;
  }).join('\n');
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function highlightSearchQuery(html, query) {
  if (!query || !query.trim()) return html;
  const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
  const regex = new RegExp(`(${escapedQuery})`, 'gi');

  const parts = html.split(/(<[^>]+>)/g);
  return parts.map(part => {
    if (part.startsWith('<')) {
      return part;
    }
    return part.replace(regex, '<mark class="editor-search-match">$1</mark>');
  }).join('');
}

export default function CodeEditor({ file, onChangeContent, onNewFile, searchQuery, targetLine }) {
  const textareaRef = useRef(null);
  const gutterRef = useRef(null);
  const highlightRef = useRef(null);

  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  useEffect(() => {
    if (file && targetLine && textareaRef.current) {
      const containerHeight = textareaRef.current.clientHeight || 400;
      const lineY = Math.max(0, (targetLine - 1) * 22.27 - containerHeight / 3);
      textareaRef.current.scrollTop = lineY;
      if (highlightRef.current) {
        highlightRef.current.scrollTop = lineY;
      }
      if (gutterRef.current) {
        gutterRef.current.scrollTop = lineY;
      }
    }
  }, [file?.id, targetLine]);

  const content = file ? file.content : '';
  const lineCount = content ? content.split('\n').length : 1;

  const handleScroll = (e) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.target.scrollTop;
    }
    if (highlightRef.current) {
      highlightRef.current.scrollTop = e.target.scrollTop;
      highlightRef.current.scrollLeft = e.target.scrollLeft;
    }
  };

  const updateCursorPosition = () => {
    if (!textareaRef.current) return;
    const text = textareaRef.current.value;
    const selStart = textareaRef.current.selectionStart;

    const lines = text.substring(0, selStart).split('\n');
    const currentLine = lines.length;
    const currentCol = lines[lines.length - 1].length + 1;

    setCursorPos({ line: currentLine, col: currentCol });
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      // Trigger save handled via shortcut
    }

    // Support Tab indenting
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;

      const newContent = content.substring(0, start) + "    " + content.substring(end);
      onChangeContent(newContent);

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  if (!file) {
    return (
      <div className="code-editor-container">
        <div className="empty-editor-state">
          <Code2 size={48} className="empty-editor-icon" />
          <div className="empty-editor-title">TEN IDE</div>
          <p style={{ fontSize: '12px', color: 'var(--text-dim)' }}>Select a file from the Explorer or create a new file to get started.</p>
          <button
            onClick={onNewFile}
            style={{
              padding: '6px 14px',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              borderRadius: '4px',
              fontWeight: 500,
              fontSize: '12px',
              marginTop: '8px'
            }}
          >
            Create New File
          </button>
        </div>
      </div>
    );
  }

  let highlightedHtml = highlightMyLang(content);
  if (searchQuery) {
    highlightedHtml = highlightSearchQuery(highlightedHtml, searchQuery);
  }

  return (
    <div className="code-editor-container">
      <div className="editor-wrapper">
        {/* Line Numbers Gutter */}
        <div className="editor-gutter" ref={gutterRef}>
          {Array.from({ length: lineCount }, (_, i) => {
            const isTarget = i + 1 === targetLine;
            return (
              <div
                key={i + 1}
                className={`line-number ${isTarget ? 'target-line' : ''}`}
                style={isTarget ? { color: 'var(--accent-primary)', fontWeight: 'bold' } : {}}
              >
                {i + 1}
              </div>
            );
          })}
        </div>

        {/* Text Area + Syntax Highlight Layer */}
        <div className="editor-text-area-container">
          <pre
            className="editor-highlight"
            ref={highlightRef}
            dangerouslySetInnerHTML={{ __html: highlightedHtml + '<br/>' }}
          />
          <textarea
            ref={textareaRef}
            className="editor-textarea"
            value={content}
            onChange={(e) => onChangeContent(e.target.value)}
            onScroll={handleScroll}
            onKeyUp={updateCursorPosition}
            onClick={updateCursorPosition}
            onKeyDown={handleKeyDown}
            spellCheck="false"
            autoCapitalize="off"
            autoComplete="off"
          />
        </div>
      </div>

      {/* Editor Status Bar */}
      <footer className="editor-status-bar">
        <div className="editor-status-group">
          <span className="status-item">
            <FileCode size={12} style={{ color: 'var(--accent-primary)' }} />
            <span>{file.name}</span>
          </span>
          {file.isModified && <span style={{ color: 'var(--accent-warning)', fontSize: '10px' }}>(Unsaved)</span>}
        </div>

        <div className="editor-status-group">
          <span className="status-item">Ln {cursorPos.line}, Col {cursorPos.col}</span>
          <span className="status-item">UTF-8</span>
          <span className="status-item">{file.name.endsWith('.tn') ? 'TEN v1.0.0' : 'MyLang v2.4'}</span>
        </div>
      </footer>
    </div>
  );
}
