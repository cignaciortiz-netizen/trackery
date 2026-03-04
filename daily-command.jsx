import { useState, useRef, useEffect } from "react";

const DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const DAY_FULL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function getTodayIndex() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}
function getWeekKey() {
  const now = new Date();
  const year = now.getFullYear();
  const week = Math.ceil(((now - new Date(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-W${week}`;
}
function getMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-M${now.getMonth() + 1}`;
}
function getYearKey() {
  return `${new Date().getFullYear()}`;
}

// Schedule types:
// { type: "daily" }
// { type: "days", days: [0,1,2,3,4,5,6] }  (0=Lun … 6=Dom)
function isScheduledToday(habit, todayIdx) {
  const s = habit.schedule;
  if (!s || s.type === "daily") return true;
  if (s.type === "days") return (s.days || []).includes(todayIdx);
  return true;
}

function scheduleLabel(schedule) {
  if (!schedule || schedule.type === "daily") return "diario";
  if (schedule.type === "days") {
    if (!schedule.days || schedule.days.length === 0) return "ningún día";
    if (schedule.days.length === 7) return "diario";
    return schedule.days.map(d => DAYS[d]).join(" · ");
  }
  return "";
}

const initialBlocks = [
  {
    id: "business", name: "Negocios", color: "#e05c3a",
    habits: [
      { id: 1, name: "Tris Notion | Desarrollo", mins: 25, schedule: { type: "daily" } },
      { id: 2, name: "Estudio Curso", mins: 50, schedule: { type: "days", days: [0, 1, 2, 3, 4] } },
      { id: 3, name: "Enviar CV", mins: 25, schedule: { type: "days", days: [0, 2, 4] } },
    ],
  },
  {
    id: "music", name: "Musical", color: "#c9963a",
    habits: [
      { id: 4, name: "Cazar Fans WA", mins: 25, schedule: { type: "daily" } },
      { id: 5, name: "Proyecto Musical", mins: 75, schedule: { type: "days", days: [1, 3, 5] } },
    ],
  },
  {
    id: "personal", name: "Personal", color: "#5a8fd4",
    habits: [
      { id: 6, name: "F Max 1", mins: 25, schedule: { type: "days", days: [6] } },
      { id: 7, name: "Journaling", mins: 15, schedule: { type: "daily" } },
      { id: 8, name: "Gimnasio", mins: 60, schedule: { type: "days", days: [0, 2, 4] } },
    ],
  },
];

// ── Inline Timer ──────────────────────────────────────────────────────────────
function HabitTimer({ habitId, defaultMins, color, onUpdateMins }) {
  const [totalSecs, setTotalSecs] = useState(defaultMins * 60);
  const [running, setRunning] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(String(defaultMins));
  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { if (!running) setTotalSecs(defaultMins * 60); }, [defaultMins]);
  useEffect(() => {
    if (running) {
      ref.current = setInterval(() => setTotalSecs(s => {
        if (s <= 1) { clearInterval(ref.current); setRunning(false); return 0; }
        return s - 1;
      }), 1000);
    } else clearInterval(ref.current);
    return () => clearInterval(ref.current);
  }, [running]);
  useEffect(() => { if (editing && inputRef.current) inputRef.current.select(); }, [editing]);

  const initialSecs = defaultMins * 60;
  const pct = initialSecs > 0 ? 1 - totalSecs / initialSecs : 0;
  const displayMins = String(Math.floor(totalSecs / 60)).padStart(2, "0");
  const displaySecs = String(totalSecs % 60).padStart(2, "0");
  const isDone = totalSecs === 0;
  const r = 9, circ = 2 * Math.PI * r;

  const commitEdit = () => {
    const parsed = parseInt(editVal, 10);
    const val = isNaN(parsed) || parsed < 1 ? 1 : parsed > 999 ? 999 : parsed;
    onUpdateMins(val); setTotalSecs(val * 60); setRunning(false);
    setEditing(false); setEditVal(String(val));
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
      <div style={{ position: "relative", width: 24, height: 24, flexShrink: 0 }}>
        <svg width={24} height={24} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={12} cy={12} r={r} fill="none" stroke="#1a1a1a" strokeWidth={1.5} />
          <circle cx={12} cy={12} r={r} fill="none"
            stroke={isDone ? "#4caf50" : color} strokeWidth={1.5}
            strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
            strokeLinecap="round"
            style={{ transition: running ? "stroke-dashoffset 1s linear" : "stroke-dashoffset 0.3s ease" }} />
        </svg>
      </div>

      {editing ? (
        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <input ref={inputRef} value={editVal}
            onChange={e => setEditVal(e.target.value.replace(/\D/, ""))}
            onKeyDown={e => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setEditing(false); }}
            onBlur={commitEdit}
            style={{
              width: 36, background: "#1a1a1a", border: `1px solid ${color}44`,
              color, fontFamily: "'DM Mono', monospace", fontSize: 11,
              padding: "2px 5px", borderRadius: 4, outline: "none", textAlign: "center", letterSpacing: 1,
            }} />
          <span style={{ fontSize: 9, color: "#2a2a2a" }}>min</span>
        </div>
      ) : (
        <div onClick={() => { if (!running) { setEditing(true); setEditVal(String(defaultMins)); } }}
          style={{
            fontFamily: "'DM Mono', monospace", fontSize: 11,
            color: isDone ? "#4caf50" : running ? "#ccc" : "#3a3a3a",
            letterSpacing: 1, cursor: running ? "default" : "pointer",
            minWidth: 38, textAlign: "center", transition: "color 0.2s", userSelect: "none",
          }}
        >{running || pct > 0 ? `${displayMins}:${displaySecs}` : `${String(defaultMins).padStart(2, "0")}:00`}</div>
      )}

      <button onClick={() => { if (!isDone) setRunning(r => !r); }} style={{
        width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
        background: running ? color + "22" : isDone ? "#1a3a1a" : color + "0f",
        border: `1px solid ${isDone ? "#2d6e2d" : running ? color + "88" : color + "22"}`,
        color: isDone ? "#4caf50" : color,
        cursor: isDone ? "default" : "pointer", fontSize: 7,
        display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s",
      }}>{isDone ? "✓" : running ? "▐▐" : "▶"}</button>

      {(running || (pct > 0 && !isDone)) && (
        <button onClick={() => { setTotalSecs(defaultMins * 60); setRunning(false); }} style={{
          background: "none", border: "none", color: "#282828", cursor: "pointer",
          fontSize: 11, padding: "0 1px", transition: "color 0.15s", lineHeight: 1,
        }}
          onMouseEnter={e => e.target.style.color = "#555"}
          onMouseLeave={e => e.target.style.color = "#282828"}
        >↺</button>
      )}
    </div>
  );
}

// ── Schedule Editor (used in Config) ─────────────────────────────────────────
function ScheduleEditor({ schedule, onChange }) {
  const s = schedule || { type: "daily" };

  const toggleDay = (d) => {
    const current = s.days || [];
    const next = current.includes(d) ? current.filter(x => x !== d) : [...current, d].sort((a, b) => a - b);
    onChange({ type: "days", days: next });
  };

  return (
    <div style={{ padding: "10px 0 6px", borderTop: "1px solid #131313" }}>
      {/* Toggle: todos / específicos */}
      <div style={{ display: "flex", gap: 4, marginBottom: 10 }}>
        {[["daily", "Todos los días"], ["days", "Días específicos"]].map(([key, label]) => (
          <button key={key}
            onClick={() => onChange(key === "days" ? { type: "days", days: s.days || [0,1,2,3,4] } : { type: "daily" })}
            style={{
              background: s.type === key ? "#1e1e1e" : "none",
              border: `1px solid ${s.type === key ? "#2e2e2e" : "#181818"}`,
              color: s.type === key ? "#aaa" : "#2e2e2e",
              fontFamily: "inherit", fontSize: 9, padding: "4px 10px",
              borderRadius: 5, cursor: "pointer", letterSpacing: 1,
              textTransform: "uppercase", transition: "all 0.15s",
            }}
          >{label}</button>
        ))}
      </div>

      {s.type === "days" && (
        <div style={{ display: "flex", gap: 4 }}>
          {DAYS.map((d, i) => {
            const active = (s.days || []).includes(i);
            return (
              <button key={i} onClick={() => toggleDay(i)} style={{
                width: 26, height: 26, borderRadius: 5,
                background: active ? "#1e1e1e" : "none",
                border: `1px solid ${active ? "#333" : "#181818"}`,
                color: active ? "#ccc" : "#282828",
                fontFamily: "inherit", fontSize: 10, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.15s", fontWeight: active ? 700 : 400,
              }}>{d}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Weekly Summary ────────────────────────────────────────────────────────────
function WeeklySummary({ blocks, checks, weekKey, todayIdx }) {
  const allHabits = blocks.flatMap(b => b.habits.map(h => ({ ...h, blockColor: b.color })));
  const isDone = (hId, dIdx) => !!checks[`${weekKey}-${hId}-${dIdx}`];

  return (
    <div style={{ background: "#0e0e0e", border: "1px solid #171717", borderRadius: 10, overflow: "hidden", margin: "0 32px" }}>
      {blocks.map(block => (
        <div key={block.id}>
          <div style={{ padding: "7px 16px 5px", background: "#090909", display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 2, height: 10, borderRadius: 1, background: block.color, opacity: 0.5 }} />
            <span style={{ fontSize: 9, color: "#252525", letterSpacing: 2, textTransform: "uppercase" }}>{block.name}</span>
          </div>
          {block.habits.map(habit => (
            <div key={habit.id} style={{ display: "grid", gridTemplateColumns: "1fr repeat(7, 32px)", padding: "9px 16px", borderTop: "1px solid #111", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <span style={{ fontSize: 11, color: "#555", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{habit.name}</span>
              </div>
              {DAYS.map((_, i) => {
                const done = isDone(habit.id, i);
                const scheduled = isScheduledToday(habit, i);
                return (
                  <div key={i} style={{ display: "flex", justifyContent: "center" }}>
                    <div style={{
                      width: 16, height: 16, borderRadius: 4,
                      background: done ? block.color : scheduled ? "#141414" : "#0c0c0c",
                      border: `1px solid ${done ? block.color + "44" : i === todayIdx ? "#222" : scheduled ? "#141414" : "#0f0f0f"}`,
                      opacity: done ? 0.85 : scheduled ? 1 : 0.3,
                      boxShadow: done ? `0 0 6px ${block.color}1a` : "none",
                      transition: "all 0.2s",
                    }} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}

      <div style={{ display: "grid", gridTemplateColumns: "1fr repeat(7, 32px)", padding: "10px 16px", borderTop: "1px solid #181818", background: "#080808", alignItems: "center" }}>
        <div style={{ fontSize: 9, color: "#1e1e1e", letterSpacing: 2, textTransform: "uppercase" }}>semana</div>
        {DAYS.map((_, i) => {
          const scheduled = allHabits.filter(h => isScheduledToday(h, i));
          const done = scheduled.filter(h => isDone(h.id, i)).length;
          const pct = scheduled.length > 0 ? done / scheduled.length : 0;
          return (
            <div key={i} style={{ display: "flex", justifyContent: "center" }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, border: `1px solid ${i === todayIdx ? "#222" : "#141414"}`, background: "#111", position: "relative", overflow: "hidden" }}>
                {pct > 0 && (
                  <div style={{
                    position: "absolute", bottom: 0, left: 0, right: 0, height: `${pct * 100}%`,
                    background: pct >= 1 ? "#4caf50" : pct > 0.5 ? "#c9963a" : "#e05c3a",
                    opacity: 0.55, transition: "height 0.4s ease",
                  }} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Config Panel ──────────────────────────────────────────────────────────────
function ConfigPanel({ blocks, setBlocks, onClose }) {
  const [expandedHabit, setExpandedHabit] = useState(null); // habitId
  const [editingBlock, setEditingBlock] = useState(null);
  const [newHabitName, setNewHabitName] = useState("");
  const [newBlockName, setNewBlockName] = useState("");
  const [editingName, setEditingName] = useState(null); // habitId
  const [editNameVal, setEditNameVal] = useState("");
  const PALETTE = ["#e05c3a", "#c9963a", "#5a8fd4", "#7a6ed4", "#4caf7a", "#d45a8a", "#5ad4c4", "#888"];

  const updateHabitSchedule = (bId, hId, schedule) =>
    setBlocks(p => p.map(b => b.id === bId ? { ...b, habits: b.habits.map(h => h.id === hId ? { ...h, schedule } : h) } : b));
  const deleteHabit = (bId, hId) =>
    setBlocks(p => p.map(b => b.id === bId ? { ...b, habits: b.habits.filter(h => h.id !== hId) } : b));
  const renameHabit = (bId, hId, name) =>
    setBlocks(p => p.map(b => b.id === bId ? { ...b, habits: b.habits.map(h => h.id === hId ? { ...h, name } : h) } : b));
  const addHabit = (bId) => {
    if (!newHabitName.trim()) return;
    setBlocks(p => p.map(b => b.id === bId
      ? { ...b, habits: [...b.habits, { id: Date.now(), name: newHabitName.trim(), mins: 25, schedule: { type: "daily" } }] } : b));
    setNewHabitName(""); setEditingBlock(null);
  };
  const addBlock = () => {
    if (!newBlockName.trim()) return;
    setBlocks(p => [...p, { id: String(Date.now()), name: newBlockName.trim(), color: PALETTE[p.length % PALETTE.length], habits: [] }]);
    setNewBlockName("");
  };
  const deleteBlock = (id) => setBlocks(p => p.filter(b => b.id !== id));
  const setColor = (id, c) => setBlocks(p => p.map(b => b.id === id ? { ...b, color: c } : b));

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)",
      display: "flex", justifyContent: "flex-end", zIndex: 200, backdropFilter: "blur(6px)",
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        width: 400, height: "100vh", background: "#0d0d0d",
        borderLeft: "1px solid #1a1a1a", overflowY: "auto",
        fontFamily: "'DM Mono', monospace", animation: "slideIn 0.22s ease",
      }}>
        <style>{`@keyframes slideIn { from { transform: translateX(30px); opacity:0; } to { transform:none; opacity:1; } }`}</style>

        {/* Header */}
        <div style={{
          padding: "22px 24px 18px", borderBottom: "1px solid #161616",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between",
          position: "sticky", top: 0, background: "#0d0d0d", zIndex: 10,
        }}>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 800, color: "#d0d0d0" }}>Configuración</div>
            <div style={{ fontSize: 9, color: "#2a2a2a", letterSpacing: 2.5, textTransform: "uppercase", marginTop: 3 }}>hábitos · bloques · horarios</div>
          </div>
          <button onClick={onClose} style={{
            background: "none", border: "1px solid #1a1a1a", color: "#333",
            width: 28, height: 28, borderRadius: 6, cursor: "pointer", fontSize: 14,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>×</button>
        </div>

        <div style={{ padding: "18px 24px 40px" }}>
          {blocks.map(block => (
            <div key={block.id} style={{ marginBottom: 28 }}>
              {/* Block header */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <div style={{ width: 2, height: 14, borderRadius: 1, background: block.color }} />
                <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 12, fontWeight: 700, color: "#888", flex: 1 }}>{block.name}</span>
                <div style={{ display: "flex", gap: 3 }}>
                  {PALETTE.map(c => (
                    <div key={c} onClick={() => setColor(block.id, c)} style={{
                      width: 9, height: 9, borderRadius: "50%", background: c, cursor: "pointer",
                      border: `1px solid ${c === block.color ? "#fff" : "transparent"}`,
                      opacity: c === block.color ? 1 : 0.3, transition: "opacity 0.15s",
                    }} />
                  ))}
                </div>
                <button onClick={() => deleteBlock(block.id)} style={{
                  background: "none", border: "none", color: "#222", cursor: "pointer",
                  fontSize: 13, padding: "0 2px", marginLeft: 4, transition: "color 0.15s",
                }}
                  onMouseEnter={e => e.target.style.color = "#666"}
                  onMouseLeave={e => e.target.style.color = "#222"}
                >⊗</button>
              </div>

              {/* Habits */}
              {block.habits.map(habit => {
                const isExpanded = expandedHabit === habit.id;
                const isEditingName = editingName === habit.id;
                return (
                  <div key={habit.id} style={{
                    borderBottom: "1px solid #131313",
                    background: isExpanded ? "#0f0f0f" : "none",
                    borderRadius: isExpanded ? 6 : 0,
                    marginBottom: isExpanded ? 4 : 0,
                    overflow: "hidden",
                  }}>
                    {/* Habit row */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 6px 8px 0" }}>
                      {/* Expand toggle */}
                      <button onClick={() => setExpandedHabit(isExpanded ? null : habit.id)} style={{
                        background: "none", border: "none", color: isExpanded ? "#555" : "#252525",
                        cursor: "pointer", fontSize: 10, padding: "0 3px",
                        transition: "color 0.15s", flexShrink: 0,
                        transform: isExpanded ? "rotate(90deg)" : "none",
                        transition: "transform 0.2s, color 0.15s",
                      }}>▶</button>

                      {/* Name (editable) */}
                      {isEditingName ? (
                        <input
                          value={editNameVal}
                          onChange={e => setEditNameVal(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === "Enter") { renameHabit(block.id, habit.id, editNameVal.trim() || habit.name); setEditingName(null); }
                            if (e.key === "Escape") setEditingName(null);
                          }}
                          onBlur={() => { renameHabit(block.id, habit.id, editNameVal.trim() || habit.name); setEditingName(null); }}
                          autoFocus
                          style={{
                            flex: 1, background: "#1a1a1a", border: `1px solid ${block.color}33`,
                            color: "#ccc", fontFamily: "inherit", fontSize: 11,
                            padding: "3px 7px", borderRadius: 4, outline: "none",
                          }}
                        />
                      ) : (
                        <span
                          onClick={() => { setEditingName(habit.id); setEditNameVal(habit.name); }}
                          style={{ flex: 1, fontSize: 11, color: "#666", cursor: "text", userSelect: "none" }}
                          title="Click para renombrar"
                        >{habit.name}</span>
                      )}

                      {/* Schedule badge */}
                      <span style={{
                        fontSize: 8, color: block.color + "88", letterSpacing: 1,
                        textTransform: "uppercase", flexShrink: 0,
                        background: block.color + "0f", padding: "2px 6px", borderRadius: 3,
                        border: `1px solid ${block.color}1a`,
                      }}>{scheduleLabel(habit.schedule)}</span>

                      {/* Delete */}
                      <button onClick={() => deleteHabit(block.id, habit.id)} style={{
                        background: "none", border: "none", color: "#1e1e1e", cursor: "pointer",
                        fontSize: 13, padding: "0 2px", transition: "color 0.15s", flexShrink: 0,
                      }}
                        onMouseEnter={e => e.target.style.color = "#555"}
                        onMouseLeave={e => e.target.style.color = "#1e1e1e"}
                      >×</button>
                    </div>

                    {/* Expanded: Schedule editor */}
                    {isExpanded && (
                      <div style={{ padding: "0 8px 12px 22px" }}>
                        <ScheduleEditor
                          schedule={habit.schedule}
                          onChange={(s) => updateHabitSchedule(block.id, habit.id, s)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add habit to block */}
              {editingBlock === block.id ? (
                <div style={{ display: "flex", gap: 5, marginTop: 8 }}>
                  <input value={newHabitName} onChange={e => setNewHabitName(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addHabit(block.id)}
                    placeholder="Nombre del hábito..." autoFocus
                    style={{
                      flex: 1, background: "#111", border: "1px solid #1e1e1e",
                      color: "#bbb", fontFamily: "inherit", fontSize: 11,
                      padding: "6px 8px", borderRadius: 5, outline: "none",
                    }} />
                  <button onClick={() => addHabit(block.id)} style={{
                    background: "#1a3a1a", border: "1px solid #2d6e2d", color: "#4caf50",
                    fontFamily: "inherit", fontSize: 9, padding: "6px 10px", borderRadius: 5, cursor: "pointer",
                  }}>OK</button>
                  <button onClick={() => { setEditingBlock(null); setNewHabitName(""); }} style={{
                    background: "none", border: "1px solid #1a1a1a", color: "#333",
                    fontFamily: "inherit", fontSize: 13, width: 26, borderRadius: 5, cursor: "pointer",
                  }}>×</button>
                </div>
              ) : (
                <button onClick={() => setEditingBlock(block.id)} style={{
                  marginTop: 8, background: "none", border: "1px dashed #181818",
                  color: "#222", fontFamily: "inherit", fontSize: 8, padding: "5px 10px",
                  borderRadius: 5, cursor: "pointer", letterSpacing: 2,
                  textTransform: "uppercase", width: "100%", transition: "all 0.15s",
                }}
                  onMouseEnter={e => { e.target.style.color = "#555"; e.target.style.borderColor = "#2a2a2a"; }}
                  onMouseLeave={e => { e.target.style.color = "#222"; e.target.style.borderColor = "#181818"; }}
                >+ hábito</button>
              )}
            </div>
          ))}

          {/* New block */}
          <div style={{ borderTop: "1px solid #161616", paddingTop: 18 }}>
            <div style={{ fontSize: 9, color: "#222", letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 10 }}>nuevo bloque</div>
            <div style={{ display: "flex", gap: 6 }}>
              <input value={newBlockName} onChange={e => setNewBlockName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addBlock()}
                placeholder="Nombre del bloque..."
                style={{
                  flex: 1, background: "#111", border: "1px solid #1a1a1a",
                  color: "#bbb", fontFamily: "inherit", fontSize: 11,
                  padding: "7px 10px", borderRadius: 5, outline: "none",
                }} />
              <button onClick={addBlock} style={{
                background: "#141414", border: "1px solid #222", color: "#555",
                fontFamily: "inherit", fontSize: 9, padding: "7px 14px",
                borderRadius: 5, cursor: "pointer", letterSpacing: 1,
              }}>CREAR</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function DailyCommand() {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [checks, setChecks] = useState({});
  const [addingToBlock, setAddingToBlock] = useState(null);
  const [newTaskInput, setNewTaskInput] = useState("");
  const [showConfig, setShowConfig] = useState(false);
  const [view, setView] = useState("today");

  const weekKey = getWeekKey();
  const monthKey = getMonthKey();
  const yearKey = getYearKey();
  const todayIdx = getTodayIndex();
  const dayName = DAY_FULL[todayIdx];
  const dateStr = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

  const toggleHabitCheck = (habit, dayIdx) => {
    const key = `${weekKey}-${habit.id}-${dayIdx}`;
    setChecks(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const isDoneToday = (habit) => !!checks[`${weekKey}-${habit.id}-${todayIdx}`];

  const isDoneDay = (habit, dayIdx) => !!checks[`${weekKey}-${habit.id}-${dayIdx}`];

  const habitVisibleToday = (habit) => isScheduledToday(habit, todayIdx);

  const allHabitsFlat = blocks.flatMap(b => b.habits.map(h => ({ ...h, blockColor: b.color, blockName: b.name })));
  const todayHabits = allHabitsFlat.filter(h => habitVisibleToday(h));
  const completedToday = todayHabits.filter(h => isDoneToday(h)).length;
  const totalToday = todayHabits.length;
  const pct = totalToday > 0 ? completedToday / totalToday : 0;
  const totalMins = todayHabits.reduce((a, h) => a + h.mins, 0);
  const timeLabel = totalMins >= 60
    ? (totalMins % 60 > 0 ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}min` : `${Math.floor(totalMins / 60)}h`)
    : `${totalMins}min`;

  const updateHabitMins = (blockId, habitId, newMins) =>
    setBlocks(prev => prev.map(b =>
      b.id === blockId ? { ...b, habits: b.habits.map(h => h.id === habitId ? { ...h, mins: newMins } : h) } : b
    ));

  const addTask = (blockId) => {
    if (!newTaskInput.trim()) return;
    setBlocks(prev => prev.map(b =>
      b.id === blockId
        ? { ...b, habits: [...b.habits, { id: Date.now(), name: newTaskInput.trim(), mins: 25, schedule: { type: "daily" } }] }
        : b
    ));
    setNewTaskInput(""); setAddingToBlock(null);
  };
  const deleteTask = (blockId, habitId) =>
    setBlocks(prev => prev.map(b =>
      b.id === blockId ? { ...b, habits: b.habits.filter(h => h.id !== habitId) } : b
    ));
  const blockMins = (block) =>
    block.habits.filter(h => habitVisibleToday(h)).reduce((a, h) => a + h.mins, 0);

  return (
    <div style={{ minHeight: "100vh", background: "#0c0c0c", color: "#e0e0e0", fontFamily: "'DM Mono', monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: #1a1a1a; }
        .rhover:hover { background: #0f0f0f !important; }
        .fade-in { animation: fup 0.3s ease both; }
        @keyframes fup { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{ borderBottom: "1px solid #151515", padding: "22px 32px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <div>
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 11, fontWeight: 700, color: "#2e2e2e", letterSpacing: 3, textTransform: "uppercase" }}>{dayName}</span>
            <span style={{ fontSize: 10, color: "#1e1e1e", marginLeft: 10 }}>{dateStr}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", background: "#0f0f0f", border: "1px solid #181818", borderRadius: 7, padding: 2, gap: 1 }}>
              {[["today", "Hoy"], ["week", "Semana"]].map(([v, l]) => (
                <button key={v} onClick={() => setView(v)} style={{
                  background: view === v ? "#1a1a1a" : "none", border: "none",
                  color: view === v ? "#aaa" : "#2a2a2a", fontFamily: "inherit",
                  fontSize: 9, padding: "4px 12px", borderRadius: 5, cursor: "pointer",
                  letterSpacing: 1.5, textTransform: "uppercase", transition: "all 0.15s",
                }}>{l}</button>
              ))}
            </div>
            <button onClick={() => setShowConfig(true)} style={{
              background: "none", border: "1px solid #181818", color: "#252525",
              fontFamily: "inherit", fontSize: 9, padding: "5px 11px",
              borderRadius: 7, cursor: "pointer", letterSpacing: 1.5, textTransform: "uppercase",
              transition: "color 0.15s",
            }}
              onMouseEnter={e => e.target.style.color = "#666"}
              onMouseLeave={e => e.target.style.color = "#252525"}
            >config</button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20, paddingBottom: 22 }}>
          <div style={{ position: "relative", width: 60, height: 60, flexShrink: 0 }}>
            {(() => {
              const r = 26, circ = 2 * Math.PI * r;
              return (
                <svg width={60} height={60} style={{ transform: "rotate(-90deg)" }}>
                  <circle cx={30} cy={30} r={r} fill="none" stroke="#161616" strokeWidth={2} />
                  <circle cx={30} cy={30} r={r} fill="none" stroke="#e05c3a" strokeWidth={2}
                    strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)}
                    strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.5s ease" }} />
                </svg>
              );
            })()}
            <div style={{
              position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "'DM Mono', monospace", fontSize: 10, color: pct > 0 ? "#666" : "#1e1e1e",
            }}>{Math.round(pct * 100)}%</div>
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
              <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 40, fontWeight: 800, color: "#e0e0e0", lineHeight: 1, letterSpacing: -1.5 }}>{completedToday}</span>
              <span style={{ fontFamily: "'DM Mono'", fontSize: 16, color: "#202020", fontWeight: 300 }}>/{totalToday}</span>
            </div>
            <div style={{ fontSize: 9, color: "#242424", letterSpacing: 2.5, textTransform: "uppercase", marginTop: 3 }}>tareas para hoy</div>
          </div>
        </div>
      </div>

      {/* ── TODAY VIEW ── */}
      {view === "today" ? (
        <div style={{ paddingBottom: 60 }}>
          {blocks.map((block, bi) => {
            const visibleHabits = block.habits.filter(h => habitVisibleToday(h));
            if (visibleHabits.length === 0) return null;
            const bm = blockMins(block);
            const bLabel = bm >= 60 ? (bm % 60 ? `${Math.floor(bm / 60)}h ${bm % 60}min` : `${Math.floor(bm / 60)}h`) : `${bm}min`;

            return (
              <div key={block.id} className="fade-in" style={{ animationDelay: `${bi * 0.05}s` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 32px 8px", borderBottom: "1px solid #131313" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 2, height: 12, borderRadius: 1, background: block.color }} />
                    <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 11, fontWeight: 700, color: "#606060", letterSpacing: 0.5 }}>{block.name}</span>
                    <span style={{ fontSize: 10, color: "#1e1e1e" }}>· {bLabel}</span>
                  </div>
                  <button onClick={() => setAddingToBlock(addingToBlock === block.id ? null : block.id)} style={{
                    background: "none", border: "none", color: "#1e1e1e", fontFamily: "inherit",
                    fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase", cursor: "pointer", transition: "color 0.15s",
                  }}
                    onMouseEnter={e => e.target.style.color = "#555"}
                    onMouseLeave={e => e.target.style.color = "#1e1e1e"}
                  >+ tarea</button>
                </div>

                {visibleHabits.map(habit => {
                  const done = isDoneToday(habit);
                  return (
                    <div key={habit.id} className="rhover" style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "9px 32px", borderBottom: "1px solid #0f0f0f", transition: "background 0.15s",
                    }}>
                      <button onClick={() => toggleHabitCheck(habit, todayIdx)} style={{
                        width: 18, height: 18, borderRadius: 4, flexShrink: 0,
                        background: done ? block.color + "1a" : "none",
                        border: `1px solid ${done ? block.color + "66" : "#1a1a1a"}`,
                        color: done ? block.color : "transparent", cursor: "pointer", fontSize: 9,
                        display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s",
                      }}>{done ? "✓" : ""}</button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span style={{
                          fontSize: 12, letterSpacing: 0.2,
                          color: done ? "#2e2e2e" : "#aaa",
                          textDecoration: done ? "line-through" : "none",
                          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                          display: "block",
                        }}>{habit.name}</span>
                      </div>



                      <HabitTimer
                        habitId={habit.id}
                        defaultMins={habit.mins}
                        color={block.color}
                        onUpdateMins={(m) => updateHabitMins(block.id, habit.id, m)}
                      />

                      <button onClick={() => deleteTask(block.id, habit.id)} style={{
                        background: "none", border: "none", color: "#1a1a1a",
                        cursor: "pointer", fontSize: 14, padding: "0 2px", transition: "color 0.15s", flexShrink: 0,
                      }}
                        onMouseEnter={e => e.target.style.color = "#555"}
                        onMouseLeave={e => e.target.style.color = "#1a1a1a"}
                      >×</button>
                    </div>
                  );
                })}

                {addingToBlock === block.id && (
                  <div style={{ display: "flex", gap: 7, padding: "8px 32px 9px 60px", borderBottom: "1px solid #0f0f0f", background: "#090909" }}>
                    <input value={newTaskInput} onChange={e => setNewTaskInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && addTask(block.id)}
                      placeholder="Nombre de la tarea..." autoFocus
                      style={{ flex: 1, background: "#111", border: "1px solid #1a1a1a", color: "#bbb", fontFamily: "inherit", fontSize: 11, padding: "6px 10px", borderRadius: 5, outline: "none" }} />
                    <button onClick={() => addTask(block.id)} style={{ background: "#162816", border: "1px solid #265026", color: "#4caf50", fontFamily: "inherit", fontSize: 9, padding: "6px 11px", borderRadius: 5, cursor: "pointer" }}>OK</button>
                    <button onClick={() => { setAddingToBlock(null); setNewTaskInput(""); }} style={{ background: "none", border: "1px solid #1a1a1a", color: "#2a2a2a", fontFamily: "inherit", fontSize: 13, width: 27, borderRadius: 5, cursor: "pointer" }}>×</button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Empty state */}
          {todayHabits.length === 0 && (
            <div style={{ padding: "60px 32px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#1e1e1e", letterSpacing: 2, textTransform: "uppercase" }}>Sin tareas para hoy</div>
            </div>
          )}

          <div style={{ padding: "14px 32px", marginTop: 6, borderTop: "1px solid #131313", display: "flex", gap: 20, alignItems: "center" }}>
            {[["Tiempo", timeLabel], ["Bloques", blocks.filter(b => b.habits.some(h => habitVisibleToday(h))).length]].map(([l, v]) => (
              <div key={l} style={{ display: "flex", alignItems: "baseline", gap: 7 }}>
                <span style={{ fontSize: 9, color: "#1e1e1e", letterSpacing: 2, textTransform: "uppercase" }}>{l}</span>
                <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 13, fontWeight: 700, color: "#333" }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ paddingTop: 24, paddingBottom: 40 }}>
          <WeeklySummary blocks={blocks} checks={checks} weekKey={weekKey} todayIdx={todayIdx} />
        </div>
      )}

      {showConfig && <ConfigPanel blocks={blocks} setBlocks={setBlocks} onClose={() => setShowConfig(false)} />}
    </div>
  );
}
