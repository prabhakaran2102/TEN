#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::io::{Read, Write};
use std::process::{Command, Stdio};
use tauri::{AppHandle, Emitter, Manager, State};

struct WorkspaceState {
    cwd: Mutex<PathBuf>,
}

struct TerminalState {
    std_ins: Mutex<HashMap<String, std::process::ChildStdin>>,
}

#[derive(serde::Serialize, Clone)]
struct FileEntry {
    id: String,
    name: String,
    path: String,
    folder: String,
    language: String,
    content: Option<String>,
    #[serde(rename = "isDir")]
    is_dir: bool,
}

fn get_language(path: &Path) -> String {
    match path.extension().and_then(|s| s.to_str()) {
        Some("tn") => "ten".to_string(),
        Some("my") => "mylang".to_string(),
        Some("js") | Some("jsx") => "javascript".to_string(),
        Some("css") => "css".to_string(),
        Some("html") => "html".to_string(),
        Some("json") => "json".to_string(),
        Some("md") => "markdown".to_string(),
        _ => "plaintext".to_string(),
    }
}

fn get_files_rec(dir: &Path, base_dir: &Path) -> Result<Vec<FileEntry>, String> {
    let mut entries = Vec::new();
    let read_dir = std::fs::read_dir(dir).map_err(|e| e.to_string())?;

    for entry_opt in read_dir {
        let entry = entry_opt.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();

        // Ignore build directories & artifacts
        if name == "node_modules"
            || name == "dist"
            || name == "target"
            || name == "build"
            || name == "release"
            || name == "completions"
            || name == "docs"
            || name == "installer"
            || name == "validation"
            || name == "website"
            || name == ".git"
            || name == ".github"
            || name == ".system_generated"
            || name == ".oxlintrc.json"
            || name == "package-lock.json"
            || name.ends_with(".png")
            || name.ends_with(".jpg")
            || name.ends_with(".jpeg")
            || name.ends_with(".svg")
            || name.ends_with(".webp")
            || name.ends_with(".gif")
            || name.ends_with(".ico")
            || name.ends_with(".txt")
        {
            continue;
        }

        let full_path = entry.path();
        let rel_path = full_path
            .strip_prefix(base_dir)
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .replace("\\", "/");

        let parent = full_path.parent().unwrap_or(base_dir);
        let folder = if parent == base_dir {
            "root".to_string()
        } else {
            parent
                .strip_prefix(base_dir)
                .unwrap_or(Path::new(""))
                .to_string_lossy()
                .replace("\\", "/")
        };

        if entry.file_type().map_err(|e| e.to_string())?.is_dir() {
            entries.push(FileEntry {
                id: rel_path.clone(),
                name: name.clone(),
                path: rel_path.clone(),
                folder,
                language: "plaintext".to_string(),
                content: None,
                is_dir: true,
            });
            let mut sub = get_files_rec(&full_path, base_dir)?;
            entries.append(&mut sub);
        } else {
            let content = std::fs::read_to_string(&full_path).unwrap_or_default();
            entries.push(FileEntry {
                id: rel_path.clone(),
                name,
                path: rel_path,
                folder,
                language: get_language(&full_path),
                content: Some(content),
                is_dir: false,
            });
        }
    }

    Ok(entries)
}

// Commands

#[tauri::command]
fn fs_cwd(state: State<'_, WorkspaceState>) -> Result<String, String> {
    let lock = state.cwd.lock().unwrap();
    Ok(lock.to_string_lossy().to_string())
}

#[tauri::command]
fn fs_files(state: State<'_, WorkspaceState>) -> Result<Vec<FileEntry>, String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    get_files_rec(&base_dir, &base_dir)
}

#[tauri::command]
fn fs_read_file(state: State<'_, WorkspaceState>, path: String) -> Result<String, String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    let full_path = base_dir.join(path);
    std::fs::read_to_string(full_path).map_err(|e| e.to_string())
}

#[tauri::command]
fn fs_write_file(state: State<'_, WorkspaceState>, path: String, content: String) -> Result<(), String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    let full_path = base_dir.join(path);
    if let Some(parent) = full_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(full_path, content).map_err(|e| e.to_string())
}

#[tauri::command]
fn fs_create_folder(state: State<'_, WorkspaceState>, path: String) -> Result<(), String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    let full_path = base_dir.join(path);
    std::fs::create_dir_all(full_path).map_err(|e| e.to_string())
}

#[tauri::command]
fn fs_delete_file(state: State<'_, WorkspaceState>, path: String) -> Result<(), String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    let full_path = base_dir.join(path);
    if full_path.is_dir() {
        std::fs::remove_dir_all(full_path).map_err(|e| e.to_string())
    } else {
        std::fs::remove_file(full_path).map_err(|e| e.to_string())
    }
}

#[tauri::command]
fn fs_rename_file(state: State<'_, WorkspaceState>, old_path: String, new_path: String) -> Result<(), String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    let full_old = base_dir.join(old_path);
    let full_new = base_dir.join(new_path);
    if let Some(parent) = full_new.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::rename(full_old, full_new).map_err(|e| e.to_string())
}

#[tauri::command]
fn fs_open_folder(state: State<'_, WorkspaceState>, folder_path: String) -> Result<Vec<FileEntry>, String> {
    let path = PathBuf::from(folder_path);
    if !path.exists() {
        return Err("Directory does not exist".to_string());
    }
    {
        let mut lock = state.cwd.lock().unwrap();
        *lock = path.clone();
    }
    get_files_rec(&path, &path)
}

#[tauri::command]
fn run_mulan_code(state: State<'_, WorkspaceState>, path: String) -> Result<String, String> {
    let base_dir = state.cwd.lock().unwrap().clone();
    let full_path = base_dir.join(path);

    let source_code = std::fs::read_to_string(&full_path)
        .map_err(|e| format!("Could not read source file: {}", e))?;

    // Create interpreter execution stream
    let tokens = ten_compiler::lexer::Lexer::new(&source_code).tokenize();
    let mut parser = ten_compiler::parser::Parser::new(tokens);
    let program = parser.parse_program();

    if !parser.diagnostics.is_empty() {
        let mut err_msg = String::new();
        err_msg.push_str("Parser errors encountered:\n");
        for diag in &parser.diagnostics {
            err_msg.push_str(&format!("  [{}] Line {}: {}\n", diag.code, diag.span.line, diag.message));
        }
        return Err(err_msg);
    }

    let mut interpreter = ten_compiler::interpreter::Interpreter::new();
    
    // Redirect standard print output: the standard stdout in interpreter
    // prints straight to console. In a real desktop app, we can intercept stdout/stderr,
    // or capture standard prints. For Mulan IDE, since standard prints in interpreter go to console,
    // we can run a shell command to spawn the compiler, which works perfectly if compilation binary is built,
    // or run interpreted logic. Let's see: we can execute in-process and return the Result Value.
    match interpreter.execute(&program) {
        Ok(val) => {
            Ok(format!("Execution completed. Return: {:?}", val))
        }
        Err(e) => {
            Err(format!("Runtime Error: {:?}", e))
        }
    }
}

#[tauri::command]
fn create_terminal(
    app: AppHandle,
    term_state: State<'_, TerminalState>,
    id: String,
) -> Result<(), String> {
    // Spawns shell in background
    let shell_bin = if cfg!(target_os = "windows") {
        "powershell.exe"
    } else {
        "sh"
    };

    let mut child = Command::new(shell_bin)
        .args(if cfg!(target_os = "windows") {
            vec!["-NoLogo", "-NoExit"]
        } else {
            vec![]
        })
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;

    let stdin = child.stdin.take().ok_or("Failed to grab stdin")?;
    let mut stdout = child.stdout.take().ok_or("Failed to grab stdout")?;
    let mut stderr = child.stderr.take().ok_or("Failed to grab stderr")?;

    term_state.std_ins.lock().unwrap().insert(id.clone(), stdin);

    // Read stdout
    let id_clone = id.clone();
    let app_clone = app.clone();
    thread_spawn(move || {
        let mut buf = [0; 1024];
        loop {
            match stdout.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    let text = String::from_utf8_lossy(&buf[..n]).to_string();
                    let event_name = format!("terminal-output-{}", id_clone);
                    let _ = app_clone.emit(&event_name, text);
                }
                Err(_) => break,
            }
        }
    });

    // Read stderr
    let id_clone2 = id;
    thread_spawn(move || {
        let mut buf = [0; 1024];
        loop {
            match stderr.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    let text = String::from_utf8_lossy(&buf[..n]).to_string();
                    let event_name = format!("terminal-output-{}", id_clone2);
                    let _ = app.emit(&event_name, text);
                }
                Err(_) => break,
            }
        }
    });

    Ok(())
}

#[tauri::command]
fn send_terminal_input(
    term_state: State<'_, TerminalState>,
    id: String,
    input: String,
) -> Result<(), String> {
    let mut lock = term_state.std_ins.lock().unwrap();
    if let Some(stdin) = lock.get_mut(&id) {
        stdin.write_all(input.as_bytes()).map_err(|e| e.to_string())?;
        stdin.flush().map_err(|e| e.to_string())?;
        Ok(())
    } else {
        Err("Terminal session not found".to_string())
    }
}

// Simple helper because thread::spawn needs standard std spawning
fn thread_spawn<F>(f: F)
where
    F: FnOnce() + Send + 'static,
{
    std::thread::spawn(f);
}

fn main() {
    let current_dir = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(WorkspaceState {
            cwd: Mutex::new(current_dir),
        })
        .manage(TerminalState {
            std_ins: Mutex::new(HashMap::new()),
        })
        .invoke_handler(tauri::generate_handler![
            fs_cwd,
            fs_files,
            fs_read_file,
            fs_write_file,
            fs_create_folder,
            fs_delete_file,
            fs_rename_file,
            fs_open_folder,
            run_mulan_code,
            create_terminal,
            send_terminal_input
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
