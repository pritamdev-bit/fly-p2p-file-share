//! "Send with Fly" requests from the OS.
//!
//! Windows Explorer launches `fly.exe --send <path>` (either from the
//! packaged shell extension or the per-user registry verb). A cold start
//! stashes the path for the UI to drain; a second launch forwards it
//! through the single-instance callback and emits an event.

use std::ffi::OsStr;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

/// Event telling the UI to drain pending send paths.
pub const OPEN_SEND_EVENT: &str = "fly-open-send";

/// Paths from launch-time requests, waiting for the UI to drain them.
#[derive(Default)]
pub struct PendingSends {
    inner: Mutex<Vec<String>>,
}

impl PendingSends {
    pub fn push(&self, path: String) {
        if let Ok(mut slot) = self.inner.lock() {
            slot.push(path);
        }
    }

    pub fn take(&self) -> Vec<String> {
        self.inner.lock().map(|mut slot| std::mem::take(&mut *slot)).unwrap_or_default()
    }
}

/// Extract the path from `--send <path>` or `--send=<path>`.
pub fn parse_send_args<I, S>(args: I) -> Option<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<OsStr>,
{
    let mut iter = args.into_iter();
    while let Some(arg) = iter.next() {
        let arg = arg.as_ref();
        if arg == OsStr::new("--send") {
            return iter
                .next()
                .map(|path| path.as_ref().to_string_lossy().into_owned());
        }
        if let Some(text) = arg.to_str() {
            if let Some(path) = text.strip_prefix("--send=") {
                if !path.is_empty() {
                    return Some(path.to_string());
                }
            }
        }
    }
    None
}

/// Stash a send request and wake the UI. Safe to call before the webview
/// has mounted: the pending slot is drained on mount.
pub fn handle_args<I, S>(app: &AppHandle, args: I)
where
    I: IntoIterator<Item = S>,
    S: AsRef<OsStr>,
{
    if let Some(path) = parse_send_args(args) {
        app.state::<PendingSends>().push(path.clone());
        let _ = app.emit(OPEN_SEND_EVENT, path);
    }
}

/// Drain launch-time send paths. Called once when the UI mounts.
#[tauri::command]
pub fn take_pending_sends(state: State<'_, PendingSends>) -> Vec<String> {
    state.take()
}

#[cfg(target_os = "windows")]
mod windows_shell {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::Packaging::Appx::GetCurrentPackageFullName;
    use windows_sys::Win32::System::Registry::{
        HKEY, HKEY_CURRENT_USER, KEY_WRITE, REG_SZ, RegCloseKey, RegCreateKeyExW, RegSetValueExW,
    };

    const APPMODEL_ERROR_NO_PACKAGE: u32 = 15700;

    fn wide(value: &OsStr) -> Vec<u16> {
        value.encode_wide().chain(std::iter::once(0)).collect()
    }

    fn set_string(key: HKEY, name: &OsStr, value: &OsStr) -> bool {
        let name = wide(name);
        let value = wide(value);
        let bytes = unsafe {
            std::slice::from_raw_parts(value.as_ptr().cast::<u8>(), value.len() * 2)
        };
        let result = unsafe {
            RegSetValueExW(key, name.as_ptr(), 0, REG_SZ, bytes.as_ptr(), bytes.len() as u32)
        };
        result == 0
    }

    fn create_key(path: &str) -> Option<HKEY> {
        let path = wide(OsStr::new(path));
        let mut key: HKEY = std::ptr::null_mut();
        let result = unsafe {
            RegCreateKeyExW(
                HKEY_CURRENT_USER,
                path.as_ptr(),
                0,
                std::ptr::null(),
                0,
                KEY_WRITE,
                std::ptr::null(),
                &mut key,
                std::ptr::null_mut(),
            )
        };
        if result == 0 { Some(key) } else { None }
    }

    fn register_verb(verb_path: &str, command: &str, icon: &str) {
        let Some(key) = create_key(verb_path) else {
            return;
        };
        set_string(key, OsStr::new(""), OsStr::new("Send with Fly"));
        set_string(key, OsStr::new("Icon"), OsStr::new(icon));
        // The app shares one file or folder at a time for now.
        set_string(key, OsStr::new("MultiSelectModel"), OsStr::new("Single"));
        unsafe { RegCloseKey(key) };

        let command_path = format!("{verb_path}\\command");
        let Some(key) = create_key(&command_path) else {
            return;
        };
        set_string(key, OsStr::new(""), OsStr::new(command));
        unsafe { RegCloseKey(key) };
    }

    /// True when running from an MSIX package. Packaged apps cannot
    /// register shell verbs through the registry; the Store package
    /// declares its context menu in AppxManifest.xml instead.
    fn is_packaged() -> bool {
        let mut length: u32 = 0;
        let result = unsafe { GetCurrentPackageFullName(&mut length, std::ptr::null_mut()) };
        result != APPMODEL_ERROR_NO_PACKAGE
    }

    fn display_path(path: &std::path::Path) -> String {
        let text = path.to_string_lossy();
        if let Some(rest) = text.strip_prefix(r"\\?\UNC\") {
            format!(r"\\{rest}")
        } else if let Some(rest) = text.strip_prefix(r"\\?\") {
            rest.to_string()
        } else {
            text.into_owned()
        }
    }

    pub fn register_context_menu() {
        if is_packaged() {
            return;
        }
        let Ok(exe) = std::env::current_exe() else {
            return;
        };
        let exe = display_path(&exe);
        let icon = format!("\"{exe}\",0");
        let command = format!("\"{exe}\" --send \"%1\"");
        register_verb(r"Software\Classes\*\shell\FlySend", &command, &icon);
        register_verb(r"Software\Classes\Directory\shell\FlySend", &command, &icon);
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn strips_verbatim_prefix() {
            assert_eq!(
                display_path(std::path::Path::new(r"\\?\D:\Apps\fly.exe")),
                r"D:\Apps\fly.exe"
            );
            assert_eq!(
                display_path(std::path::Path::new(r"\\?\UNC\server\share\fly.exe")),
                r"\\server\share\fly.exe"
            );
            assert_eq!(
                display_path(std::path::Path::new(r"D:\Apps\fly.exe")),
                r"D:\Apps\fly.exe"
            );
        }
    }
}

/// Register the per-user Explorer verb for unpackaged installs. No-op
/// for the MSIX package, which uses the manifest-declared shell extension.
pub fn register_windows_context_menu() {
    #[cfg(target_os = "windows")]
    windows_shell::register_context_menu();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_separate_and_equals_forms() {
        assert_eq!(
            parse_send_args(["--send", r"C:\Users\me\report.pdf"]),
            Some(r"C:\Users\me\report.pdf".to_string())
        );
        assert_eq!(
            parse_send_args(["--send=C:\\Users\\me\\report.pdf"]),
            Some(r"C:\Users\me\report.pdf".to_string())
        );
    }

    #[test]
    fn ignores_other_arguments() {
        assert_eq!(parse_send_args(["--send"]), None);
        assert_eq!(parse_send_args(["--send="]), None);
        assert_eq!(parse_send_args(["fly.exe", "fly://receive?ticket=abc"]), None);
    }

    #[test]
    fn pending_slot_stacks_and_drains() {
        let slot = PendingSends::default();
        assert!(slot.take().is_empty());
        slot.push("a".to_string());
        slot.push("b".to_string());
        assert_eq!(slot.take(), vec!["a".to_string(), "b".to_string()]);
        assert!(slot.take().is_empty());
    }
}
