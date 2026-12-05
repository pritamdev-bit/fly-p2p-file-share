//! Open / reveal the last received file with the OS default handlers.
//!
//! Deliberately not the Tauri opener plugin (the plan keeps that
//! surface closed): two narrow Rust commands that only ever act on the
//! backend-recorded receive path. The UI passes no path, so the webview
//! cannot make the backend open anything else.

use anyhow::{Result, anyhow, bail};
use std::path::{Path, PathBuf};

/// Remove AppImage mount paths from a PATH-like variable. The AppImage
/// runtime prepends its own `usr/bin` and libraries; host launchers such as
/// `xdg-open` and `gio` must not inherit those or they can load the wrong
/// libraries and fail silently.
#[cfg(target_os = "linux")]
fn host_path(value: &std::ffi::OsStr, appdir: Option<&std::ffi::OsStr>) -> std::ffi::OsString {
    let parts: Vec<_> = std::env::split_paths(value)
        .filter(|part| {
            if let Some(appdir) = appdir {
                if part.starts_with(appdir) {
                    return false;
                }
            }
            !part.to_string_lossy().contains(".mount_")
        })
        .collect();
    std::env::join_paths(parts).unwrap_or_default()
}

#[cfg(target_os = "linux")]
fn host_path_or_default(
    value: &std::ffi::OsStr,
    appdir: Option<&std::ffi::OsStr>,
) -> std::ffi::OsString {
    let cleaned = host_path(value, appdir);
    if cleaned.is_empty() {
        std::ffi::OsString::from("/usr/local/bin:/usr/bin:/bin")
    } else {
        cleaned
    }
}

#[cfg(target_os = "linux")]
fn open_linux(target: impl AsRef<std::ffi::OsStr>) -> Result<()> {
    let appdir = std::env::var_os("APPDIR");
    let mut last_error = None;
    for mut command in open::commands(target.as_ref()) {
        if let Some(value) = std::env::var_os("PATH") {
            command.env("PATH", host_path_or_default(&value, appdir.as_deref()));
        }
        if let Some(value) = std::env::var_os("LD_LIBRARY_PATH") {
            command.env("LD_LIBRARY_PATH", host_path(&value, appdir.as_deref()));
        }
        command.env_remove("LD_PRELOAD");
        command.env_remove("APPDIR");
        command.env_remove("APPIMAGE");
        command.env_remove("OWD");
        command.env_remove("ARGV0");
        match command.spawn() {
            Ok(mut child) => {
                // Give the launcher a moment to report an immediate failure
                // (for example a missing handler) so the next candidate can
                // be tried. A launcher still running after the window is
                // treated as handed off.
                let deadline = std::time::Instant::now() + std::time::Duration::from_millis(250);
                loop {
                    match child.try_wait() {
                        Ok(Some(status)) if status.success() => return Ok(()),
                        Ok(Some(status)) => {
                            last_error = Some(anyhow!("launcher exited with {status}"));
                            break;
                        }
                        Ok(None) if std::time::Instant::now() < deadline => {
                            std::thread::sleep(std::time::Duration::from_millis(20));
                        }
                        Ok(None) => {
                            // Still running: hand off and reap it later.
                            std::thread::spawn(move || {
                                let _ = child.wait();
                            });
                            return Ok(());
                        }
                        Err(error) => {
                            last_error = Some(anyhow!(error));
                            break;
                        }
                    }
                }
            }
            Err(error) => last_error = Some(anyhow!(error)),
        }
    }
    Err(last_error.unwrap_or_else(|| anyhow!("no file opener found")))
}

/// Resolve the recorded receive path, or explain why there is nothing
/// to open. Pure over the slot value so it stays unit-testable without
/// a Tauri context.
pub fn resolve_recorded(slot: &Option<PathBuf>) -> Result<PathBuf> {
    let path = slot
        .clone()
        .ok_or_else(|| anyhow!("Nothing received yet in this session."))?;
    if !path.is_file() {
        bail!("That file is no longer there (moved, renamed, or deleted).");
    }
    Ok(path)
}

/// Open the file with its default application.
pub fn open_path(path: &Path) -> Result<()> {
    #[cfg(target_os = "linux")]
    {
        open_linux(path).map_err(|error| anyhow!("Couldn't open the file ({error})."))
    }
    #[cfg(not(target_os = "linux"))]
    {
        open::that(path).map_err(|error| anyhow!("Couldn't open the file ({error})."))
    }
}

/// Open a URL with the default browser.
pub fn open_url(url: &str) -> Result<()> {
    #[cfg(target_os = "linux")]
    {
        open_linux(url).map_err(|error| anyhow!("Couldn't open the download page ({error})."))
    }
    #[cfg(not(target_os = "linux"))]
    {
        open::that(url).map_err(|error| anyhow!("Couldn't open the download page ({error})."))
    }
}

/// Show the file in its folder: highlight-select where the OS offers a
/// one-shot primitive (Windows/macOS), otherwise open the folder.
pub fn reveal_path(path: &Path) -> Result<()> {
    #[cfg(target_os = "windows")]
    {
        // Flag and path MUST be separate argv entries: as one arg
        // (`/select,<path>`) the whole thing gets quoted whenever the
        // path contains spaces, Explorer's switch parser then misses
        // the flag and opens Documents instead. Verified empirically.
        std::process::Command::new("explorer")
            .arg("/select,")
            .arg(path)
            .spawn()
            .map_err(|error| anyhow!("Couldn't open the folder ({error})."))?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg("-R")
            .arg(path)
            .spawn()
            .map_err(|error| anyhow!("Couldn't open the folder ({error})."))?;
    }
    // Linux has no portable select-in-folder primitive (the DBus
    // FileManager1 call needs a desktop-portal bus name most distros do
    // not run by default), so open the containing folder instead.
    #[cfg(target_os = "linux")]
    {
        let dir = path
            .parent()
            .ok_or_else(|| anyhow!("Couldn't locate the save folder."))?;
        open_linux(dir).map_err(|error| anyhow!("Couldn't open the folder ({error})."))?;
    }
    #[cfg(all(not(target_os = "windows"), not(target_os = "macos"), not(target_os = "linux")))]
    {
        let dir = path
            .parent()
            .ok_or_else(|| anyhow!("Couldn't locate the save folder."))?;
        open::that(dir).map_err(|error| anyhow!("Couldn't open the folder ({error})."))?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    #[test]
    fn nothing_recorded_is_an_error() {
        assert!(resolve_recorded(&None).is_err());
    }

    #[test]
    fn missing_file_is_an_error() {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let ghost = std::env::temp_dir().join(format!("fly-ghost-{nanos}"));
        assert!(!ghost.exists());
        let error = format!("{:#}", resolve_recorded(&Some(ghost)).unwrap_err());
        assert!(error.contains("no longer there"), "got: {error}");
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn host_path_drops_appimage_mounts() {
        let appdir = std::ffi::OsStr::new("/tmp/.mount_fly123");
        let value =
            std::ffi::OsStr::new("/tmp/.mount_fly123/usr/bin:/usr/bin:/home/me/.local/bin");
        let cleaned = host_path(value, Some(appdir));
        let parts: Vec<_> = std::env::split_paths(&cleaned).collect();
        assert_eq!(
            parts,
            vec![
                std::path::PathBuf::from("/usr/bin"),
                std::path::PathBuf::from("/home/me/.local/bin"),
            ]
        );
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn host_path_drops_any_mount_path() {
        let value = std::ffi::OsStr::new("/tmp/.mount_other/usr/bin:/usr/bin");
        let cleaned = host_path(value, None);
        let parts: Vec<_> = std::env::split_paths(&cleaned).collect();
        assert_eq!(parts, vec![std::path::PathBuf::from("/usr/bin")]);
    }

    #[test]
    fn recorded_file_resolves() {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let file = std::env::temp_dir().join(format!("fly-resolve-{nanos}.bin"));
        std::fs::write(&file, b"x").unwrap();
        assert_eq!(resolve_recorded(&Some(file.clone())).unwrap(), file);
        std::fs::remove_file(&file).ok();
    }
}
