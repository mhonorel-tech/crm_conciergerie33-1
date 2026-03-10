import { useState, useMemo, useEffect } from "react";

const STATUTS = [
  { id: "prospect", label: "Prospect", color: "#94a3b8", bg: "#1e293b" },
  { id: "contact", label: "Contacté", color: "#38bdf8", bg: "#0c2a3e" },
  { id: "negociation", label: "Négociation", color: "#f59e0b", bg: "#2d1f00" },
  { id: "gagne", label: "Gagné", color: "#4ade80", bg: "#052e16" },
  { id: "perdu", label: "Perdu", color: "#f87171", bg: "#2d0b0b" },
];

const SECTEURS = ["Tech", "Finance", "Santé", "Retail", "Industrie", "Services", "Autre"];

const emptyClient = {
  id: null, nom: "", prenom: "", email: "", telephone: "", entreprise: "",
  secteur: "Autre", statut: "prospect", valeur: "", notes: "",
  relances: [], dateCreation: "", dateModif: ""
};

function Badge({ statut }) {
  const s = STATUTS.find(x => x.id === statut) || STATUTS[0];
  return (
    <span style={{
      background: s.bg, color: s.color, border: `1px solid ${s.color}40`,
      padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, letterSpacing: 1
    }}>{s.label}</span>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12,
      padding: "20px 24px", flex: 1, minWidth: 140
    }}>
      <div style={{ color: "#475569", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
      <div style={{ color: accent || "#f1f5f9", fontSize: 28, fontWeight: 800, fontFamily: "'DM Mono', monospace" }}>{value}</div>
      {sub && <div style={{ color: "#475569", fontSize: 12, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function RelanceForm({ onAdd }) {
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
      <input type="date" value={date} onChange={e => setDate(e.target.value)}
        style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, color: "#94a3b8", padding: "6px 10px", fontSize: 12, flex: "0 0 auto" }} />
      <input placeholder="Objet de la relance…" value={note} onChange={e => setNote(e.target.value)}
        style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0", padding: "6px 12px", fontSize: 12, flex: 1 }} />
      <button onClick={() => { if (date && note) { onAdd({ date, note, fait: false, id: Date.now() }); setDate(""); setNote(""); } }}
        style={{ background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, padding: "6px 14px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>+</button>
    </div>
  );
}

export default function CRM() {
  const defaultClients = [
    { id: 1, nom: "Dupont", prenom: "Marie", email: "marie.dupont@acme.fr", telephone: "06 11 22 33 44", entreprise: "ACME Corp", secteur: "Tech", statut: "negociation", valeur: "12000", notes: "Intéressée par l'offre premium.", relances: [{ id: 1, date: "2026-03-15", note: "Suivi offre", fait: false }], dateCreation: "2026-01-10", dateModif: "2026-03-10" },
    { id: 2, nom: "Martin", prenom: "Lucas", email: "l.martin@finserv.com", telephone: "07 55 66 77 88", entreprise: "FinServ", secteur: "Finance", statut: "gagne", valeur: "8500", notes: "Contrat signé en février.", relances: [], dateCreation: "2026-01-20", dateModif: "2026-02-28" },
    { id: 3, nom: "Bernard", prenom: "Claire", email: "c.bernard@healthplus.fr", telephone: "06 99 88 77 66", entreprise: "HealthPlus", secteur: "Santé", statut: "prospect", valeur: "5000", notes: "", relances: [], dateCreation: "2026-03-01", dateModif: "2026-03-01" },
  ];
  const [clients, setClients] = useState(() => {
    try {
      const saved = localStorage.getItem("orbit-crm-clients");
      return saved ? JSON.parse(saved) : defaultClients;
    } catch { return defaultClients; }
  });

  // Sauvegarde automatique à chaque modification
  useEffect(() => {
    localStorage.setItem("orbit-crm-clients", JSON.stringify(clients));
  }, [clients]);

  const [view, setView] = useState("liste"); // liste | fiche | stats | kanban
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyClient);
  const [editMode, setEditMode] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState("tous");
  const [sortBy, setSortBy] = useState("dateCreation");

  const now = () => new Date().toISOString().split("T")[0];

  const filteredClients = useMemo(() => {
    return clients
      .filter(c => filterStatut === "tous" || c.statut === filterStatut)
      .filter(c => {
        const q = search.toLowerCase();
        return !q || [c.nom, c.prenom, c.email, c.entreprise].some(v => v.toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (sortBy === "valeur") return (parseFloat(b.valeur) || 0) - (parseFloat(a.valeur) || 0);
        if (sortBy === "nom") return a.nom.localeCompare(b.nom);
        return b.dateCreation.localeCompare(a.dateCreation);
      });
  }, [clients, search, filterStatut, sortBy]);

  const stats = useMemo(() => {
    const total = clients.length;
    const gagnes = clients.filter(c => c.statut === "gagne");
    const ca = gagnes.reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0);
    const pipeline = clients.filter(c => ["contact", "negociation"].includes(c.statut))
      .reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0);
    const relancesAFaire = clients.flatMap(c => c.relances).filter(r => !r.fait && r.date >= now()).length;
    const tauxConv = total > 0 ? Math.round((gagnes.length / total) * 100) : 0;
    const byStat = STATUTS.map(s => ({ ...s, count: clients.filter(c => c.statut === s.id).length }));
    return { total, ca, pipeline, relancesAFaire, tauxConv, byStat };
  }, [clients]);

  const openNew = () => { setForm({ ...emptyClient, id: Date.now(), dateCreation: now(), dateModif: now() }); setEditMode(true); setSelected(null); setView("fiche"); };
  const openClient = (c) => { setSelected(c); setForm({ ...c }); setEditMode(false); setView("fiche"); };
  const saveClient = () => {
    const updated = { ...form, dateModif: now() };
    if (clients.find(c => c.id === form.id)) {
      setClients(clients.map(c => c.id === form.id ? updated : c));
    } else {
      setClients([...clients, updated]);
    }
    setSelected(updated); setEditMode(false);
  };
  const deleteClient = (id) => { setClients(clients.filter(c => c.id !== id)); setView("liste"); };
  const addRelance = (relance) => {
    const updated = { ...form, relances: [...form.relances, relance], dateModif: now() };
    setForm(updated);
    if (!editMode) { setClients(clients.map(c => c.id === form.id ? updated : c)); setSelected(updated); }
  };
  const toggleRelance = (rid) => {
    const updated = { ...form, relances: form.relances.map(r => r.id === rid ? { ...r, fait: !r.fait } : r), dateModif: now() };
    setForm(updated);
    setClients(clients.map(c => c.id === form.id ? updated : c));
    setSelected(updated);
  };

  const input = (field, label, type = "text", opts = {}) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ color: "#475569", fontSize: 11, letterSpacing: 1, textTransform: "uppercase" }}>{label}</label>
      {type === "select" ? (
        <select value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} disabled={!editMode}
          style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0", padding: "8px 12px", fontSize: 14 }}>
          {opts.options?.map(o => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
        </select>
      ) : type === "textarea" ? (
        <textarea value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} disabled={!editMode}
          rows={3} style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0", padding: "8px 12px", fontSize: 14, resize: "vertical", fontFamily: "inherit" }} />
      ) : (
        <input type={type} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} disabled={!editMode}
          style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0", padding: "8px 12px", fontSize: 14 }} />
      )}
    </div>
  );

  const navBtn = (id, icon, label) => (
    <button onClick={() => setView(id)} style={{
      background: view === id ? "#1e293b" : "transparent",
      border: view === id ? "1px solid #334155" : "1px solid transparent",
      color: view === id ? "#f1f5f9" : "#64748b",
      borderRadius: 10, padding: "8px 18px", cursor: "pointer", fontSize: 13, fontWeight: 600,
      display: "flex", alignItems: "center", gap: 6
    }}>{icon} {label}</button>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#020817", color: "#e2e8f0", fontFamily: "'Inter', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ borderBottom: "1px solid #1e293b", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>◈</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: -0.5 }}>Orbit CRM</div>
            <div style={{ color: "#475569", fontSize: 11 }}>{clients.length} client{clients.length > 1 ? "s" : ""}</div>
          </div>
        </div>
        <nav style={{ display: "flex", gap: 4 }}>
          {navBtn("liste", "☰", "Clients")}
          {navBtn("kanban", "⊞", "Pipeline")}
          {navBtn("stats", "◎", "Statistiques")}
        </nav>
        <button onClick={openNew} style={{
          background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff",
          border: "none", borderRadius: 10, padding: "9px 20px", cursor: "pointer",
          fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 6
        }}>＋ Nouveau client</button>
      </div>

      {/* LISTE */}
      {view === "liste" && (
        <div style={{ padding: "24px 32px" }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
            <input placeholder="🔍  Rechercher…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, color: "#e2e8f0", padding: "9px 16px", fontSize: 13, flex: "1 1 200px" }} />
            <select value={filterStatut} onChange={e => setFilterStatut(e.target.value)}
              style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, color: "#94a3b8", padding: "9px 14px", fontSize: 13 }}>
              <option value="tous">Tous les statuts</option>
              {STATUTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}
              style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, color: "#94a3b8", padding: "9px 14px", fontSize: 13 }}>
              <option value="dateCreation">Plus récents</option>
              <option value="valeur">Valeur ↓</option>
              <option value="nom">Nom A-Z</option>
            </select>
          </div>
          <div style={{ border: "1px solid #1e293b", borderRadius: 14, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#0f172a", borderBottom: "1px solid #1e293b" }}>
                  {["Client", "Entreprise", "Secteur", "Statut", "Valeur (€)", "Relances", ""].map(h => (
                    <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontSize: 11, letterSpacing: 1, fontWeight: 600, textTransform: "uppercase" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredClients.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: 32, textAlign: "center", color: "#334155" }}>Aucun client trouvé</td></tr>
                )}
                {filteredClients.map((c, i) => {
                  const relancesEnCours = c.relances.filter(r => !r.fait).length;
                  return (
                    <tr key={c.id} onClick={() => openClient(c)} style={{
                      borderBottom: "1px solid #1e293b", cursor: "pointer",
                      background: i % 2 === 0 ? "transparent" : "#0a0f1a",
                      transition: "background 0.15s"
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = "#1e293b"}
                      onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? "transparent" : "#0a0f1a"}
                    >
                      <td style={{ padding: "13px 16px" }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{c.prenom} {c.nom}</div>
                        <div style={{ color: "#64748b", fontSize: 12 }}>{c.email}</div>
                      </td>
                      <td style={{ padding: "13px 16px", fontSize: 13, color: "#94a3b8" }}>{c.entreprise}</td>
                      <td style={{ padding: "13px 16px" }}>
                        <span style={{ background: "#1e293b", color: "#94a3b8", padding: "2px 8px", borderRadius: 6, fontSize: 11 }}>{c.secteur}</span>
                      </td>
                      <td style={{ padding: "13px 16px" }}><Badge statut={c.statut} /></td>
                      <td style={{ padding: "13px 16px", fontFamily: "'DM Mono', monospace", fontSize: 13, color: "#4ade80" }}>
                        {c.valeur ? Number(c.valeur).toLocaleString("fr-FR") + " €" : "—"}
                      </td>
                      <td style={{ padding: "13px 16px" }}>
                        {relancesEnCours > 0 ? (
                          <span style={{ background: "#2d1f00", color: "#f59e0b", border: "1px solid #f59e0b40", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>
                            {relancesEnCours} à faire
                          </span>
                        ) : <span style={{ color: "#334155", fontSize: 12 }}>—</span>}
                      </td>
                      <td style={{ padding: "13px 16px" }}>
                        <span style={{ color: "#3b82f6", fontSize: 18 }}>›</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FICHE CLIENT */}
      {view === "fiche" && (
        <div style={{ padding: "24px 32px", maxWidth: 900 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <button onClick={() => setView("liste")} style={{ background: "#1e293b", border: "none", color: "#94a3b8", borderRadius: 8, padding: "7px 14px", cursor: "pointer", fontSize: 13 }}>← Retour</button>
            <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>
              {form.id && clients.find(c => c.id === form.id) ? `${form.prenom} ${form.nom}` : "Nouveau client"}
            </h2>
            {!editMode && selected && <Badge statut={selected.statut} />}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {input("prenom", "Prénom")}
            {input("nom", "Nom")}
            {input("email", "Email", "email")}
            {input("telephone", "Téléphone", "tel")}
            {input("entreprise", "Entreprise")}
            {input("secteur", "Secteur", "select", { options: SECTEURS.map(s => ({ value: s, label: s })) })}
            {input("statut", "Statut", "select", { options: STATUTS.map(s => ({ value: s.id, label: s.label })) })}
            {input("valeur", "Valeur estimée (€)", "number")}
          </div>
          <div style={{ marginTop: 16 }}>{input("notes", "Notes", "textarea")}</div>

          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            {editMode ? (
              <>
                <button onClick={saveClient} style={{ background: "linear-gradient(135deg,#3b82f6,#6366f1)", color: "#fff", border: "none", borderRadius: 10, padding: "10px 24px", cursor: "pointer", fontWeight: 700, fontSize: 14 }}>💾 Enregistrer</button>
                <button onClick={() => { setEditMode(false); if (!selected) setView("liste"); }} style={{ background: "#1e293b", color: "#94a3b8", border: "1px solid #334155", borderRadius: 10, padding: "10px 20px", cursor: "pointer", fontSize: 14 }}>Annuler</button>
              </>
            ) : (
              <>
                <button onClick={() => setEditMode(true)} style={{ background: "#1e293b", color: "#e2e8f0", border: "1px solid #334155", borderRadius: 10, padding: "10px 20px", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>✏️ Modifier</button>
                <button onClick={() => deleteClient(form.id)} style={{ background: "#2d0b0b", color: "#f87171", border: "1px solid #f8717140", borderRadius: 10, padding: "10px 20px", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>🗑 Supprimer</button>
              </>
            )}
          </div>

          {/* Relances */}
          <div style={{ marginTop: 32, background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16, color: "#f1f5f9" }}>📅 Relances</div>
            {form.relances.length === 0 && <div style={{ color: "#334155", fontSize: 13 }}>Aucune relance planifiée.</div>}
            {form.relances.map(r => (
              <div key={r.id} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "8px 12px", borderRadius: 8, marginBottom: 6,
                background: r.fait ? "#0a1a12" : "#1a1205",
                border: `1px solid ${r.fait ? "#14532d" : "#44330040"}`
              }}>
                <input type="checkbox" checked={r.fait} onChange={() => toggleRelance(r.id)} style={{ cursor: "pointer", width: 16, height: 16 }} />
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: "#64748b", minWidth: 90 }}>{r.date}</span>
                <span style={{ fontSize: 13, flex: 1, color: r.fait ? "#475569" : "#cbd5e1", textDecoration: r.fait ? "line-through" : "none" }}>{r.note}</span>
                {!r.fait && r.date < now() && <span style={{ color: "#f87171", fontSize: 11, fontWeight: 600 }}>EN RETARD</span>}
                {!r.fait && form.email && (
                  <a href={`mailto:${form.email}?subject=${encodeURIComponent("Relance : " + r.note)}&body=${encodeURIComponent(
                    "Bonjour " + form.prenom + " " + form.nom + ",\n\nJe me permets de vous contacter suite à notre échange concernant : " + r.note + ".\n\nSeriez-vous disponible pour en discuter prochainement ?\n\nCordialement"
                  )}`}
                    title="Envoyer un email de relance"
                    style={{
                      background: "#0c2a3e", color: "#38bdf8", border: "1px solid #38bdf840",
                      borderRadius: 6, padding: "3px 10px", fontSize: 11, fontWeight: 600,
                      cursor: "pointer", textDecoration: "none", whiteSpace: "nowrap"
                    }}>📧 Email</a>
                )}
              </div>
            ))}
            <RelanceForm onAdd={addRelance} />
          </div>
        </div>
      )}

      {/* KANBAN */}
      {view === "kanban" && (
        <div style={{ padding: "24px 32px" }}>
          <h2 style={{ fontWeight: 800, fontSize: 20, marginBottom: 20 }}>Pipeline de vente</h2>
          <div style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 16 }}>
            {STATUTS.map(s => {
              const col = clients.filter(c => c.statut === s.id);
              const total = col.reduce((sum, c) => sum + (parseFloat(c.valeur) || 0), 0);
              return (
                <div key={s.id} style={{ minWidth: 220, flex: "0 0 220px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <Badge statut={s.id} />
                    <span style={{ color: "#475569", fontSize: 11 }}>{col.length}</span>
                  </div>
                  {total > 0 && <div style={{ color: "#4ade80", fontSize: 11, fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>{total.toLocaleString("fr-FR")} €</div>}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {col.map(c => (
                      <div key={c.id} onClick={() => openClient(c)} style={{
                        background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10,
                        padding: "12px 14px", cursor: "pointer", transition: "border-color 0.15s"
                      }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = s.color}
                        onMouseLeave={e => e.currentTarget.style.borderColor = "#1e293b"}
                      >
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{c.prenom} {c.nom}</div>
                        <div style={{ color: "#64748b", fontSize: 11, marginTop: 2 }}>{c.entreprise}</div>
                        {c.valeur && <div style={{ color: "#4ade80", fontSize: 12, fontFamily: "'DM Mono', monospace", marginTop: 6 }}>{Number(c.valeur).toLocaleString("fr-FR")} €</div>}
                      </div>
                    ))}
                    {col.length === 0 && <div style={{ color: "#1e293b", fontSize: 12, textAlign: "center", padding: 16, border: "1px dashed #1e293b", borderRadius: 10 }}>Vide</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STATS */}
      {view === "stats" && (
        <div style={{ padding: "24px 32px" }}>
          <h2 style={{ fontWeight: 800, fontSize: 20, marginBottom: 20 }}>Statistiques de vente</h2>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 24 }}>
            <StatCard label="Total clients" value={stats.total} />
            <StatCard label="CA réalisé" value={stats.ca.toLocaleString("fr-FR") + " €"} accent="#4ade80" />
            <StatCard label="Pipeline" value={stats.pipeline.toLocaleString("fr-FR") + " €"} accent="#38bdf8" />
            <StatCard label="Taux de conversion" value={stats.tauxConv + "%"} accent="#f59e0b" />
            <StatCard label="Relances à venir" value={stats.relancesAFaire} accent="#f87171" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {/* Répartition par statut */}
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: 24 }}>
              <div style={{ fontWeight: 700, marginBottom: 18, fontSize: 15 }}>Répartition par statut</div>
              {stats.byStat.map(s => (
                <div key={s.id} style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ color: s.color, fontSize: 13, fontWeight: 600 }}>{s.label}</span>
                    <span style={{ color: "#475569", fontSize: 13 }}>{s.count} / {stats.total}</span>
                  </div>
                  <div style={{ background: "#1e293b", borderRadius: 999, height: 6, overflow: "hidden" }}>
                    <div style={{
                      height: "100%", borderRadius: 999,
                      background: s.color,
                      width: stats.total > 0 ? `${(s.count / stats.total) * 100}%` : "0%",
                      transition: "width 0.5s ease"
                    }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Répartition par secteur */}
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: 24 }}>
              <div style={{ fontWeight: 700, marginBottom: 18, fontSize: 15 }}>Valeur par secteur</div>
              {(() => {
                const bySec = SECTEURS.map(sec => ({
                  sec,
                  val: clients.filter(c => c.secteur === sec).reduce((s, c) => s + (parseFloat(c.valeur) || 0), 0),
                  count: clients.filter(c => c.secteur === sec).length
                })).filter(x => x.count > 0).sort((a, b) => b.val - a.val);
                const max = Math.max(...bySec.map(x => x.val), 1);
                return bySec.map((x, i) => (
                  <div key={x.sec} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontSize: 13, color: "#94a3b8" }}>{x.sec}</span>
                      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: "#4ade80" }}>
                        {x.val > 0 ? x.val.toLocaleString("fr-FR") + " €" : x.count + " client(s)"}
                      </span>
                    </div>
                    <div style={{ background: "#1e293b", borderRadius: 999, height: 6, overflow: "hidden" }}>
                      <div style={{
                        height: "100%", borderRadius: 999,
                        background: `hsl(${(i * 47) % 360}, 70%, 55%)`,
                        width: `${(x.val / max) * 100}%`,
                        transition: "width 0.5s ease"
                      }} />
                    </div>
                  </div>
                ));
              })()}
              {clients.length === 0 && <div style={{ color: "#334155", fontSize: 13 }}>Aucune donnée.</div>}
            </div>

            {/* Relances à venir */}
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: 24, gridColumn: "1 / -1" }}>
              <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 15 }}>📅 Toutes les relances à faire</div>
              {(() => {
                const all = clients.flatMap(c => c.relances.filter(r => !r.fait).map(r => ({ ...r, client: c })));
                if (all.length === 0) return <div style={{ color: "#334155", fontSize: 13 }}>Aucune relance en attente 🎉</div>;
                return all.sort((a, b) => a.date.localeCompare(b.date)).map(r => (
                  <div key={r.id} style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "9px 14px", borderRadius: 8,
                    marginBottom: 6, background: "#1a1205", border: "1px solid #44330040"
                  }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: r.date < now() ? "#f87171" : "#f59e0b", minWidth: 90 }}>{r.date}</span>
                    <span style={{ fontSize: 13, flex: 1 }}>{r.note}</span>
                    <span style={{ cursor: "pointer", color: "#64748b", fontSize: 13, fontWeight: 600 }}
                      onClick={() => openClient(r.client)}>
                      {r.client.prenom} {r.client.nom} →
                    </span>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
