import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";
import { useLocation } from "react-router-dom";

export default function DashboardPage({ onOpenProject }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showNewProject, setShowNewProject] = useState(false);
  const [showNewFile, setShowNewFile] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newFileName, setNewFileName] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
        return;
      }
      setUser(session.user);
      fetchProjects(session.user.id);
    });
  }, [location.state]);

  useEffect(() => {
    if (!user) return;
    fetchProjects(user.id, true);
  }, [location, user]);

  async function fetchProjects(userId, silent = false) {
    if (!silent) setLoading(true);

    // Fetch projects
    const { data: projectsData, error: projectsError } = await supabase
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (projectsError || !projectsData) {
      if (!silent) setLoading(false);
      return;
    }

    // Fetch all files for this user
    const { data: filesData, error: filesError } = await supabase
      .from("files")
      .select("*")
      .eq("user_id", userId);

    const files = filesError ? [] : filesData || [];

    // Combine projects with their files
    const combined = projectsData.map((project) => ({
      ...project,
      files: files.filter((f) => f.project_id === project.id),
    }));

    setProjects(combined);
    if (!silent) setLoading(false);
  }

  async function createProject() {
    if (!newProjectName.trim()) return;
    setCreating(true);
    const { data, error } = await supabase
      .from("projects")
      .insert({ name: newProjectName.trim(), user_id: user.id })
      .select()
      .single();
    if (!error && data) {
      setProjects((prev) => [{ ...data, files: [] }, ...prev]);
      setNewProjectName("");
      setShowNewProject(false);
    }
    setCreating(false);
  }

  async function createFile() {
    if (!newFileName.trim() || !selectedProject) return;
    setCreating(true);
    const name = newFileName.includes(".") ? newFileName : newFileName + ".js";
    const { data, error } = await supabase
      .from("files")
      .insert({
        name,
        content: "",
        project_id: selectedProject.id,
        user_id: user.id,
      })
      .select()
      .single();
    if (!error && data) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === selectedProject.id
            ? { ...p, files: [...(p.files || []), data] }
            : p,
        ),
      );
      setNewFileName("");
      setShowNewFile(false);
      // Open editor with this file
      onOpenProject(selectedProject.id, data.id);
    }
    setCreating(false);
  }

  async function deleteProject(projectId) {
    await supabase.from("projects").delete().eq("id", projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setDeleteConfirm(null);
  }

  function openEditor(project, file) {
    onOpenProject(project.id, file.id);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/");
  }

  function getFileIcon(name) {
    if (name.endsWith(".js")) return { icon: "JS", color: "#f6ad55" };
    if (name.endsWith(".py")) return { icon: "PY", color: "#68d391" };
    if (name.endsWith(".html")) return { icon: "HT", color: "#fc8181" };
    if (name.endsWith(".css")) return { icon: "CS", color: "#63b3ed" };
    return { icon: "{}", color: "#a0aec0" };
  }

  function timeAgo(date) {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#080b14",
        color: "#e2e8f0",
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500&family=Syne:wght@600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .grid-bg {
          background-image:
            linear-gradient(rgba(99,179,237,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,179,237,0.03) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        .project-card {
          background: rgba(255,255,255,0.02);
          border: 0.5px solid rgba(255,255,255,0.06);
          border-radius: 16px;
          padding: 24px;
          transition: all 0.2s ease;
        }
        .project-card:hover {
          border-color: rgba(99,179,237,0.2);
          background: rgba(99,179,237,0.03);
          transform: translateY(-2px);
        }
        .file-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 6px;
          background: rgba(255,255,255,0.03);
          border: 0.5px solid rgba(255,255,255,0.06);
          font-size: 11px;
          cursor: pointer;
          transition: all 0.15s;
        }
        .file-chip:hover {
          border-color: rgba(99,179,237,0.3);
          background: rgba(99,179,237,0.06);
        }
        .btn-primary {
          background: #63b3ed;
          color: #080b14;
          border: none;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          font-family: 'JetBrains Mono', monospace;
          letter-spacing: 0.05em;
          transition: all 0.2s;
        }
        .btn-primary:hover { opacity: 0.9; transform: translateY(-1px); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
        .btn-ghost {
          background: transparent;
          color: #a0aec0;
          border: 0.5px solid #2d3748;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 12px;
          cursor: pointer;
          font-family: 'JetBrains Mono', monospace;
          letter-spacing: 0.05em;
          transition: all 0.2s;
        }
        .btn-ghost:hover { border-color: #63b3ed; color: #e2e8f0; }
        .modal-overlay {
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.7);
          display: flex; align-items: center; justify-content: center;
          z-index: 100; backdrop-filter: blur(4px);
        }
        .modal {
          background: #0c0f1a;
          border: 0.5px solid rgba(99,179,237,0.15);
          border-radius: 16px;
          padding: 32px;
          width: 100%; max-width: 400px;
          box-shadow: 0 40px 80px rgba(0,0,0,0.5);
        }
        .dash-input {
          width: 100%;
          background: rgba(255,255,255,0.03);
          border: 0.5px solid #2d3748;
          border-radius: 8px;
          padding: 11px 14px;
          color: #e2e8f0;
          font-size: 13px;
          font-family: 'JetBrains Mono', monospace;
          outline: none;
          transition: border-color 0.2s;
          margin: 16px 0;
        }
        .dash-input:focus { border-color: #63b3ed; }
      `}</style>

      {/* Grid background */}
      <div
        className="grid-bg"
        style={{ position: "fixed", inset: 0, zIndex: 0 }}
      />

      {/* Glow */}
      <div
        style={{
          position: "fixed",
          top: "10%",
          right: "10%",
          width: 400,
          height: 400,
          background:
            "radial-gradient(circle, rgba(99,179,237,0.04) 0%, transparent 70%)",
          zIndex: 0,
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Navbar */}
        <nav
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 48px",
            borderBottom: "0.5px solid rgba(99,179,237,0.08)",
            backdropFilter: "blur(10px)",
            background: "rgba(8,11,20,0.8)",
            position: "sticky",
            top: 0,
            zIndex: 50,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              cursor: "pointer",
            }}
            onClick={() => navigate("/")}
          >
            <div
              style={{
                width: 28,
                height: 28,
                background: "#63b3ed",
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                fontWeight: 700,
                color: "#080b14",
                fontFamily: "'Syne', sans-serif",
              }}
            >
              N
            </div>
            <span
              style={{
                fontFamily: "'Syne', sans-serif",
                fontWeight: 700,
                fontSize: 15,
              }}
            >
              NextGen IDE
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ fontSize: 12, color: "#4a5568" }}>
              {user?.user_metadata?.full_name || user?.email}
            </span>
          
            <button
              onClick={handleLogout}
              className="btn-ghost"
              style={{ padding: "7px 16px" }}
            >
              Sign out
            </button>
          </div>
        </nav>

        {/* Main content */}
        <main
          style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 48px" }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              marginBottom: 48,
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <p
                style={{
                  fontSize: 11,
                  color: "#63b3ed",
                  letterSpacing: "0.15em",
                  marginBottom: 8,
                }}
              >
                DASHBOARD
              </p>
              <h1
                style={{
                  fontFamily: "'Syne', sans-serif",
                  fontSize: 36,
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.1,
                }}
              >
                Your projects
              </h1>
              <p style={{ color: "#4a5568", fontSize: 12, marginTop: 8 }}>
                {projects.length} project{projects.length !== 1 ? "s" : ""} ·
                click a file to open in editor
              </p>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                onClick={() => {
                  setSelectedProject(projects[0] || null);
                  setShowNewFile(true);
                }}
                className="btn-ghost"
              >
                + New file
              </button>
              <button
                onClick={() => setShowNewProject(true)}
                className="btn-primary"
              >
                + New project
              </button>
            </div>
          </div>

          {/* Projects grid */}
          {loading ? (
            <div
              style={{
                textAlign: "center",
                color: "#4a5568",
                padding: "80px 0",
                fontSize: 13,
              }}
            >
              Loading your projects...
            </div>
          ) : projects.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "80px 0",
                border: "0.5px dashed #2d3748",
                borderRadius: 16,
              }}
            >
              <div style={{ fontSize: 32, marginBottom: 16 }}>{"</>"}</div>
              <p style={{ color: "#4a5568", fontSize: 13, marginBottom: 24 }}>
                No projects yet. Create your first one!
              </p>
              <button
                onClick={() => setShowNewProject(true)}
                className="btn-primary"
              >
                Create project
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: 16,
              }}
            >
              {projects.map((project) => (
                <div key={project.id} className="project-card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      marginBottom: 16,
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          fontFamily: "'Syne', sans-serif",
                          fontSize: 16,
                          fontWeight: 700,
                          letterSpacing: "-0.02em",
                          marginBottom: 4,
                        }}
                      >
                        {project.name}
                      </h3>
                      <span style={{ fontSize: 11, color: "#4a5568" }}>
                        {timeAgo(project.created_at)}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProject(project);
                          setShowNewFile(true);
                        }}
                        style={{
                          background: "transparent",
                          border: "0.5px solid #2d3748",
                          color: "#4a5568",
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontSize: 11,
                          cursor: "pointer",
                          fontFamily: "inherit",
                          transition: "all 0.15s",
                        }}
                        onMouseOver={(e) => {
                          e.target.style.borderColor = "#63b3ed";
                          e.target.style.color = "#63b3ed";
                        }}
                        onMouseOut={(e) => {
                          e.target.style.borderColor = "#2d3748";
                          e.target.style.color = "#4a5568";
                        }}
                      >
                        + file
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirm(project.id);
                        }}
                        style={{
                          background: "transparent",
                          border: "0.5px solid #2d3748",
                          color: "#4a5568",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          cursor: "pointer",
                          fontFamily: "inherit",
                          transition: "all 0.15s",
                        }}
                        onMouseOver={(e) => {
                          e.target.style.borderColor = "#fc8181";
                          e.target.style.color = "#fc8181";
                        }}
                        onMouseOut={(e) => {
                          e.target.style.borderColor = "#2d3748";
                          e.target.style.color = "#4a5568";
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Files */}
                  {project.files && project.files.length > 0 ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {project.files.map((file) => {
                        const { icon, color } = getFileIcon(file.name);
                        return (
                          <div
                            key={file.id}
                            className="file-chip"
                            onClick={() => openEditor(project, file)}
                          >
                            <span
                              style={{
                                fontSize: 9,
                                fontWeight: 700,
                                color,
                                background: `${color}15`,
                                padding: "1px 4px",
                                borderRadius: 3,
                              }}
                            >
                              {icon}
                            </span>
                            <span style={{ color: "#a0aec0" }}>
                              {file.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        fontSize: 12,
                        color: "#2d3748",
                        border: "0.5px dashed #1e2433",
                        borderRadius: 8,
                        padding: "12px",
                        textAlign: "center",
                      }}
                    >
                      No files yet — click "+ file" to add one
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* New Project Modal */}
      {showNewProject && (
        <div className="modal-overlay" onClick={() => setShowNewProject(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "-0.02em",
              }}
            >
              New project
            </h2>
            <p style={{ color: "#4a5568", fontSize: 12, marginTop: 6 }}>
              Creates a folder to organize your files
            </p>
            <input
              className="dash-input"
              placeholder="Project name (e.g. My Web App)"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createProject()}
              autoFocus
            />
            <div
              style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}
            >
              <button
                onClick={() => setShowNewProject(false)}
                className="btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={createProject}
                disabled={creating || !newProjectName.trim()}
                className="btn-primary"
              >
                {creating ? "Creating..." : "Create project"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New File Modal */}
      {showNewFile && (
        <div className="modal-overlay" onClick={() => setShowNewFile(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "-0.02em",
              }}
            >
              New file
            </h2>
            <p style={{ color: "#4a5568", fontSize: 12, marginTop: 6 }}>
              {selectedProject
                ? `Adding to "${selectedProject.name}"`
                : "Select a project first"}
            </p>
            {projects.length > 0 && (
              <select
                value={selectedProject?.id || ""}
                onChange={(e) =>
                  setSelectedProject(
                    projects.find((p) => p.id === e.target.value),
                  )
                }
                style={{
                  width: "100%",
                  background: "rgba(255,255,255,0.03)",
                  border: "0.5px solid #2d3748",
                  borderRadius: 8,
                  padding: "11px 14px",
                  color: "#e2e8f0",
                  fontSize: 12,
                  fontFamily: "inherit",
                  outline: "none",
                  marginTop: 16,
                }}
              >
                {projects.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    style={{ background: "#0c0f1a" }}
                  >
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <input
              className="dash-input"
              placeholder="File name (e.g. main.js, app.py)"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createFile()}
              autoFocus
            />
            <div
              style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}
            >
              <button
                onClick={() => setShowNewFile(false)}
                className="btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={createFile}
                disabled={creating || !newFileName.trim() || !selectedProject}
                className="btn-primary"
              >
                {creating ? "Creating..." : "Create & open"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "-0.02em",
              }}
            >
              Delete project?
            </h2>
            <p
              style={{
                color: "#4a5568",
                fontSize: 12,
                marginTop: 8,
                lineHeight: 1.7,
              }}
            >
              This will permanently delete the project and all its files. This
              cannot be undone.
            </p>
            <div
              style={{
                display: "flex",
                gap: 10,
                justifyContent: "flex-end",
                marginTop: 24,
              }}
            >
              <button
                onClick={() => setDeleteConfirm(null)}
                className="btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteProject(deleteConfirm)}
                style={{
                  background: "#fc8181",
                  color: "#080b14",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
