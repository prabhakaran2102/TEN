import React, { useState, useEffect, useRef } from 'react';
import Toolbar from '../Toolbar/Toolbar';
import Sidebar from '../Sidebar/Sidebar';
import Explorer from '../Explorer/Explorer';
import SearchPanel from '../Explorer/SearchPanel';
import PluginsPanel from '../Explorer/PluginsPanel';
import EditorTabs from '../Editor/EditorTabs';
import CodeEditor from '../Editor/CodeEditor';
import BottomPanel from '../BottomPanel/BottomPanel';
import AIChat from '../AI/AIChat';
import SettingsModal from '../Settings/SettingsModal';
import { INITIAL_FILES, INITIAL_PROBLEMS } from '../../data/initialProjectData';
import {
  getCwd,
  getFiles,
  readFile,
  saveFile,
  createFile,
  createFolder,
  deleteFile,
  renameFile,
  openFolder,
  runMulanCode
} from '../../utils/api';
import './IDELayout.css';

export default function IDELayout() {
  // Theme State ('dark' | 'light')
  const [theme, setTheme] = useState('dark');

  // Layout Mode State ('zen' | 'floating' | 'workbench' | 'canvas')
  const [layoutMode, setLayoutMode] = useState('zen');

  // Canvas panel positions state
  const [panelPositions, setPanelPositions] = useState({
    explorer: { x: 20, y: 20 },
    editor: { x: 250, y: 20 },
    ai: { x: 20, y: 300 },
    bottom: { x: 20, y: 500 }
  });

  // Drag handling refs
  const dragInfoRef = useRef({ panel: null, offsetX: 0, offsetY: 0 });

  const handleMouseDown = (e, panelKey) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    dragInfoRef.current = {
      panel: panelKey,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e) => {
    const { panel, offsetX, offsetY } = dragInfoRef.current;
    if (!panel) return;
    setPanelPositions(prev => ({
      ...prev,
      [panel]: { x: e.clientX - offsetX, y: e.clientY - offsetY }
    }));
  };

  const handleMouseUp = () => {
    dragInfoRef.current = { panel: null, offsetX: 0, offsetY: 0 };
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  // 1. Files & Tabs State
  const [files, setFiles] = useState([]);
  const [openTabs, setOpenTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [workspaceName, setWorkspaceName] = useState('');

  // 2. Sidebar State
  const [activeSidebarItem, setActiveSidebarItem] = useState('explorer');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // 3. Bottom Panel State
  const [bottomPanelOpen, setBottomPanelOpen] = useState(true);
  const [activeBottomTab, setActiveBottomTab] = useState('terminal');
  const [outputLogs, setOutputLogs] = useState([
    'MyLang Compiler v2.4 initialized.',
    'Ready to build and run.'
  ]);
  const [problems, setProblems] = useState(INITIAL_PROBLEMS);
  const [terminalHistory, setTerminalHistory] = useState([]);
  const [terminals, setTerminals] = useState([]);
  const [activeTerminalId, setActiveTerminalId] = useState(null);

  // 4. Search Highlight Navigation State
  const [searchQuery, setSearchQuery] = useState('');
  const [targetLine, setTargetLine] = useState(null);

  const wsRefs = useRef({});

  // Refresh and load files list
  const refreshFiles = (selectPath = null) => {
    // Also update workspace name from server
    getCwd()
      .then(cwd => {
        const parts = cwd.replace(/\\/g, '/').split('/');
        setWorkspaceName(parts[parts.length - 1] || cwd);
      })
      .catch(() => { });
    getFiles()
      .then(data => {
        setFiles(data);
        if (data.length === 0) {
          // Create default sandbox files if workspace is empty
          Promise.all(
            INITIAL_FILES.map(f => createFile(f.path, f.content))
          ).then(() => {
            getFiles()
              .then(newData => {
                setFiles(newData);
                const mainFile = newData.find(f => f.name === 'main.my') || newData[0];
                if (mainFile) {
                  handleSelectFile(mainFile.id, newData);
                }
              });
          });
        } else {
          if (selectPath) {
            handleSelectFile(selectPath, data);
          } else if (!activeTabId && data.length > 0) {
            const defaultDoc = data.find(f => f.name === 'README.md') || data[0];
            if (defaultDoc) {
              handleSelectFile(defaultDoc.id, data);
            }
          }
        }
      })
      .catch(err => console.error("Error loading files list:", err));
  };


  // Synchronize data-theme attribute on document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Connect HMR / Initial load files list
  useEffect(() => {
    handleNewTerminal();
    refreshFiles();

    return () => {
      // Clean up all terminals on unmount
      Object.values(wsRefs.current).forEach(ws => ws.close());
    };
  }, []);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Derived state for current active file
  const activeFile = files.find(f => f.id === activeTabId) || null;

  // --- Handlers ---
  const handleSelectFile = (fileId, currentFiles = files) => {
    const file = currentFiles.find(f => f.id === fileId);
    if (!file) return;

    // Load file content from disk
    readFile(fileId)
      .then(content => {
        setFiles(prev => {
          const index = prev.findIndex(f => f.id === fileId);
          if (index !== -1) {
            return prev.map(f => f.id === fileId ? { ...f, content } : f);
          }
          return [...prev, { ...file, content }];
        });
        setOpenTabs(prev => {
          const isAlreadyOpen = prev.some(t => t.id === fileId);
          const updatedFile = { ...file, content };
          if (isAlreadyOpen) {
            return prev.map(t => t.id === fileId ? updatedFile : t);
          }
          return [...prev, updatedFile];
        });
        setActiveTabId(fileId);
      })
      .catch(err => console.error("Error reading file content:", err));
  };

  const handleCloseTab = (fileId) => {
    const nextTabs = openTabs.filter(t => t.id !== fileId);
    setOpenTabs(nextTabs);

    if (activeTabId === fileId) {
      if (nextTabs.length > 0) {
        setActiveTabId(nextTabs[nextTabs.length - 1].id);
      } else {
        setActiveTabId(null);
      }
    }
  };

  const handleNewFile = (filePath) => {
    let newPath = filePath;
    if (!newPath) {
      const name = prompt('Enter new file name (including path, e.g., src/newfile.my):');
      if (!name) return; // cancel if no input
      newPath = name.trim();
    }
    const defaultContent = `// New Source File\n`;

    createFile(newPath, defaultContent)
      .then(() => refreshFiles(newPath))
      .catch(err => console.error("Error creating new file:", err));
  };
  const handleOpenFolder = () => {
    const folderPath = prompt('Enter the absolute path of the folder to open (e.g. C:/Users/you/myproject):');
    if (!folderPath) return;
    const cleanPath = folderPath.trim();
    openFolder(cleanPath)
      .then(data => {
        if (data.error) {
          alert(`Could not open folder: ${data.error}`);
          return;
        }
        // Reset editor state for new workspace
        setOpenTabs([]);
        setActiveTabId(null);
        const parts = cleanPath.replace(/\\/g, '/').split('/');
        setWorkspaceName(parts[parts.length - 1] || cleanPath);
        setFiles(data.files || []);
        // Open first file if available
        if (data.files && data.files.length > 0) {
          const firstFile = data.files.find(f => !f.isDir);
          if (firstFile) handleSelectFile(firstFile.id);
        }
      })
      .catch(err => alert(`Error opening folder: ${err.message}`));
  };

  const handleNewFolder = (folderPath) => {
    let newPath = folderPath;
    if (!newPath) {
      const name = prompt('Enter new folder name (including path, e.g., src/newfolder):');
      if (!name) return; // cancel if no input
      newPath = name.trim();
    }

    createFolder(newPath)
      .then(() => refreshFiles())
      .catch(err => console.error("Error creating new folder:", err));
  };

  const handleRenameFile = (oldPath, newPath) => {
    renameFile(oldPath, newPath)
      .then(() => {
        setOpenTabs(prev => prev.map(t => t.id === oldPath ? { ...t, id: newPath, name: newPath.split('/').pop(), path: newPath } : t));
        if (activeTabId === oldPath) {
          setActiveTabId(newPath);
        }
        refreshFiles(activeTabId === oldPath ? newPath : null);
      })
      .catch(err => console.error("Error renaming file:", err));
  };

  const handleDeleteFile = (path) => {
    deleteFile(path)
      .then(() => {
        handleCloseTab(path);
        refreshFiles();
      })
      .catch(err => console.error("Error deleting file:", err));
  };

  const handleUpdateContent = (newContent) => {
    if (!activeTabId) return;

    setFiles(prev => prev.map(f => f.id === activeTabId ? { ...f, content: newContent, isModified: true } : f));
    setOpenTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, content: newContent, isModified: true } : t));

    // Clear scrolling lock on user keyboard input
    setTargetLine(null);
  };

  const handleSaveActiveFile = () => {
    if (!activeFile) return;

    saveFile(activeFile.path, activeFile.content)
      .then(() => {
        setFiles(prev => prev.map(f => f.id === activeTabId ? { ...f, isModified: false } : f));
        setOpenTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isModified: false } : t));
        setOutputLogs(prev => [...prev, `Saved ${activeFile.name} to disk.`]);
      })
      .catch(err => console.error("Error saving file:", err));
  };

  const handleSaveAll = () => {
    const modifiedFiles = files.filter(f => f.isModified);
    if (modifiedFiles.length === 0) {
      setOutputLogs(prev => [...prev, 'No unsaved files.']);
      return;
    }
    Promise.all(
      modifiedFiles.map(f => saveFile(f.path, f.content))
    ).then(() => {
      setFiles(prev => prev.map(f => ({ ...f, isModified: false })));
      setOpenTabs(prev => prev.map(t => ({ ...t, isModified: false })));
      setOutputLogs(prev => [...prev, `Saved all files (${modifiedFiles.length}) to disk.`]);
    }).catch(err => console.error("Error saving all files:", err));
  };

  const handleRunCode = () => {
    if (!activeFile) {
      setOutputLogs(prev => [...prev, '[Error] No active file to run.']);
      setBottomPanelOpen(true);
      setActiveBottomTab('output');
      return;
    }

    setBottomPanelOpen(true);
    setActiveBottomTab('output');

    const timestamp = new Date().toLocaleTimeString();
    setOutputLogs(prev => [
      ...prev,
      `[${timestamp}] > Saving and compiling ${activeFile.name}...`
    ]);

    // Save the file first so that execution runs the current code
    saveFile(activeFile.path, activeFile.content)
      .then(() => {
        // Clear modified flag
        setFiles(prev => prev.map(f => f.id === activeTabId ? { ...f, isModified: false } : f));
        setOpenTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isModified: false } : t));

        // Trigger run on backend
        return runMulanCode(activeFile.path);
      })
      .then(data => {
        if (data.error) {
          setOutputLogs(prev => [...prev, `[Error] ${data.error}`]);
          return;
        }

        const logs = data.output ? data.output.split('\n') : [];
        setOutputLogs(logs);
      })
      .catch(err => {
        setOutputLogs(prev => [...prev, `[Error] Execution failed: ${err.message}`]);
      });
  };

  const createTerminalSession = (id) => {
    const isTauri = typeof window !== 'undefined' && !!window.__TAURI__;
    if (isTauri) {
      const invoke = window.__TAURI__.core ? window.__TAURI__.core.invoke : window.__TAURI__.invoke;
      const listen = window.__TAURI__.event ? window.__TAURI__.event.listen : window.__TAURI__.listen;

      invoke('create_terminal', { id })
        .then(() => {
          listen(`terminal-output-${id}`, (event) => {
            const rawOutput = event.payload;
            setTerminals(prev => prev.map(t => t.id === id ? { ...t, buffer: t.buffer + rawOutput } : t));
          }).then(unlistenFn => {
            wsRefs.current[id] = { unlisten: unlistenFn, isTauri: true };
          });
        })
        .catch(err => {
          setTerminals(prev => prev.map(t => t.id === id ? { ...t, buffer: t.buffer + `\n[Tauri Terminal Error: ${err}]\n` } : t));
        });
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socketUrl = `${protocol}//${window.location.host}/api/terminal-ws`;
    const ws = new WebSocket(socketUrl);

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'output') {
          setTerminals(prev => prev.map(t => t.id === id ? { ...t, buffer: t.buffer + msg.data } : t));
        }
      } catch (e) {
        setTerminals(prev => prev.map(t => t.id === id ? { ...t, buffer: t.buffer + event.data } : t));
      }
    };

    ws.onclose = () => {
      setTerminals(prev => prev.map(t => t.id === id && !t.buffer.endsWith('[Terminal connection closed]\n') ? { ...t, buffer: t.buffer + '\n[Terminal connection closed]\n' } : t));
      if (wsRefs.current[id]) {
        delete wsRefs.current[id];
      }
    };

    wsRefs.current[id] = ws;
  };

  const handleNewTerminal = () => {
    const newId = `term-${Date.now()}`;
    setTerminals(prev => {
      const nextCount = prev.length + 1;
      const newTerminal = {
        id: newId,
        name: `Terminal ${nextCount}`,
        buffer: ''
      };
      createTerminalSession(newId);
      return [...prev, newTerminal];
    });
    setActiveTerminalId(newId);
    setBottomPanelOpen(true);
    setActiveBottomTab('terminal');
  };

  const handleCloseTerminal = (id, e) => {
    if (e) e.stopPropagation();

    if (wsRefs.current[id]) {
      if (wsRefs.current[id].isTauri) {
        if (wsRefs.current[id].unlisten) wsRefs.current[id].unlisten();
      } else {
        wsRefs.current[id].close();
      }
      delete wsRefs.current[id];
    }

    setTerminals(prev => {
      const nextTerminals = prev.filter(t => t.id !== id);
      if (activeTerminalId === id) {
        if (nextTerminals.length > 0) {
          setActiveTerminalId(nextTerminals[nextTerminals.length - 1].id);
        } else {
          setActiveTerminalId(null);
        }
      }
      return nextTerminals;
    });
  };

  const handleSendTerminalInput = (data) => {
    if (!activeTerminalId) return;
    const session = wsRefs.current[activeTerminalId];
    if (session && session.isTauri) {
      const invoke = window.__TAURI__.core ? window.__TAURI__.core.invoke : window.__TAURI__.invoke;
      invoke('send_terminal_input', { id: activeTerminalId, input: data })
        .catch(err => {
          setTerminals(prev => prev.map(t => t.id === activeTerminalId ? { ...t, buffer: t.buffer + `\n[Tauri Terminal Input Error: ${err}]\n` } : t));
        });
    } else {
      const ws = session;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'input', data }));
      } else {
        setTerminals(prev => prev.map(t => t.id === activeTerminalId ? { ...t, buffer: t.buffer + '\n[Error: Terminal disconnected]\n' } : t));
      }
    }
  };

  const handleSearchResult = (fileId, lineNumber, queryText) => {
    setSearchQuery(queryText);
    setTargetLine(lineNumber);
    handleSelectFile(fileId);
  };

  const handleSelectSidebarSection = (section) => {
    if (section === 'settings') {
      setIsSettingsOpen(true);
    } else {
      setActiveSidebarItem(section);
    }
  };

  const renderBottomPanel = () => {
    if (!bottomPanelOpen) return null;
    return (
      <BottomPanel
        activeTab={activeBottomTab}
        onSelectTab={setActiveBottomTab}
        outputLogs={outputLogs}
        onClearLogs={() => setOutputLogs([])}
        problems={problems}
        terminalHistory={terminalHistory}
        terminals={terminals}
        activeTerminalId={activeTerminalId}
        onSelectTerminal={setActiveTerminalId}
        onNewTerminal={handleNewTerminal}
        onCloseTerminal={handleCloseTerminal}
        onSendTerminalInput={handleSendTerminalInput}
        onClosePanel={() => setBottomPanelOpen(false)}
      />
    );
  };

  // Keyboard shortcuts for file operations
  useEffect(() => {
    const handler = (e) => {
      if (e.ctrlKey && !e.shiftKey && e.key === 'n') {
        e.preventDefault();
        handleNewFile();
      }
      if (e.ctrlKey && !e.shiftKey && e.key === 'o') {
        e.preventDefault();
        const path = prompt('Enter the relative path of the file to open (e.g. src/main.my):');
        if (path) {
          const cleanPath = path.trim();
          readFile(cleanPath)
            .then(content => {
              setFiles(prev => {
                const exists = prev.some(f => f.id === cleanPath);
                if (exists) return prev;
                return [...prev, {
                  id: cleanPath,
                  name: cleanPath.split('/').pop(),
                  path: cleanPath,
                  folder: cleanPath.includes('/') ? cleanPath.substring(0, cleanPath.lastIndexOf('/')) : 'root',
                  language: cleanPath.endsWith('.my') ? 'mylang' : 'plaintext'
                }];
              });
              handleSelectFile(cleanPath);
            })
            .catch(err => {
              alert(`Could not open file: ${cleanPath}. Ensure the path is correct and the file exists.`);
            });
        }
      }
      if (e.ctrlKey && !e.shiftKey && e.key === 's') {
        e.preventDefault();
        handleSaveActiveFile();
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        handleSaveAll();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSaveActiveFile, handleSaveAll, handleNewFile, handleSelectFile]);

  return (
    <div className="ide-container" data-theme={theme}>
      {/* 1. TOP TOOLBAR WITH THEME & LAYOUT SELECTOR */}
      <Toolbar
        onRunCode={handleRunCode}
        onNewTerminal={handleNewTerminal}
        onSaveActiveFile={handleSaveActiveFile}
        onNewFile={() => handleNewFile()}
        onOpenFile={() => {
          const path = prompt('Enter the relative path of the file to open (e.g. src/main.my):');
          if (path) {
            const cleanPath = path.trim();
            readFile(cleanPath)
              .then(content => {
                setFiles(prev => {
                  const exists = prev.some(f => f.id === cleanPath);
                  if (exists) return prev;
                  return [...prev, {
                    id: cleanPath,
                    name: cleanPath.split('/').pop(),
                    path: cleanPath,
                    folder: cleanPath.includes('/') ? cleanPath.substring(0, cleanPath.lastIndexOf('/')) : 'root',
                    language: cleanPath.endsWith('.my') ? 'mylang' : 'plaintext'
                  }];
                });
                handleSelectFile(cleanPath);
              })
              .catch(err => {
                alert(`Could not open file: ${cleanPath}. Make sure the path is correct and the file exists on disk.`);
              });
          }
        }}
        onOpenFolder={handleOpenFolder}
        onSaveAll={handleSaveAll}
        activeFile={activeFile}
        workspaceName={workspaceName}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        layoutMode={layoutMode}
        onChangeLayout={setLayoutMode}
      />

      {/* MAIN BODY WITH DYNAMIC LAYOUT MODES */}
      <div className={`ide-body layout-${layoutMode}`}>
        {/* 2. LEFT SIDEBAR */}
        <Sidebar
          activeSection={activeSidebarItem}
          onSelectSection={handleSelectSidebarSection}
        />

        {/* --- ZEN FOCUS MODE (DUAL PANE) --- */}
        {layoutMode === 'zen' && (
          <>
            {/* CENTER CODE CANVAS */}
            <div className="ide-center-area">
              <EditorTabs
                openTabs={openTabs}
                activeTabId={activeTabId}
                onSelectTab={setActiveTabId}
                onCloseTab={handleCloseTab}
              />
              <CodeEditor
                file={activeFile}
                onChangeContent={handleUpdateContent}
                onNewFile={handleNewFile}
                searchQuery={searchQuery}
                targetLine={targetLine}
              />
              {renderBottomPanel()}
            </div>

            {/* STACKED RIGHT SIDEBAR (EXPLORER TOP + AI COPILOT BOTTOM) */}
            <div className="zen-right-stack">
              {activeSidebarItem === 'explorer' && (
                <Explorer
                  files={files}
                  activeTabId={activeTabId}
                  onSelectFile={handleSelectFile}
                  onNewFile={handleNewFile}
                  onNewFolder={handleNewFolder}
                  onRenameFile={handleRenameFile}
                  onDeleteFile={handleDeleteFile}
                  onRefresh={() => refreshFiles()}
                />
              )}
              {activeSidebarItem === 'search' && (
                <SearchPanel files={files} onSearchResult={handleSearchResult} />
              )}
              {activeSidebarItem === 'plugins' && <PluginsPanel />}

              <AIChat activeFileCode={activeFile?.content} fileName={activeFile?.name} />
            </div>
          </>
        )}

        {/* --- LAYOUT MODES: FLOATING, WORKBENCH, CANVAS --- */}
        {layoutMode !== 'zen' && (
          <>
            {layoutMode === 'canvas' ? (
              <div className="canvas-mode" data-theme={theme}>
                {/* Explorer Panel */}
                <div
                  className="panel explorer-panel"
                  style={{ left: panelPositions.explorer.x + 'px', top: panelPositions.explorer.y + 'px' }}
                  onMouseDown={(e) => handleMouseDown(e, 'explorer')}
                >
                  <Explorer
                    files={files}
                    activeTabId={activeTabId}
                    onSelectFile={handleSelectFile}
                    onNewFile={handleNewFile}
                    onNewFolder={handleNewFolder}
                    onRenameFile={handleRenameFile}
                    onDeleteFile={handleDeleteFile}
                    onRefresh={() => refreshFiles()}
                  />
                </div>
                {/* Editor Panel */}
                <div
                  className="panel editor-panel"
                  style={{ left: panelPositions.editor.x + 'px', top: panelPositions.editor.y + 'px' }}
                  onMouseDown={(e) => handleMouseDown(e, 'editor')}
                >
                  <EditorTabs
                    openTabs={openTabs}
                    activeTabId={activeTabId}
                    onSelectTab={setActiveTabId}
                    onCloseTab={handleCloseTab}
                  />
                  <CodeEditor
                    file={activeFile}
                    onChangeContent={handleUpdateContent}
                    onNewFile={handleNewFile}
                    searchQuery={searchQuery}
                    targetLine={targetLine}
                  />
                </div>
                {/* AI Chat Panel */}
                <div
                  className="panel ai-panel"
                  style={{ left: panelPositions.ai.x + 'px', top: panelPositions.ai.y + 'px' }}
                  onMouseDown={(e) => handleMouseDown(e, 'ai')}
                >
                  <AIChat activeFileCode={activeFile?.content} fileName={activeFile?.name} />
                </div>
                {/* Bottom Panel */}
                {bottomPanelOpen && (
                  <div
                    className="panel bottom-panel"
                    style={{ left: panelPositions.bottom.x + 'px', top: panelPositions.bottom.y + 'px' }}
                    onMouseDown={(e) => handleMouseDown(e, 'bottom')}
                  >
                    {renderBottomPanel()}
                  </div>
                )}
              </div>
            ) : (
              // Existing floating & workbench layout
              <>
                {activeSidebarItem === 'explorer' && (
                  <Explorer
                    files={files}
                    activeTabId={activeTabId}
                    onSelectFile={handleSelectFile}
                    onNewFile={handleNewFile}
                    onNewFolder={handleNewFolder}
                    onRenameFile={handleRenameFile}
                    onDeleteFile={handleDeleteFile}
                    onRefresh={() => refreshFiles()}
                  />
                )}
                {activeSidebarItem === 'search' && (
                  <SearchPanel files={files} onSearchResult={handleSearchResult} />
                )}
                {activeSidebarItem === 'plugins' && <PluginsPanel />}
                <div className="ide-center-area">
                  <EditorTabs
                    openTabs={openTabs}
                    activeTabId={activeTabId}
                    onSelectTab={setActiveTabId}
                    onCloseTab={handleCloseTab}
                  />
                  <CodeEditor
                    file={activeFile}
                    onChangeContent={handleUpdateContent}
                    onNewFile={handleNewFile}
                    searchQuery={searchQuery}
                    targetLine={targetLine}
                  />
                  {renderBottomPanel()}
                </div>
                <AIChat activeFileCode={activeFile?.content} fileName={activeFile?.name} />
              </>
            )}
          </>
        )}
      </div>

      {/* SETTINGS MODAL */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
