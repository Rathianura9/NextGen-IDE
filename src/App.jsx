import { useState, useEffect, useRef } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import { supabase } from "./supabase";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import Sidebar from "./components/Sidebar";
import TabBar from "./components/Tabbar";
import Editor from "./components/Editor";
import AIPanel from "./components/AiPanel";
import StatusBar from "./components/Statusbar";
import Console from "./components/Console";
import Preview from "./components/Preview";

function getLanguageFromName(filename) {
  if (filename.endsWith(".js")) return "javascript";
  if (filename.endsWith(".html")) return "html";
  if (filename.endsWith(".css")) return "css";
  if (filename.endsWith(".py")) return "python";
  return "javascript";
}

const guestDefaultFiles = [
  {
    id: "guest-1",
    name: "main.js",
    content: `// Welcome to NextGen IDE (Guest Mode)\n// Your work won't be saved after closing the browser.\n// Sign in to save your projects!\n\nfunction greet(name) {\n  return \`Hello, \${name}!\`\n}\n\nconsole.log(greet("World"))`,
  },
];

function loadGuestFiles() {
  try {
    return {
      files:
        JSON.parse(localStorage.getItem("guest_files")) || guestDefaultFiles,
      activeFileId:
        JSON.parse(localStorage.getItem("guest_activeFileId")) || "guest-1",
      openFileIds: JSON.parse(localStorage.getItem("guest_openFileIds")) || [
        "guest-1",
      ],
    };
  } catch {
    return {
      files: guestDefaultFiles,
      activeFileId: "guest-1",
      openFileIds: ["guest-1"],
    };
  }
}

function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [files, setFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [openFileIds, setOpenFileIds] = useState([]);
  const [aiPrompt, setAiPrompt] = useState(null);
  const [showAI, setShowAI] = useState(true);
  const [showConsole, setShowConsole] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [pyodide, setPyodide] = useState(null);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const saveTimeoutRef = useRef(null);

  // Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
      if (event === "SIGNED_IN") navigate("/dashboard");
      if (event === "SIGNED_OUT") {
        setIsGuest(false);
        setFiles([]);
        setCurrentProjectId(null);
        navigate("/");
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // Load files based on mode
  useEffect(() => {
    setConsoleLogs([]);
    setShowConsole(false);
    setShowPreview(false);
    setAiPrompt(null);

    if (isGuest) {
      const saved = loadGuestFiles();
      setFiles(saved.files);
      setActiveFileId(saved.activeFileId);
      setOpenFileIds(saved.openFileIds);
    } else if (user && currentProjectId) {
      loadFilesFromSupabase(currentProjectId);
    }
  }, [isGuest, user, currentProjectId]);

  // Save guest files to localStorage
  useEffect(() => {
    if (!isGuest || files.length === 0) return;
    localStorage.setItem("guest_files", JSON.stringify(files));
    localStorage.setItem("guest_activeFileId", JSON.stringify(activeFileId));
    localStorage.setItem("guest_openFileIds", JSON.stringify(openFileIds));
  }, [files, activeFileId, openFileIds, isGuest]);

  async function loadFilesFromSupabase(projectId) {
    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true });

    if (!error && data) {
      const mapped = data.map((f) => ({
        id: f.id,
        name: f.name,
        content: f.content || "",
      }));
      setFiles(mapped);
      if (mapped.length > 0) {
        // Open the file that was clicked from dashboard
        const targetId = sessionStorage.getItem("nextgen_open_file_id");
        const openId =
          targetId && mapped.find((f) => f.id === targetId)
            ? targetId
            : mapped[0].id;
        setActiveFileId(openId);
        setOpenFileIds([openId]);
        sessionStorage.removeItem("nextgen_open_file_id");
      }
    }
  }

  function handleCodeChange(newCode) {
    setFiles((prev) =>
      prev.map((f) => (f.id === activeFileId ? { ...f, content: newCode } : f)),
    );

    // Auto-save to Supabase for logged-in users
    if (user && currentProjectId && activeFileId) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(async () => {
        await supabase
          .from("files")
          .update({ content: newCode })
          .eq("id", activeFileId);
      }, 1000);
    }
  }

  function openFile(file) {
    if (!openFileIds.includes(file.id))
      setOpenFileIds((prev) => [...prev, file.id]);
    setActiveFileId(file.id);
  }

  function closeFile(fileId) {
    const newOpenIds = openFileIds.filter((id) => id !== fileId);
    setOpenFileIds(newOpenIds);
    if (activeFileId === fileId)
      setActiveFileId(newOpenIds[newOpenIds.length - 1] || null);
  }

  function createNewFile() {
    const name = prompt(
      "Enter file name (e.g. index.html, style.css, app.py):",
    );
    if (!name) return;

    if (user && currentProjectId) {
      // Logged in: create in Supabase
      const fileName = name.includes(".") ? name : name + ".js";
      supabase
        .from("files")
        .insert({
          name: fileName,
          content: "",
          project_id: currentProjectId,
          user_id: user.id,
        })
        .select()
        .single()
        .then(({ data, error }) => {
          if (!error && data) {
            const newFile = { id: data.id, name: data.name, content: "" };
            setFiles((prev) => [...prev, newFile]);
            setOpenFileIds((prev) => [...prev, newFile.id]);
            setActiveFileId(newFile.id);
          }
        });
    } else {
      // Guest: create in memory
      const newFile = {
        id: "guest-" + Date.now(),
        name: name.includes(".") ? name : name + ".js",
        content: "",
      };
      setFiles((prev) => [...prev, newFile]);
      setOpenFileIds((prev) => [...prev, newFile.id]);
      setActiveFileId(newFile.id);
    }
  }

  function deleteFile(fileId) {
    if (user && currentProjectId) {
      supabase.from("files").delete().eq("id", fileId);
    }
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
    closeFile(fileId);
  }

  function renameFile(fileId, newName) {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, name: newName } : f)),
    );

    if (user && currentProjectId) {
      supabase.from("files").update({ name: newName }).eq("id", fileId);
    }
  }

  async function loadPyodideRuntime() {
    if (pyodide) return pyodide;
    setPyodideLoading(true);
    setConsoleLogs([
      {
        type: "warn",
        text: "Loading Python runtime... (first time only, ~10 seconds)",
      },
    ]);
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js";
    document.head.appendChild(script);
    await new Promise((resolve) => (script.onload = resolve));
    const py = await window.loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.24.1/full/",
    });
    setPyodide(py);
    setPyodideLoading(false);
    return py;
  }

  function buildBundledCode(entryFile, allFiles) {
    const resolved = new Set();
    const chunks = [];
    function resolve(file) {
      if (resolved.has(file.id)) return;
      resolved.add(file.id);
      const importRegex =
        /import\s+(?:{[^}]+}|\*\s+as\s+\w+|\w+)\s+from\s+['"]([^'"]+)['"]/g;
      let match;
      while ((match = importRegex.exec(file.content)) !== null) {
        const depFile = allFiles.find(
          (f) =>
            f.name === match[1] ||
            f.name === match[1].replace("./", "") ||
            f.name === match[1] + ".js",
        );
        if (depFile) resolve(depFile);
      }
      let code = file.content
        .replace(
          /import\s+(?:{[^}]+}|\*\s+as\s+\w+|\w+)\s+from\s+['"][^'"]+['"]\s*;?/g,
          "",
        )
        .replace(/export\s+default\s+/g, "var __default__ = ")
        .replace(/export\s+const\s+/g, "const ")
        .replace(/export\s+function\s+/g, "function ")
        .replace(/export\s+class\s+/g, "class ");
      chunks.push(`// --- ${file.name} ---\n${code}`);
    }
    resolve(entryFile);
    return chunks.join("\n\n");
  }

  const activeFile = files.find((f) => f.id === activeFileId);
  const openFiles = openFileIds
    .map((id) => files.find((f) => f.id === id))
    .filter(Boolean);
  const language = getLanguageFromName(activeFile?.name || "main.js");

  async function runCode() {
    if (!activeFile) return;
    setShowPreview(false);
    setShowConsole(false);

    if (language === "html") {
      setShowPreview(true);
      return;
    }
    if (language === "css") {
      setShowPreview(true);
      return;
    }

    if (language === "javascript") {
      setConsoleLogs([]);
      setShowConsole(true);
      const logs = [];
      const customConsole = {
        log: (...args) =>
          logs.push({ type: "log", text: args.map(String).join(" ") }),
        error: (...args) =>
          logs.push({ type: "error", text: args.map(String).join(" ") }),
        warn: (...args) =>
          logs.push({ type: "warn", text: args.map(String).join(" ") }),
      };
      try {
        const externalImportRegex =
          /import\s+(?:{[^}]+}|\*\s+as\s+\w+|\w+)\s+from\s+['"]([^./][^'"]+)['"]/g;
        const externalImports = [];
        let match;
        while ((match = externalImportRegex.exec(activeFile.content)) !== null)
          externalImports.push(match[1]);

        if (externalImports.length > 0) {
          logs.push({
            type: "warn",
            text: `Loading libraries: ${externalImports.join(", ")}...`,
          });
          setConsoleLogs([...logs]);
          let transformedCode = activeFile.content;
          externalImports.forEach((pkg) => {
            transformedCode = transformedCode.replace(
              new RegExp(`from\\s+['"]${pkg}['"]`, "g"),
              `from 'https://esm.sh/${pkg}'`,
            );
          });
          files.forEach((file) => {
            if (file.id !== activeFile.id) {
              const blob = new Blob([file.content], {
                type: "application/javascript",
              });
              const url = URL.createObjectURL(blob);
              transformedCode = transformedCode.replace(
                new RegExp(`from\\s+['"]\\./${file.name}['"]`, "g"),
                `from '${url}'`,
              );
              transformedCode = transformedCode.replace(
                new RegExp(`from\\s+['"]${file.name}['"]`, "g"),
                `from '${url}'`,
              );
            }
          });
          const consoleOverride = `const __console = { log: (...a) => window.__ng_log('log',a), error: (...a) => window.__ng_log('error',a), warn: (...a) => window.__ng_log('warn',a) }; const console = __console;`;
          window.__ng_log = (type, args) => {
            logs.push({ type, text: args.map(String).join(" ") });
            setConsoleLogs([...logs]);
          };
          const blob = new Blob([consoleOverride + transformedCode], {
            type: "application/javascript",
          });
          const url = URL.createObjectURL(blob);
          try {
            await import(url);
            URL.revokeObjectURL(url);
          } catch (err) {
            logs.push({ type: "error", text: err.message });
            setConsoleLogs([...logs]);
          }
          delete window.__ng_log;
          return;
        }
        const bundled = buildBundledCode(activeFile, files);
        const fn = new Function("console", bundled);
        fn(customConsole);
      } catch (err) {
        logs.push({ type: "error", text: err.message });
      }
      setConsoleLogs([...logs]);
      return;
    }

    if (language === "python") {
      setShowConsole(true);
      setConsoleLogs([{ type: "warn", text: "Loading Python runtime..." }]);
      try {
        const py = await loadPyodideRuntime();
        const importRegex = /^\s*import\s+(\w+)|^\s*from\s+(\w+)\s+import/gm;
        const standardLibs = new Set([
          "sys",
          "os",
          "io",
          "math",
          "random",
          "time",
          "datetime",
          "json",
          "re",
          "collections",
          "itertools",
          "functools",
          "string",
          "pathlib",
          "typing",
          "abc",
          "copy",
          "enum",
        ]);
        const detectedLibs = new Set();
        let match;
        while ((match = importRegex.exec(activeFile.content)) !== null) {
          const lib = match[1] || match[2];
          if (lib && !standardLibs.has(lib)) detectedLibs.add(lib);
        }
        const packageMap = {
          sklearn: "scikit-learn",
          cv2: "opencv-python",
          PIL: "Pillow",
          bs4: "beautifulsoup4",
        };
        if (detectedLibs.size > 0) {
          setConsoleLogs([
            {
              type: "warn",
              text: `Installing: ${[...detectedLibs].join(", ")}...`,
            },
          ]);
          try {
            await py.loadPackage("micropip");
            const micropip = py.pyimport("micropip");
            for (const lib of detectedLibs) {
              try {
                const pkgName = packageMap[lib] || lib;
                await py.loadPackage(pkgName).catch(async () => {
                  await micropip.install(pkgName);
                });
                setConsoleLogs((prev) => [
                  ...prev,
                  { type: "log", text: `✓ Installed ${pkgName}` },
                ]);
              } catch {
                setConsoleLogs((prev) => [
                  ...prev,
                  { type: "warn", text: `⚠ Could not install ${lib}` },
                ]);
              }
            }
          } catch (err) {
            setConsoleLogs((prev) => [
              ...prev,
              { type: "warn", text: `Package install failed: ${err.message}` },
            ]);
          }
        }
        py.globals.set("input", (prompt) => window.prompt(prompt || "") || "");
        py.runPython(
          `import sys, io\nsys.stdout = io.StringIO()\nsys.stderr = io.StringIO()`,
        );
        const logs = [];
        try {
          await py.runPythonAsync(activeFile.content);
          const stdout = py.runPython("sys.stdout.getvalue()");
          const stderr = py.runPython("sys.stderr.getvalue()");
          if (stdout)
            stdout
              .split("\n")
              .filter((l) => l)
              .forEach((l) => logs.push({ type: "log", text: l }));
          if (stderr)
            stderr
              .split("\n")
              .filter((l) => l)
              .forEach((l) => logs.push({ type: "error", text: l }));
        } catch (err) {
          logs.push({ type: "error", text: err.message });
        }
        py.runPython(`sys.stdout = io.StringIO()\nsys.stderr = io.StringIO()`);
        setConsoleLogs((prev) => [
          ...prev.filter(
            (l) =>
              l.type === "warn" || (l.type === "log" && l.text.startsWith("✓")),
          ),
          ...(logs.length > 0
            ? logs
            : [{ type: "log", text: "Code ran successfully with no output." }]),
        ]);
      } catch (err) {
        setConsoleLogs([{ type: "error", text: err.message }]);
      }
    }
  }

  function getPreviewContent() {
    if (language === "html") return activeFile?.content || "";
    if (language === "css")
      return `<!DOCTYPE html><html><head><style>${activeFile?.content || ""}</style></head><body><h1>CSS Preview</h1><p>This is a paragraph.</p><button>A button</button><ul><li>Item 1</li><li>Item 2</li></ul></body></html>`;
    return "";
  }

  const IDELayout = (
    <div className="flex flex-col h-screen bg-[#0f1117] text-gray-200 font-mono">
      <div className="flex items-center h-9 bg-[#0a0c12] border-b border-[#1e2433] px-4 gap-2 shrink-0">
        <div className="flex gap-1.5">
          <div
            className="w-3 h-3 rounded-full bg-[#ff5f57] cursor-pointer hover:opacity-80"
            title="Close active tab"
            onClick={() => activeFileId && closeFile(activeFileId)}
          />
          <div
            className="w-3 h-3 rounded-full bg-[#ffbd2e] cursor-pointer hover:opacity-80"
            title="Toggle AI panel"
            onClick={() => setShowAI((prev) => !prev)}
          />
          <div
            className="w-3 h-3 rounded-full bg-[#28c840] cursor-pointer hover:opacity-80"
            title="Toggle console"
            onClick={() => setShowConsole((prev) => !prev)}
          />
        </div>
        <span className="text-xs text-gray-600 ml-2 font-sans">
          NextGen IDE
        </span>
        {user && (
          <button
            onClick={() =>
              navigate("/dashboard", { state: { refresh: Date.now() } })
            }
            className="text-xs font-sans text-gray-600 hover:text-blue-400 ml-4 transition-colors"
          >
            ← Dashboard
          </button>
        )}
        {!user && (
          <span className="text-xs font-sans text-yellow-600 ml-4">
            Guest Mode
          </span>
        )}
        <button
          onClick={runCode}
          disabled={pyodideLoading}
          className="ml-auto bg-[#1a365d] hover:bg-[#2c5282] disabled:opacity-50 text-blue-400 text-xs font-sans px-3 py-1 rounded transition-colors"
        >
          {pyodideLoading ? "⏳ Loading Python..." : "▶ Run"}
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          files={files}
          activeFileId={activeFileId}
          onOpenFile={openFile}
          onNewFile={createNewFile}
          onDeleteFile={deleteFile}
          onRenameFile={renameFile}
        />
        <div className="flex flex-col flex-1 overflow-hidden">
          <TabBar
            openFiles={openFiles}
            activeFileId={activeFileId}
            onSelectFile={(f) => setActiveFileId(f.id)}
            onCloseFile={closeFile}
          />
          {activeFile ? (
            <Editor
              key={activeFile.id}
              code={activeFile.content}
              onCodeChange={handleCodeChange}
              language={language}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-600 text-sm font-sans">
              No file open — create or select a file
            </div>
          )}
          {showPreview && (
            <Preview
              code={getPreviewContent()}
              onClose={() => setShowPreview(false)}
            />
          )}
          {showConsole && (
            <Console
              logs={consoleLogs}
              onClose={() => setShowConsole(false)}
              onClear={() => setConsoleLogs([])}
              onAskAI={(errorText) => {
                setShowAI(true);
                setAiPrompt(
                  `I got this error:\n\n"${errorText}"\n\nMy code:\n\n${activeFile?.content}\n\nExplain and fix.`,
                );
              }}
            />
          )}
          <StatusBar language={language} />
        </div>
        {showAI && (
          <AIPanel code={activeFile?.content || ""} externalPrompt={aiPrompt} />
        )}
      </div>
    </div>
  );

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LandingPage
            onGuest={() => {
              setIsGuest(true);
              navigate("/editor");
            }}
            onLogin={() => navigate("/auth")}
          />
        }
      />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/dashboard"
        element={
          <DashboardPage
            onOpenProject={(projectId, fileId) => {
              setCurrentProjectId(projectId);
              setIsGuest(false);
              sessionStorage.setItem("nextgen_open_file_id", fileId);
              navigate("/editor");
            }}
          />
        }
      />
      <Route path="/editor" element={IDELayout} />
    </Routes>
  );
}

export default App;
