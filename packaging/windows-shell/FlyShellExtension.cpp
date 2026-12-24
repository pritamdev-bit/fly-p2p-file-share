// Fly's Windows 11 File Explorer context menu command.
//
// Packaged as a COM surrogate server in the MSIX manifest. Explorer calls
// IExplorerCommand::Invoke with the selected item; we launch
// `fly.exe --send "<path>"` from the same package directory.

#include <windows.h>
#include <shobjidl.h>
#include <shlwapi.h>
#include <new>
#include <string>

// {99FD32D1-EAC4-4A34-BF77-02EC5822D87A}
static const CLSID CLSID_FlyShellExtension = {
    0x99fd32d1, 0xeac4, 0x4a34, {0xbf, 0x77, 0x02, 0xec, 0x58, 0x22, 0xd8, 0x7a}
};

static HMODULE g_hModule = nullptr;
static LONG g_cRef = 0;

static void DllAddRef() { InterlockedIncrement(&g_cRef); }
static void DllRelease() { InterlockedDecrement(&g_cRef); }

// Quote one argument using the CommandLineToArgvW rules. Paths can end
// with a backslash (for example a drive root), which must be doubled
// before the closing quote.
static void AppendQuotedArg(std::wstring& cmd, const std::wstring& arg) {
    cmd.push_back(L'"');
    size_t backslashes = 0;
    for (wchar_t c : arg) {
        if (c == L'\\') {
            backslashes++;
        } else if (c == L'"') {
            cmd.append(backslashes * 2 + 1, L'\\');
            cmd.push_back(L'"');
            backslashes = 0;
        } else {
            cmd.append(backslashes, L'\\');
            backslashes = 0;
            cmd.push_back(c);
        }
    }
    cmd.append(backslashes * 2, L'\\');
    cmd.push_back(L'"');
}

static std::wstring ModulePath() {
    wchar_t buffer[MAX_PATH];
    DWORD length = GetModuleFileNameW(g_hModule, buffer, MAX_PATH);
    if (length == 0 || length >= MAX_PATH) {
        return L"";
    }
    return std::wstring(buffer, length);
}

static std::wstring FlyExePath() {
    std::wstring path = ModulePath();
    if (path.empty()) {
        return L"";
    }
    size_t slash = path.find_last_of(L"\\/");
    if (slash == std::wstring::npos) {
        return L"";
    }
    return path.substr(0, slash + 1) + L"fly.exe";
}

class CExplorerCommand : public IExplorerCommand {
public:
    CExplorerCommand() : _cRef(1) { DllAddRef(); }
    ~CExplorerCommand() { DllRelease(); }

    // IUnknown
    IFACEMETHODIMP QueryInterface(REFIID riid, void** ppv) override {
        static const QITAB qit[] = {
            QITABENT(CExplorerCommand, IExplorerCommand),
            {0},
        };
        return QISearch(this, qit, riid, ppv);
    }

    IFACEMETHODIMP_(ULONG) AddRef() override {
        return InterlockedIncrement(&_cRef);
    }

    IFACEMETHODIMP_(ULONG) Release() override {
        LONG cRef = InterlockedDecrement(&_cRef);
        if (!cRef) {
            delete this;
        }
        return cRef;
    }

    // IExplorerCommand
    IFACEMETHODIMP GetTitle(IShellItemArray*, LPWSTR* ppszName) override {
        return SHStrDupW(L"Send with Fly", ppszName);
    }

    IFACEMETHODIMP GetIcon(IShellItemArray*, LPWSTR* ppszIcon) override {
        std::wstring path = ModulePath();
        if (path.empty()) {
            *ppszIcon = nullptr;
            return E_NOTIMPL;
        }
        std::wstring icon = L"\"" + path + L"\",-101";
        return SHStrDupW(icon.c_str(), ppszIcon);
    }

    IFACEMETHODIMP GetToolTip(IShellItemArray*, LPWSTR* ppszInfotip) override {
        *ppszInfotip = nullptr;
        return E_NOTIMPL;
    }

    IFACEMETHODIMP GetCanonicalName(GUID* pguidCommandName) override {
        *pguidCommandName = CLSID_FlyShellExtension;
        return S_OK;
    }

    IFACEMETHODIMP GetState(IShellItemArray* psiItemArray, BOOL, EXPCMDSTATE* pCmdState) override {
        *pCmdState = ECS_HIDDEN;
        if (!psiItemArray) {
            return S_OK;
        }
        DWORD count = 0;
        if (FAILED(psiItemArray->GetCount(&count)) || count != 1) {
            return S_OK;
        }
        IShellItem* item = nullptr;
        if (FAILED(psiItemArray->GetItemAt(0, &item)) || !item) {
            return S_OK;
        }
        PWSTR path = nullptr;
        HRESULT hr = item->GetDisplayName(SIGDN_FILESYSPATH, &path);
        item->Release();
        if (SUCCEEDED(hr) && path) {
            *pCmdState = ECS_ENABLED;
            CoTaskMemFree(path);
        }
        return S_OK;
    }

    IFACEMETHODIMP Invoke(IShellItemArray* psiItemArray, IBindCtx*) override {
        if (!psiItemArray) {
            return E_INVALIDARG;
        }
        DWORD count = 0;
        if (FAILED(psiItemArray->GetCount(&count)) || count != 1) {
            return S_OK;
        }
        IShellItem* item = nullptr;
        if (FAILED(psiItemArray->GetItemAt(0, &item)) || !item) {
            return S_OK;
        }
        PWSTR path = nullptr;
        HRESULT hr = item->GetDisplayName(SIGDN_FILESYSPATH, &path);
        item->Release();
        if (FAILED(hr) || !path) {
            return S_OK;
        }

        std::wstring exe = FlyExePath();
        if (!exe.empty()) {
            std::wstring cmd;
            AppendQuotedArg(cmd, exe);
            cmd += L" --send ";
            AppendQuotedArg(cmd, path);

            STARTUPINFOW si = {sizeof(si)};
            PROCESS_INFORMATION pi = {};
            if (CreateProcessW(
                    exe.c_str(),
                    cmd.data(),
                    nullptr,
                    nullptr,
                    FALSE,
                    0,
                    nullptr,
                    nullptr,
                    &si,
                    &pi)) {
                CloseHandle(pi.hThread);
                CloseHandle(pi.hProcess);
            }
        }
        CoTaskMemFree(path);
        return S_OK;
    }

    IFACEMETHODIMP GetFlags(EXPCMDFLAGS* pFlags) override {
        *pFlags = ECF_DEFAULT;
        return S_OK;
    }

    IFACEMETHODIMP EnumSubCommands(IEnumExplorerCommand** ppEnum) override {
        *ppEnum = nullptr;
        return E_NOTIMPL;
    }

private:
    LONG _cRef;
};

class CClassFactory : public IClassFactory {
public:
    CClassFactory() : _cRef(1) { DllAddRef(); }
    ~CClassFactory() { DllRelease(); }

    IFACEMETHODIMP QueryInterface(REFIID riid, void** ppv) override {
        static const QITAB qit[] = {
            QITABENT(CClassFactory, IClassFactory),
            {0},
        };
        return QISearch(this, qit, riid, ppv);
    }

    IFACEMETHODIMP_(ULONG) AddRef() override {
        return InterlockedIncrement(&_cRef);
    }

    IFACEMETHODIMP_(ULONG) Release() override {
        LONG cRef = InterlockedDecrement(&_cRef);
        if (!cRef) {
            delete this;
        }
        return cRef;
    }

    IFACEMETHODIMP CreateInstance(IUnknown* pUnkOuter, REFIID riid, void** ppv) override {
        if (pUnkOuter) {
            return CLASS_E_NOAGGREGATION;
        }
        CExplorerCommand* command = new (std::nothrow) CExplorerCommand();
        if (!command) {
            return E_OUTOFMEMORY;
        }
        HRESULT hr = command->QueryInterface(riid, ppv);
        command->Release();
        return hr;
    }

    IFACEMETHODIMP LockServer(BOOL fLock) override {
        if (fLock) {
            DllAddRef();
        } else {
            DllRelease();
        }
        return S_OK;
    }

private:
    LONG _cRef;
};

extern "C" HRESULT STDAPICALLTYPE DllGetClassObject(
    REFCLSID rclsid,
    REFIID riid,
    void** ppv) {
    if (!IsEqualCLSID(rclsid, CLSID_FlyShellExtension)) {
        return CLASS_E_CLASSNOTAVAILABLE;
    }
    CClassFactory* factory = new (std::nothrow) CClassFactory();
    if (!factory) {
        return E_OUTOFMEMORY;
    }
    HRESULT hr = factory->QueryInterface(riid, ppv);
    factory->Release();
    return hr;
}

extern "C" HRESULT STDAPICALLTYPE DllCanUnloadNow() {
    return g_cRef == 0 ? S_OK : S_FALSE;
}

BOOL APIENTRY DllMain(HMODULE hModule, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        g_hModule = hModule;
        DisableThreadLibraryCalls(hModule);
    }
    return TRUE;
}
