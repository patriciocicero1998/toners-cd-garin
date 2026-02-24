import { useState, useMemo, useEffect, useCallback } from "react";

// =============================================
//  URL de implementación de Apps Script
// =============================================
const API_URL = "https://script.google.com/macros/s/AKfycbx57uPKsERwd1AfF2LFOyZwsabjpwDc2Sg-vRqgL-Uc6yh8oD3Bmeb0WvS2ecacOMOPjg/exec";

// ── API helpers ───────────────────────────────
async function apiCall(params) {
  const url = new URL(API_URL);
  Object.entries(params).forEach(([k, v]) => {
    url.searchParams.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
  });
  const res = await fetch(url.toString(), { redirect: "follow" });
  return res.json();
}

const apiFetch = apiCall;
const apiPost  = (body) => apiCall(body);

// ── Constantes ────────────────────────────────
const MARCAS_SISTEMA = ["HP", "Brother", "Samsung", "Lexmark", "Canon", "Epson", "Xerox", "Ricoh", "Kyocera", "OKI"];

const MARCA_COLORS = {
  HP: "#0096D6", Brother: "#6B7280", Samsung: "#1428A0",
  Lexmark: "#E31837", Canon: "#CC0000", Epson: "#00437A",
  Xerox: "#EE3124", Ricoh: "#E8501A", Kyocera: "#E60012", OKI: "#0073A8"
};

const MARCA_COLORS_EXTRA = [
  "#7C3AED","#059669","#D97706","#DC2626","#2563EB",
  "#0891B2","#65A30D","#DB2777","#EA580C","#4F46E5"
];

const getEstado = (stock, stockMinimo) => {
  if (Number(stock) === 0) return "agotado";
  if (Number(stock) <= Number(stockMinimo)) return "bajo";
  return "optimo";
};

const ESTADO_CONFIG = {
  optimo:  { label: "Óptimo",  color: "#22c55e", bg: "#f0fdf4" },
  bajo:    { label: "Bajo",    color: "#f59e0b", bg: "#fffbeb" },
  agotado: { label: "Agotado", color: "#ef4444", bg: "#fef2f2" },
};

// ── Componentes UI ────────────────────────────

function Badge({ estado }) {
  const cfg = ESTADO_CONFIG[estado];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
      color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.color}33`
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color }} />
      {cfg.label}
    </span>
  );
}

function Spinner() {
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "60px 0", flexDirection: "column", gap: 12 }}>
      <div style={{
        width: 36, height: 36, borderRadius: "50%",
        border: "3px solid #e2e8f0", borderTopColor: "#2563eb",
        animation: "spin 0.8s linear infinite"
      }} />
      <span style={{ color: "#94a3b8", fontSize: 14 }}>Cargando datos...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}

function StatCard({ icon, label, value, color, sublabel }) {
  return (
    <div style={{
      background: "#fff", borderRadius: 16, padding: "22px 24px",
      boxShadow: "0 1px 3px rgba(0,0,0,0.07)", display: "flex",
      flexDirection: "column", gap: 10, flex: 1, minWidth: 160,
      borderTop: `3px solid ${color}`
    }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{icon}</div>
      <div>
        <div style={{ fontSize: 13, color: "#94a3b8", fontWeight: 500, marginBottom: 4 }}>{label}</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: "#1e293b", lineHeight: 1 }}>{value}</div>
        {sublabel && <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{sublabel}</div>}
      </div>
    </div>
  );
}

function DonutChart({ toners, marcaColors }) {
  const counts = {};
  toners.forEach(t => {
    if (!counts[t.marca]) counts[t.marca] = 0;
    counts[t.marca] += Number(t.stock);
  });
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total === 0) return (
    <div style={{ background: "#fff", borderRadius: 16, padding: "20px 24px", boxShadow: "0 1px 3px rgba(0,0,0,0.07)", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: 14, minHeight: 120 }}>
      Sin datos para mostrar
    </div>
  );

  const r = 60, cx = 80, cy = 80, strokeW = 18;
  const circumference = 2 * Math.PI * r;
  let cumulative = 0;

  const segments = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([marca, count]) => {
    const pct = count / total;
    const dash = pct * circumference;
    const offset = circumference - cumulative * circumference;
    cumulative += pct;
    return { marca, count, pct, dash, offset };
  });

  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: "20px 24px", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
      <div style={{ fontWeight: 700, fontSize: 15, color: "#1e293b", marginBottom: 16 }}>Distribución por Marca</div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
        <svg width={160} height={160} viewBox="0 0 160 160" style={{ flexShrink: 0 }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={strokeW} />
          {segments.map(({ marca, dash, offset }) => (
            <circle key={marca} cx={cx} cy={cy} r={r} fill="none"
              stroke={marcaColors[marca] || "#94a3b8"} strokeWidth={strokeW}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={offset} strokeLinecap="round"
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          ))}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize={22} fontWeight={700} fill="#1e293b">
            {total > 999 ? (total / 1000).toFixed(1) + "k" : total}
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize={10} fill="#94a3b8" fontWeight={500}>UNIDADES</text>
        </svg>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minWidth: 120 }}>
          {segments.map(({ marca, count, pct }) => (
            <div key={marca} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: marcaColors[marca] || "#94a3b8", flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: "#64748b", flex: 1 }}>{marca}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#1e293b" }}>{(pct * 100).toFixed(0)}%</span>
              <span style={{ fontSize: 12, color: "#94a3b8" }}>({count})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children, maxWidth = 500 }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)",
      backdropFilter: "blur(4px)", display: "flex", alignItems: "center",
      justifyContent: "center", zIndex: 1000, padding: 16
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        background: "#fff", borderRadius: 20, padding: 28,
        width: "100%", maxWidth,
        boxShadow: "0 25px 60px rgba(0,0,0,0.2)",
        maxHeight: "90vh", overflowY: "auto"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#1e293b" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#94a3b8" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function TonerForm({ initial, onSave, onCancel, loading, marcas, marcaColors, onAddMarca }) {
  const [form, setForm] = useState(initial || {
    modelo: "", marca: marcas[0] || "HP", impresoras: "", stock: 0, stockMinimo: 5, stockOptimo: 20, precio: 0
  });
  const [showAddMarca, setShowAddMarca] = useState(false);
  const [nuevaMarca, setNuevaMarca] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: 10,
    border: "1.5px solid #e2e8f0", fontSize: 14, color: "#1e293b",
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
    background: "#fff"
  };
  const labelStyle = { fontSize: 13, fontWeight: 600, color: "#64748b", marginBottom: 4, display: "block" };

  const handleAddMarca = () => {
    const m = nuevaMarca.trim();
    if (!m) return;
    onAddMarca(m);
    set("marca", m);
    setNuevaMarca("");
    setShowAddMarca(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <label style={labelStyle}>Modelo *</label>
          <input style={inputStyle} value={form.modelo} onChange={e => set("modelo", e.target.value)} placeholder="ej: CE285A" />
        </div>
        <div>
          <label style={labelStyle}>Marca *</label>
          <div style={{ display: "flex", gap: 6 }}>
            <select style={{ ...inputStyle, flex: 1 }} value={form.marca} onChange={e => set("marca", e.target.value)}>
              {marcas.map(m => <option key={m}>{m}</option>)}
            </select>
            <button
              onClick={() => setShowAddMarca(v => !v)}
              title="Agregar nueva marca"
              style={{ padding: "0 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: showAddMarca ? "#2563eb" : "#f8fafc", cursor: "pointer", fontSize: 18, color: showAddMarca ? "#fff" : "#64748b", flexShrink: 0 }}
            >+</button>
          </div>
          {showAddMarca && (
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              <input
                style={{ ...inputStyle, flex: 1 }}
                value={nuevaMarca}
                onChange={e => setNuevaMarca(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddMarca()}
                placeholder="Nombre de la marca"
                autoFocus
              />
              <button
                onClick={handleAddMarca}
                style={{ padding: "8px 14px", borderRadius: 10, border: "none", background: "#2563eb", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13, fontFamily: "inherit" }}
              >OK</button>
            </div>
          )}
        </div>
      </div>
      <div>
        <label style={labelStyle}>Impresoras compatibles</label>
        <input style={inputStyle} value={form.impresoras} onChange={e => set("impresoras", e.target.value)} placeholder="ej: HP LaserJet P1102, M1132" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <div>
          <label style={labelStyle}>Stock actual</label>
          <input style={inputStyle} type="number" min={0} value={form.stock} onChange={e => set("stock", +e.target.value)} />
        </div>
        <div>
          <label style={labelStyle}>Stock mínimo</label>
          <input style={inputStyle} type="number" min={0} value={form.stockMinimo} onChange={e => set("stockMinimo", +e.target.value)} />
        </div>
        <div>
          <label style={labelStyle}>Stock óptimo</label>
          <input style={inputStyle} type="number" min={0} value={form.stockOptimo} onChange={e => set("stockOptimo", +e.target.value)} />
        </div>
      </div>
      <div>
        <label style={labelStyle}>Precio unitario ($)</label>
        <input style={inputStyle} type="number" min={0} value={form.precio} onChange={e => set("precio", +e.target.value)} />
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <button onClick={onCancel} disabled={loading} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600, color: "#64748b", fontFamily: "inherit", fontSize: 14 }}>Cancelar</button>
        <button
          onClick={() => form.modelo && form.marca && onSave(form)}
          disabled={loading || !form.modelo}
          style={{ flex: 1, padding: "11px", borderRadius: 10, border: "none", background: loading ? "#93c5fd" : "#2563eb", cursor: loading ? "wait" : "pointer", fontWeight: 600, color: "#fff", fontFamily: "inherit", fontSize: 14 }}
        >
          {loading ? "Guardando..." : initial ? "Guardar cambios" : "Agregar toner"}
        </button>
      </div>
    </div>
  );
}

// ── App principal ─────────────────────────────

export default function App() {
  const [toners, setToners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("dashboard");
  const [filtroMarca, setFiltroMarca] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [modal, setModal] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Marcas: sistema + las que el usuario agrega
  const [marcasExtra, setMarcasExtra] = useState(() => {
    try { return JSON.parse(localStorage.getItem("marcasExtra") || "[]"); } catch { return []; }
  });
  const marcas = useMemo(() => [...MARCAS_SISTEMA, ...marcasExtra.filter(m => !MARCAS_SISTEMA.includes(m))], [marcasExtra]);
  const marcaColors = useMemo(() => {
    const c = { ...MARCA_COLORS };
    marcasExtra.forEach((m, i) => { if (!c[m]) c[m] = MARCA_COLORS_EXTRA[i % MARCA_COLORS_EXTRA.length]; });
    return c;
  }, [marcasExtra]);

  const handleAddMarca = (nombre) => {
    const updated = [...marcasExtra, nombre].filter((v, i, a) => a.indexOf(v) === i);
    setMarcasExtra(updated);
    try { localStorage.setItem("marcasExtra", JSON.stringify(updated)); } catch {}
  };

  // ── Cargar datos
  const fetchToners = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch({ action: "getAll" });
      if (res.ok) setToners(res.data);
      else setError(res.error);
    } catch (e) {
      setError("No se pudo conectar con la API. Verificá la URL de implementación.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchToners(); }, [fetchToners]);

  // ── Filtrado
  const tonersFiltrados = useMemo(() => toners.filter(t => {
    const matchMarca = filtroMarca === "Todos" || t.marca === filtroMarca;
    const q = busqueda.toLowerCase();
    const matchBusq = !q || t.modelo?.toLowerCase().includes(q) || t.marca?.toLowerCase().includes(q) || t.impresoras?.toLowerCase().includes(q);
    return matchMarca && matchBusq;
  }), [toners, filtroMarca, busqueda]);

  const alertas = toners.filter(t => getEstado(t.stock, t.stockMinimo) !== "optimo")
    .sort((a, b) => (getEstado(a.stock, a.stockMinimo) === "agotado" ? -1 : 1));

  const totalStock = toners.reduce((s, t) => s + Number(t.stock), 0);
  const bajoStock = alertas.length;
  const marcasActivas = [...new Set(toners.map(t => t.marca))];

  // ── Handlers
  const handleAdd = async (form) => {
    setSaving(true);
    const res = await apiPost({ action: "create", data: form });
    if (res.ok) { await fetchToners(); setModal(null); }
    else alert("Error: " + res.error);
    setSaving(false);
  };

  const handleEdit = async (form) => {
    setSaving(true);
    const res = await apiPost({ action: "update", data: { ...modal.toner, ...form } });
    if (res.ok) { await fetchToners(); setModal(null); }
    else alert("Error: " + res.error);
    setSaving(false);
  };

  const handleDelete = async () => {
    setSaving(true);
    const res = await apiPost({ action: "delete", id: modal.toner.id });
    if (res.ok) { await fetchToners(); setModal(null); }
    else alert("Error: " + res.error);
    setSaving(false);
  };

  const ajustarStock = async (id, delta) => {
    setToners(prev => prev.map(t => t.id === id ? { ...t, stock: Math.max(0, Number(t.stock) + delta) } : t));
    const res = await apiPost({ action: "adjustStock", id, delta });
    if (!res.ok) { fetchToners(); alert("Error al ajustar stock: " + res.error); }
  };

  // ── Sidebar nav items
  const navItems = [
    { id: "dashboard", icon: "📊", label: "Dashboard" },
    { id: "inventario", icon: "📦", label: "Inventario" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", width: "100vw", background: "#f1f5f9", fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: "#1e293b" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; }
        * { box-sizing: border-box; }
        @media (max-width: 768px) {
          .sidebar { transform: translateX(-100%); transition: transform .25s; position: fixed !important; }
          .sidebar.open { transform: translateX(0) !important; }
          .main-content { margin-left: 0 !important; }
          .hamburger { display: flex !important; }
        }
        .nav-btn:hover { background: #f1f5f9 !important; }
        .nav-btn.active { background: #eff6ff !important; color: #2563eb !important; }
        .toner-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important; transform: translateY(-1px); }
        .toner-card { transition: box-shadow .2s, transform .2s; }
        input:focus, select:focus { border-color: #2563eb !important; box-shadow: 0 0 0 3px #2563eb22; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
      `}</style>

      {/* SIDEBAR */}
      <aside className={`sidebar${sidebarOpen ? " open" : ""}`} style={{
        width: 240, background: "#fff", borderRight: "1px solid #e2e8f0",
        display: "flex", flexDirection: "column", position: "fixed",
        top: 0, bottom: 0, left: 0, zIndex: 200,
        boxShadow: "2px 0 8px rgba(0,0,0,0.05)"
      }}>
        {/* Logo */}
        <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 38, height: 38, background: "linear-gradient(135deg,#2563eb,#1d4ed8)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🖨️</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#1e293b", lineHeight: 1.2 }}>Panel de Control</div>
              <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>CD Garín — Toners</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: "12px 12px", flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.08em", padding: "0 8px", marginBottom: 8 }}>NAVEGACIÓN</div>
          {navItems.map(n => (
            <button key={n.id} className={`nav-btn${tab === n.id ? " active" : ""}`}
              onClick={() => { setTab(n.id); setSidebarOpen(false); }}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 10,
                padding: "10px 12px", borderRadius: 10, border: "none", cursor: "pointer",
                background: "none", fontFamily: "inherit", fontSize: 14, fontWeight: 600,
                color: tab === n.id ? "#2563eb" : "#475569", marginBottom: 4,
                textAlign: "left"
              }}>
              <span style={{ fontSize: 18, width: 24, textAlign: "center" }}>{n.icon}</span>
              {n.label}
              {n.id === "dashboard" && alertas.length > 0 && (
                <span style={{ marginLeft: "auto", background: "#ef4444", color: "#fff", borderRadius: 10, fontSize: 11, fontWeight: 700, padding: "1px 7px" }}>{alertas.length}</span>
              )}
            </button>
          ))}

          {/* Marcas activas en sidebar */}
          {marcasActivas.length > 0 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.08em", padding: "0 8px", marginTop: 16, marginBottom: 8 }}>MARCAS</div>
              {marcasActivas.map(m => (
                <button key={m} className="nav-btn"
                  onClick={() => { setTab("inventario"); setFiltroMarca(m); setSidebarOpen(false); }}
                  style={{
                    width: "100%", display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 12px", borderRadius: 10, border: "none", cursor: "pointer",
                    background: "none", fontFamily: "inherit", fontSize: 13, fontWeight: 500,
                    color: "#475569", marginBottom: 2, textAlign: "left"
                  }}>
                  <span style={{ width: 10, height: 10, borderRadius: "50%", background: marcaColors[m] || "#94a3b8", flexShrink: 0 }} />
                  {m}
                  <span style={{ marginLeft: "auto", fontSize: 12, color: "#94a3b8" }}>
                    {toners.filter(t => t.marca === m).length}
                  </span>
                </button>
              ))}
            </>
          )}
        </nav>

        {/* Refresh en sidebar */}
        <div style={{ padding: "16px 12px", borderTop: "1px solid #f1f5f9" }}>
          <button onClick={fetchToners} style={{
            width: "100%", padding: "10px", borderRadius: 10,
            border: "1.5px solid #e2e8f0", background: "#f8fafc",
            cursor: "pointer", fontFamily: "inherit", fontSize: 13,
            fontWeight: 600, color: "#64748b", display: "flex",
            alignItems: "center", justifyContent: "center", gap: 8
          }}>
            🔄 Actualizar datos
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
          zIndex: 199, display: "none"
        }} className="mobile-overlay" />
      )}

      {/* MAIN CONTENT */}
      <div className="main-content" style={{ marginLeft: 240, flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* Top bar */}
        <header style={{
          background: "#fff", borderBottom: "1px solid #e2e8f0",
          padding: "0 24px", height: 60, display: "flex",
          alignItems: "center", justifyContent: "space-between",
          position: "sticky", top: 0, zIndex: 100,
          boxShadow: "0 1px 0 #f1f5f9"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Hamburger mobile */}
            <button onClick={() => setSidebarOpen(v => !v)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b", display: "none" }} className="hamburger">☰</button>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: "#1e293b" }}>
                {tab === "dashboard" ? "Dashboard" : "Inventario de Toners"}
              </div>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>
                {tab === "dashboard" ? `${toners.length} modelos registrados` : `${tonersFiltrados.length} resultados`}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {alertas.length > 0 && (
              <button onClick={() => setTab("dashboard")} style={{
                position: "relative", background: "#fef2f2", border: "none",
                borderRadius: 10, width: 38, height: 38, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
              }}>
                🔔
                <span style={{ position: "absolute", top: -4, right: -4, width: 18, height: 18, background: "#ef4444", borderRadius: "50%", fontSize: 10, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>{alertas.length}</span>
              </button>
            )}
            {tab === "inventario" && (
              <button onClick={() => setModal({ type: "add" })} style={{
                padding: "8px 18px", borderRadius: 10, border: "none",
                background: "#2563eb", color: "#fff", fontWeight: 700,
                cursor: "pointer", fontSize: 14, fontFamily: "inherit",
                display: "flex", alignItems: "center", gap: 6
              }}>
                + Agregar toner
              </button>
            )}
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, padding: "28px 28px 60px" }}>

          {/* Error banner */}
          {error && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "14px 18px", marginBottom: 24, color: "#dc2626", fontSize: 14, display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ flexShrink: 0 }}>⚠️</span>
              <div>
                <strong>Error de conexión:</strong> {error}
                <div style={{ fontSize: 12, marginTop: 4, color: "#94a3b8" }}>Verificá que la URL del Apps Script sea correcta y que la implementación esté activa.</div>
              </div>
            </div>
          )}

          {/* ===== DASHBOARD ===== */}
          {tab === "dashboard" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {loading ? <Spinner /> : (
                <>
                  {/* Stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
                    <StatCard icon="📦" label="Total en Stock" value={totalStock.toLocaleString()} color="#2563eb" sublabel={`${toners.length} modelos`} />
                    <StatCard icon="⚠️" label="Bajo / Agotado" value={bajoStock} color="#ef4444" sublabel={bajoStock === 0 ? "Sin alertas" : `${alertas.filter(a => getEstado(a.stock, a.stockMinimo) === "agotado").length} agotados`} />
                    <StatCard icon="✅" label="Modelos OK" value={toners.length - bajoStock} color="#22c55e" sublabel="Nivel óptimo" />
                    <StatCard icon="🏷️" label="Marcas activas" value={marcasActivas.length} color="#8b5cf6" sublabel="En inventario" />
                  </div>

                  {/* Charts + alertas */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                    <DonutChart toners={toners} marcaColors={marcaColors} />

                    {/* Alertas críticas */}
                    <div style={{ background: "#fff", borderRadius: 16, padding: "20px 24px", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>Alertas Críticas</div>
                        {alertas.length > 0 && <button onClick={() => setTab("inventario")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#2563eb", fontWeight: 600, fontFamily: "inherit" }}>Ver todas →</button>}
                      </div>
                      {alertas.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "24px 0", color: "#94a3b8", fontSize: 14 }}>✅ Sin alertas — todos los toners en nivel óptimo</div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 280, overflowY: "auto" }}>
                          {alertas.slice(0, 6).map(t => {
                            const est = getEstado(t.stock, t.stockMinimo);
                            return (
                              <div key={t.id} style={{
                                display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                                borderRadius: 10, background: est === "agotado" ? "#fef2f2" : "#fffbeb",
                                border: `1px solid ${est === "agotado" ? "#fecaca" : "#fde68a"}`
                              }}>
                                <span style={{ fontSize: 16 }}>{est === "agotado" ? "🔴" : "🟡"}</span>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.marca} {t.modelo}</div>
                                  <div style={{ fontSize: 12, color: "#94a3b8" }}>Stock: {t.stock} / mín {t.stockMinimo}</div>
                                </div>
                                <button onClick={() => { setModal({ type: "edit", toner: t }); setTab("inventario"); }} style={{
                                  padding: "5px 12px", borderRadius: 8, border: "none", cursor: "pointer",
                                  background: est === "agotado" ? "#ef4444" : "#f59e0b",
                                  color: "#fff", fontWeight: 600, fontSize: 11, fontFamily: "inherit", flexShrink: 0
                                }}>Reponer</button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Resumen por marca */}
                  {marcasActivas.length > 0 && (
                    <div style={{ background: "#fff", borderRadius: 16, padding: "20px 24px", boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>Resumen por Marca</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
                        {marcasActivas.map(m => {
                          const mToners = toners.filter(t => t.marca === m);
                          const mStock = mToners.reduce((s, t) => s + Number(t.stock), 0);
                          const mAlertas = mToners.filter(t => getEstado(t.stock, t.stockMinimo) !== "optimo").length;
                          return (
                            <div key={m} onClick={() => { setTab("inventario"); setFiltroMarca(m); }}
                              style={{ padding: "14px 16px", borderRadius: 12, border: `2px solid ${marcaColors[m] || "#e2e8f0"}22`, background: `${marcaColors[m] || "#94a3b8"}08`, cursor: "pointer", transition: "all .2s" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                                <span style={{ width: 10, height: 10, borderRadius: "50%", background: marcaColors[m] || "#94a3b8" }} />
                                <span style={{ fontWeight: 700, fontSize: 13 }}>{m}</span>
                              </div>
                              <div style={{ fontSize: 22, fontWeight: 800, color: marcaColors[m] || "#64748b" }}>{mStock}</div>
                              <div style={{ fontSize: 11, color: "#94a3b8" }}>{mToners.length} modelos{mAlertas > 0 ? ` · ${mAlertas} alertas` : ""}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ===== INVENTARIO ===== */}
          {tab === "inventario" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Filtros */}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
                  <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}>🔍</span>
                  <input value={busqueda} onChange={e => setBusqueda(e.target.value)}
                    placeholder="Buscar modelo, marca o impresora..."
                    style={{ width: "100%", padding: "11px 12px 11px 40px", borderRadius: 12, border: "1.5px solid #e2e8f0", fontSize: 14, background: "#fff", outline: "none", fontFamily: "inherit" }}
                  />
                </div>
              </div>

              {/* Filtros marca */}
              <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, flexWrap: "wrap" }}>
                {["Todos", ...marcasActivas].map(m => (
                  <button key={m} onClick={() => setFiltroMarca(m)} style={{
                    padding: "6px 16px", borderRadius: 20, border: "none", cursor: "pointer", whiteSpace: "nowrap",
                    fontFamily: "inherit", fontSize: 13, fontWeight: 600,
                    background: filtroMarca === m ? "#2563eb" : "#fff",
                    color: filtroMarca === m ? "#fff" : "#64748b",
                    boxShadow: filtroMarca === m ? "none" : "0 1px 3px rgba(0,0,0,0.07)"
                  }}>{m}</button>
                ))}
              </div>

              {loading ? <Spinner /> : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 14 }}>
                  {tonersFiltrados.length === 0 && (
                    <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "48px 0", color: "#94a3b8" }}>
                      {toners.length === 0 ? "No hay toners cargados. ¡Agregá el primero con el botón + Agregar toner!" : "No se encontraron resultados."}
                    </div>
                  )}
                  {tonersFiltrados.map(t => {
                    const est = getEstado(t.stock, t.stockMinimo);
                    const pct = Math.min(100, (Number(t.stock) / Number(t.stockOptimo)) * 100) || 0;
                    return (
                      <div key={t.id} className="toner-card" style={{
                        background: "#fff", borderRadius: 16, padding: "18px 20px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.07)",
                        borderLeft: `4px solid ${ESTADO_CONFIG[est].color}`
                      }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 10, background: `${marcaColors[t.marca] || "#94a3b8"}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>🖨️</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                              <div>
                                <span style={{ fontWeight: 700, fontSize: 16 }}>{t.modelo}</span>
                                <span style={{ marginLeft: 8, fontSize: 11, color: "#fff", background: marcaColors[t.marca] || "#94a3b8", padding: "2px 8px", borderRadius: 6, fontWeight: 700 }}>{t.marca}</span>
                              </div>
                              <Badge estado={est} />
                            </div>
                            {t.impresoras && <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>{t.impresoras}</div>}
                            <div style={{ marginTop: 12 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                                <span style={{ color: "#64748b", fontWeight: 600 }}>{t.stock} unidades</span>
                                <span style={{ color: "#94a3b8" }}>mín {t.stockMinimo} / ópt {t.stockOptimo}</span>
                              </div>
                              <div style={{ height: 6, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" }}>
                                <div style={{ height: "100%", width: `${pct}%`, background: ESTADO_CONFIG[est].color, borderRadius: 3, transition: "width .4s" }} />
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#f8fafc", borderRadius: 8, padding: "4px 12px", border: "1px solid #e2e8f0" }}>
                                <button onClick={() => ajustarStock(t.id, -1)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#ef4444", lineHeight: 1, padding: 0, fontWeight: 700 }}>−</button>
                                <span style={{ fontSize: 14, fontWeight: 700, minWidth: 28, textAlign: "center" }}>{t.stock}</span>
                                <button onClick={() => ajustarStock(t.id, 1)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#22c55e", lineHeight: 1, padding: 0, fontWeight: 700 }}>+</button>
                              </div>
                              <button onClick={() => setModal({ type: "edit", toner: t })} style={{ padding: "5px 14px", borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#64748b", fontFamily: "inherit" }}>✏️ Editar</button>
                              <button onClick={() => setModal({ type: "delete", toner: t })} style={{ padding: "5px 14px", borderRadius: 8, border: "1.5px solid #fecaca", background: "#fef2f2", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#ef4444", fontFamily: "inherit" }}>🗑️</button>
                              {t.precio > 0 && <span style={{ marginLeft: "auto", fontSize: 13, fontWeight: 600, color: "#64748b" }}>${Number(t.precio).toLocaleString()}</span>}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modales */}
      {modal?.type === "add" && (
        <Modal title="Agregar nuevo toner" onClose={() => setModal(null)}>
          <TonerForm onSave={handleAdd} onCancel={() => setModal(null)} loading={saving} marcas={marcas} marcaColors={marcaColors} onAddMarca={handleAddMarca} />
        </Modal>
      )}
      {modal?.type === "edit" && (
        <Modal title="Editar toner" onClose={() => setModal(null)}>
          <TonerForm initial={modal.toner} onSave={handleEdit} onCancel={() => setModal(null)} loading={saving} marcas={marcas} marcaColors={marcaColors} onAddMarca={handleAddMarca} />
        </Modal>
      )}
      {modal?.type === "delete" && (
        <Modal title="Eliminar toner" onClose={() => setModal(null)} maxWidth={400}>
          <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
            <div style={{ fontSize: 44, marginBottom: 12 }}>🗑️</div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>¿Eliminar {modal.toner.marca} {modal.toner.modelo}?</div>
            <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 24 }}>Esta acción no se puede deshacer.</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: 600, color: "#64748b", fontFamily: "inherit", fontSize: 14 }}>Cancelar</button>
              <button onClick={handleDelete} disabled={saving} style={{ flex: 1, padding: "11px", borderRadius: 10, border: "none", background: "#ef4444", cursor: "pointer", fontWeight: 600, color: "#fff", fontFamily: "inherit", fontSize: 14 }}>
                {saving ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}