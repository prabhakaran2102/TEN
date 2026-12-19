import React, { useState } from 'react';
import { Folder, FolderOpen, FileCode, FileText, ChevronRight, ChevronDown, Plus, FolderPlus, RefreshCw, Pencil, Trash, File } from 'lucide-react';
import './Explorer.css';

export default function Explorer({
  files,
  activeTabId,
  onSelectFile,
  onNewFile,
  onNewFolder,
  onRenameFile,
  onDeleteFile,
  onRefresh
}) {
  const [expandedFolders, setExpandedFolders] = useState({
    root: true,
    src: true,
    tests: true
  });

  const toggleFolder = (folderName) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folderName]: !prev[folderName]
    }));
  };

  const renderFileIcon = (fileName) => {
    if (fileName.endsWith('.my')) {
      return <FileCode size={14} className="file-icon mylang" />;
    }
    if (fileName.endsWith('.md')) {
      return <FileText size={14} className="file-icon markdown" />;
    }
    if (fileName.endsWith('.js') || fileName.endsWith('.jsx')) {
      return <FileCode size={14} className="file-icon javascript" style={{ color: '#f0db4f' }} />;
    }
    if (fileName.endsWith('.css')) {
      return <FileText size={14} className="file-icon css" style={{ color: '#38bdf8' }} />;
    }
    return <File size={14} className="file-icon plaintext" style={{ color: '#94a3b8' }} />;
  };

  // Build recursive directory tree from files list
  const buildTree = () => {
    const root = { name: 'root', isFolder: true, children: {} };
    files.forEach(file => {
      const parts = file.path.split('/');
      let current = root;
      parts.forEach((part, index) => {
        const isLast = index === parts.length - 1;
        if (isLast && !file.isDir) {
          current.children[part] = { name: part, isFolder: false, file };
        } else {
          if (!current.children[part]) {
            current.children[part] = { name: part, isFolder: true, children: {} };
          }
          current = current.children[part];
        }
      });
    });
    return root;
  };

  const handleCreateNewFile = (e, parentFolder) => {
    e.stopPropagation();
    const name = prompt("Enter new file name:");
    if (!name) return;
    // ensure name is valid
    const path = parentFolder === 'root' ? name : `${parentFolder}/${name}`;
    onNewFile(path);
  };

  const handleCreateNewFolder = (e, parentFolder) => {
    e.stopPropagation();
    const name = prompt("Enter new folder name:");
    if (!name) return;
    const path = parentFolder === 'root' ? name : `${parentFolder}/${name}`;
    if (onNewFolder) onNewFolder(path);
  };

  const handleRename = (e, oldPath) => {
    e.stopPropagation();
    const oldName = oldPath.split('/').pop();
    const newName = prompt("Rename file to:", oldName);
    if (!newName || newName === oldName) return;
    const parent = oldPath.includes('/') ? oldPath.substring(0, oldPath.lastIndexOf('/')) : '';
    const newPath = parent ? `${parent}/${newName}` : newName;
    onRenameFile(oldPath, newPath);
  };

  const handleDelete = (e, filePath) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete ${filePath}?`)) {
      onDeleteFile(filePath);
    }
  };

  const tree = buildTree();

  // Recursive component to render tree nodes
  const renderNode = (node, currentPath = '') => {
    if (node.isFolder) {
      const childrenKeys = Object.keys(node.children).sort((a, b) => {
        const aNode = node.children[a];
        const bNode = node.children[b];
        if (aNode.isFolder && !bNode.isFolder) return -1;
        if (!aNode.isFolder && bNode.isFolder) return 1;
        return a.localeCompare(b);
      });

      return childrenKeys.map(key => {
        const child = node.children[key];
        const folderPath = currentPath ? `${currentPath}/${key}` : key;
        const isExpanded = expandedFolders[folderPath];

        if (child.isFolder) {
          return (
            <div key={folderPath} className="tree-folder">
              <div
                className="folder-header"
                onClick={() => toggleFolder(folderPath)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '8px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  {isExpanded ? <FolderOpen size={14} className="folder-icon" /> : <Folder size={14} className="folder-icon" />}
                  <span style={{ fontSize: '12px' }}>{key}</span>
                </div>
                <div style={{ display: 'flex', gap: '2px' }}>
                  <button
                    className="node-action-btn"
                    onClick={(e) => handleCreateNewFile(e, folderPath)}
                    title="New File inside folder"
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'flex', padding: '2px' }}
                  >
                    <Plus size={13} />
                  </button>
                  <button
                    className="node-action-btn"
                    onClick={(e) => handleCreateNewFolder(e, folderPath)}
                    title="New Folder inside folder"
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'flex', padding: '2px' }}
                  >
                    <FolderPlus size={13} />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="folder-contents" style={{ paddingLeft: '10px', borderLeft: '1px solid var(--border-subtle)', marginLeft: '16px', marginTop: '2px' }}>
                  {renderNode(child, folderPath)}
                </div>
              )}
            </div>
          );
        } else {
          // File
          const fileId = child.file.id;
          const isActive = activeTabId === fileId;
          return (
            <div
              key={folderPath}
              className={`tree-file ${isActive ? 'active' : ''}`}
              onClick={() => onSelectFile(fileId)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '8px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                {renderFileIcon(child.name)}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px' }}>{child.name}</span>
              </div>
              <div className="file-actions" style={{ display: 'none', gap: '6px' }}>
                <button
                  onClick={(e) => handleRename(e, child.file.path)}
                  title="Rename File"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'flex', padding: '2px' }}
                >
                  <Pencil size={11} />
                </button>
                <button
                  onClick={(e) => handleDelete(e, child.file.path)}
                  title="Delete File"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'flex', padding: '2px' }}
                >
                  <Trash size={11} />
                </button>
              </div>
            </div>
          );
        }
      });
    }
  };

  return (
    <div className="side-panel">
      <div className="panel-header">
        <span>Explorer</span>
        <div className="panel-header-actions">
          <button className="panel-action-btn" onClick={(e) => handleCreateNewFile(e, 'root')} title="New File at root">
            <Plus size={14} />
          </button>
          <button className="panel-action-btn" onClick={(e) => handleCreateNewFolder(e, 'root')} title="New Folder at root">
            <FolderPlus size={14} />
          </button>
          <button className="panel-action-btn" onClick={onRefresh} title="Refresh Explorer">
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      <div className="explorer-tree" style={{ padding: '8px 6px' }}>
        {renderNode(tree)}
      </div>
    </div>
  );
}
