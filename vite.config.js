import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { promises as fs } from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { WebSocketServer } from 'ws'

function getLanguage(filename) {
  if (filename.endsWith('.tn')) return 'ten';
  if (filename.endsWith('.my')) return 'mylang';
  if (filename.endsWith('.js') || filename.endsWith('.jsx')) return 'javascript';
  if (filename.endsWith('.css')) return 'css';
  if (filename.endsWith('.html')) return 'html';
  if (filename.endsWith('.json')) return 'json';
  if (filename.endsWith('.md')) return 'markdown';
  return 'plaintext';
}

async function getFilesRec(dir, baseDir = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });

  const promises = entries.map(async (entry) => {
    // Ignore patterns
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === 'target' ||
      entry.name === 'build' ||
      entry.name === 'release' ||
      entry.name === 'completions' ||
      entry.name === 'docs' ||
      entry.name === 'installer' ||
      entry.name === 'validation' ||
      entry.name === 'website' ||
      entry.name === '.git' ||
      entry.name === '.github' ||
      entry.name === '.system_generated' ||
      entry.name === '.oxlintrc.json' ||
      entry.name === 'package-lock.json' ||
      entry.name.endsWith('.png') ||
      entry.name.endsWith('.jpg') ||
      entry.name.endsWith('.jpeg') ||
      entry.name.endsWith('.svg') ||
      entry.name.endsWith('.webp') ||
      entry.name.endsWith('.gif') ||
      entry.name.endsWith('.ico') ||
      entry.name.endsWith('.txt')
    ) {
      return [];
    }

    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
    const folder = path.dirname(relPath) === '.' ? 'root' : path.dirname(relPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      const dirInfo = {
        id: relPath,
        name: entry.name,
        path: relPath,
        folder,
        isDir: true
      };
      const subfiles = await getFilesRec(fullPath, baseDir);
      return [dirInfo, ...subfiles];
    } else {
      let content = '';
      try {
        content = await fs.readFile(fullPath, 'utf8');
      } catch (e) {
        console.error(`Error reading ${fullPath}:`, e);
      }
      return [{
        id: relPath,
        name: entry.name,
        path: relPath,
        folder,
        language: getLanguage(entry.name),
        content
      }];
    }
  });

  const results = await Promise.all(promises);
  return results.flat();
}

// Mutable workspace root (starts as process.cwd(), can be changed at runtime)
let workspaceRoot = process.cwd();

const apiPlugin = () => ({
  name: 'ide-api',
  configureServer(server) {
    // 1. Filesystem REST API
    server.middlewares.use(async (req, res, next) => {
      // Parse URL
      const host = req.headers.host || 'localhost';
      const urlObj = new URL(req.url, `http://${host}`);
      const pathname = urlObj.pathname;

      if (!pathname.startsWith('/api/')) {
        return next();
      }

      res.setHeader('Content-Type', 'application/json');

      try {
        if (pathname === '/api/run' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { path: relPath } = JSON.parse(body);
              if (!relPath) throw new Error('Path is required');
              const fullPath = path.join(workspaceRoot, relPath);

              const compilerDir = path.join(process.cwd(), 'compiler');
              const binaryPath = path.join(compilerDir, 'target', 'debug', 'ten.exe');

              // Check if the pre-compiled binary exists
              let binaryExists = false;
              try {
                await fs.access(binaryPath);
                binaryExists = true;
              } catch (_) { }

              if (!binaryExists) {
                // Compile the binary if it doesn't already exist
                const buildCp = spawn('cargo', [
                  'build',
                  '--manifest-path',
                  path.join(compilerDir, 'Cargo.toml'),
                  '--bin',
                  'ten'
                ], {
                  cwd: compilerDir,
                  env: process.env
                });

                await new Promise((resolve) => {
                  buildCp.on('close', resolve);
                });
              }

              // Use target binary directly if it exists, otherwise fall back to cargo run
              const runCmd = binaryExists ? binaryPath : 'cargo';
              const runArgs = binaryExists ? ['run', fullPath] : [
                'run',
                '--manifest-path',
                path.join(compilerDir, 'Cargo.toml'),
                '--bin',
                'ten',
                '--',
                'run',
                fullPath
              ];

              const cp = spawn(runCmd, runArgs, {
                cwd: compilerDir,
                env: process.env
              });

              let output = '';
              cp.stdout.on('data', (data) => {
                output += data.toString();
              });
              cp.stderr.on('data', (data) => {
                output += data.toString();
              });

              cp.on('close', (code) => {
                res.end(JSON.stringify({ success: code === 0, output }));
              });
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else if (pathname === '/api/folder/cwd' && req.method === 'GET') {
          res.end(JSON.stringify({ cwd: workspaceRoot }));
        }
        else if (pathname === '/api/folder/open' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { folderPath } = JSON.parse(body);
              if (!folderPath) throw new Error('folderPath is required');
              // Validate the path exists and is a directory
              const stat = await fs.stat(folderPath);
              if (!stat.isDirectory()) throw new Error('Path is not a directory');
              workspaceRoot = folderPath;
              const files = await getFilesRec(workspaceRoot);
              res.end(JSON.stringify({ success: true, cwd: workspaceRoot, files }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else if (pathname === '/api/files' && req.method === 'GET') {
          const files = await getFilesRec(workspaceRoot);
          res.end(JSON.stringify(files));
        }
        else if (pathname === '/api/file' && req.method === 'GET') {
          const relPath = urlObj.searchParams.get('path');
          if (!relPath) throw new Error('Path is required');
          const fullPath = path.join(workspaceRoot, relPath);
          const content = await fs.readFile(fullPath, 'utf8');
          res.end(JSON.stringify({ path: relPath, name: path.basename(relPath), content }));
        }
        else if (pathname === '/api/file/save' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { path: relPath, content } = JSON.parse(body);
              if (!relPath) throw new Error('Path is required');
              const fullPath = path.join(workspaceRoot, relPath);
              await fs.mkdir(path.dirname(fullPath), { recursive: true });
              await fs.writeFile(fullPath, content, 'utf8');
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else if (pathname === '/api/file/create' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { path: relPath, content } = JSON.parse(body);
              if (!relPath) throw new Error('Path is required');
              const fullPath = path.join(workspaceRoot, relPath);
              await fs.mkdir(path.dirname(fullPath), { recursive: true });

              let exists = true;
              try { await fs.access(fullPath); } catch { exists = false; }
              if (!exists) {
                await fs.writeFile(fullPath, content || '', 'utf8');
              }
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else if (pathname === '/api/folder/create' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { path: relPath } = JSON.parse(body);
              if (!relPath) throw new Error('Path is required');
              const fullPath = path.join(workspaceRoot, relPath);
              await fs.mkdir(fullPath, { recursive: true });
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else if (pathname === '/api/file/delete' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { path: relPath } = JSON.parse(body);
              if (!relPath) throw new Error('Path is required');
              const fullPath = path.join(workspaceRoot, relPath);
              await fs.unlink(fullPath);
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else if (pathname === '/api/file/rename' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk);
          req.on('end', async () => {
            try {
              const { oldPath, newPath } = JSON.parse(body);
              if (!oldPath || !newPath) throw new Error('Both paths are required');
              const fullOldPath = path.join(workspaceRoot, oldPath);
              const fullNewPath = path.join(workspaceRoot, newPath);
              await fs.mkdir(path.dirname(fullNewPath), { recursive: true });
              await fs.rename(fullOldPath, fullNewPath);
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        }
        else {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Not found' }));
        }
      } catch (err) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err.message }));
      }
    });

    // 2. Real Interactive Terminal WebSocket Server
    const wss = new WebSocketServer({ noServer: true });

    server.httpServer.prependListener('upgrade', (request, socket, head) => {
      const host = request.headers.host || 'localhost';
      const urlObj = new URL(request.url, `http://${host}`);
      if (urlObj.pathname === '/api/terminal-ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    });

    wss.on('connection', (ws) => {
      // Spawn PowerShell shell on Windows
      const shell = spawn('powershell.exe', ['-NoLogo', '-NoExit'], {
        cwd: process.cwd(),
        env: { ...process.env, TERM: 'xterm-256color' }
      });

      // Stream stdout to client
      shell.stdout.on('data', (data) => {
        ws.send(JSON.stringify({ type: 'output', data: data.toString() }));
      });

      // Stream stderr to client
      shell.stderr.on('data', (data) => {
        ws.send(JSON.stringify({ type: 'output', data: data.toString(), isError: true }));
      });

      // Listen for commands from client
      ws.on('message', (message) => {
        try {
          const msgObj = JSON.parse(message);
          if (msgObj.type === 'input') {
            shell.stdin.write(msgObj.data);
          }
        } catch (e) {
          shell.stdin.write(message.toString());
        }
      });

      // Handle connection close
      ws.on('close', () => {
        shell.kill();
      });

      shell.on('close', () => {
        try { ws.close(); } catch { }
      });
    });
  }
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), apiPlugin()],
})
