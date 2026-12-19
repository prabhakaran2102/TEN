// Platform Abstraction API (Browser vs Tauri Desktop)
const isTauri = typeof window !== 'undefined' && !!window.__TAURI__;

// Helper to Safely Invoke Tauri command if available
async function invokeTauri(cmd, args = {}) {
    if (!isTauri) return null;
    try {
        // Tauri v2 exposes invoke at window.__TAURI__.core.invoke
        const invoke = window.__TAURI__.core ? window.__TAURI__.core.invoke : window.__TAURI__.invoke;
        return await invoke(cmd, args);
    } catch (err) {
        console.error(`Tauri invoke error [${cmd}]:`, err);
        throw err;
    }
}

export async function getCwd() {
    if (isTauri) {
        return await invokeTauri('fs_cwd');
    }
    const res = await fetch('/api/folder/cwd');
    const data = await res.json();
    return data.cwd;
}

export async function getFiles() {
    if (isTauri) {
        return await invokeTauri('fs_files');
    }
    const res = await fetch('/api/files');
    return await res.json();
}

export async function readFile(path) {
    if (isTauri) {
        return await invokeTauri('fs_read_file', { path });
    }
    const res = await fetch(`/api/file?path=${encodeURIComponent(path)}`);
    const data = await res.json();
    return data.content;
}

export async function saveFile(path, content) {
    if (isTauri) {
        await invokeTauri('fs_write_file', { path, content });
        return { success: true };
    }
    const res = await fetch('/api/file/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, content })
    });
    return await res.json();
}

export async function createFile(path, content) {
    if (isTauri) {
        await invokeTauri('fs_write_file', { path, content });
        return { success: true };
    }
    const res = await fetch('/api/file/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, content })
    });
    return await res.json();
}

export async function createFolder(path) {
    if (isTauri) {
        await invokeTauri('fs_create_folder', { path });
        return { success: true };
    }
    const res = await fetch('/api/folder/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
    });
    return await res.json();
}

export async function deleteFile(path) {
    if (isTauri) {
        await invokeTauri('fs_delete_file', { path });
        return { success: true };
    }
    const res = await fetch('/api/file/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
    });
    return await res.json();
}

export async function renameFile(oldPath, newPath) {
    if (isTauri) {
        await invokeTauri('fs_rename_file', { oldPath, newPath });
        return { success: true };
    }
    const res = await fetch('/api/file/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPath, newPath })
    });
    return await res.json();
}

export async function openFolder(folderPath) {
    if (isTauri) {
        const files = await invokeTauri('fs_open_folder', { folderPath });
        return { files };
    }
    const res = await fetch('/api/folder/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folderPath })
    });
    return await res.json();
}

export async function runTenCode(path) {
    if (isTauri) {
        const output = await invokeTauri('run_mulan_code', { path });
        return { output };
    }
    const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
    });
    return await res.json();
}

export const runMulanCode = runTenCode;
