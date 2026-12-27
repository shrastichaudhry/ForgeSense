import React, { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, ArrowUpRight, Bell, CheckCircle2, ChevronDown,
  CircleHelp, Clock3, Cpu, Gauge, LayoutDashboard, Menu, Search, Settings2,
  ShieldCheck, SlidersHorizontal, Sparkles, Thermometer, Wrench, Zap
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8001").replace(/\/$/, "");
const initialForm = {
  machine_type: "M",
  air_temperature: "250",
  process_temperature: "250",
  rotational_speed: "500",
  torque: "100",
  tool_wear: "300",
  threshold: "0.5"
};

function Metric({ icon: Icon, label, value, detail, tone = "blue" }) {
  return <div className="metric-card">
    <div className={`metric-icon ${tone}`}><Icon size={19}/></div>
    <div className="metric-label">{label}</div>
    <div className="metric-value">{value}</div>
    <div className="metric-detail">{detail}</div>
  </div>;
}

export default function App() {
  const [page, setPage] = useState("Overview");
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiStatus, setApiStatus] = useState("Checking");
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem("forge-prediction-history") || "[]"); }
    catch { return []; }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerPanel, setHeaderPanel] = useState(null);

 useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then(r => { if (!r.ok) throw new Error("API unavailable"); return r.json(); })
      .then(() => setApiStatus("Online"))
      .catch(() => setApiStatus("Offline"));
  }, []);

const riskCount = history.filter(x => x.prediction === "Failure Risk").length;
  const avgRisk = history.length
    ? (history.reduce((sum, x) => sum + x.failure_probability_percentage, 0) / history.length).toFixed(1)
    : "—";

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

 async function runPrediction(e) {
    e.preventDefault();
    setLoading(true); setError(""); setResult(null);
    const payload = {
      machine_type: form.machine_type,
      air_temperature: Number(form.air_temperature),
      process_temperature: Number(form.process_temperature),
      rotational_speed: Number(form.rotational_speed),
      torque: Number(form.torque),
      tool_wear: Number(form.tool_wear),
      threshold: Number(form.threshold)
    };
    try {
      const response = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail?.[0]?.msg || data.detail || `Request failed (${response.status})`);
      setResult(data);
      const entry = { ...data, machine_type: form.machine_type, created_at: new Date().toISOString() };
      setHistory(prev => {
        const next = [entry, ...prev].slice(0, 30);
        localStorage.setItem("forge-prediction-history", JSON.stringify(next));
        return next;
      });
      setPage("Predict Failure");
    } catch (err) {
      setError(`${err.message}. Check that the API is running and VITE_API_BASE_URL is correct.`);
    } finally { setLoading(false); }
  }

const navItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Predict Failure", icon: Activity },
    { name: "Prediction History", icon: Clock3 }
  ];

return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand">
        <div className="brand-mark"><Activity size={22}/></div>
        <div><div className="brand-name">ForgeSense</div><div className="brand-caption">PREDICTIVE INTELLIGENCE</div></div>
      </div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        {navItems.map(item => <button key={item.name} className={`nav-item ${page === item.name ? "active" : ""}`}
          onClick={() => { setPage(item.name); setMobileOpen(false); }}>
          <item.icon size={18}/><span>{item.name}</span>{item.name === "Prediction History" && history.length > 0 && <small>{history.length}</small>}
        </button>)}
      </nav>
      <div className="sidebar-spacer"/>
      <div className="sidebar-status">
        <div className="status-top"><span className={`status-dot ${apiStatus === "Online" ? "online" : apiStatus === "Offline" ? "offline" : ""}`}/><b>Prediction API</b><span className="status-value">{apiStatus}</span></div>
        <p>{apiStatus === "Online" ? "Connected and ready to process machine readings." : "Check your API server connection."}</p>
      </div>
      <div className="profile">
        <div className="avatar">PM</div><div className="profile-copy"><b>Project Demo</b><span>Local workspace</span></div>
        <Settings2 size={17} className="muted"/>
      </div>
    </aside>

     <main className="main">
      <header className="topbar" style={{position:"relative"}}>
        <button className="mobile-menu icon-button" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={20}/></button>
        <div className="breadcrumbs">Workspace <span>/</span> <b>{page}</b></div>
        <div className="top-actions">
          <button className={`icon-button ${headerPanel === "help" ? "active" : ""}`} title="Help" aria-label="Help"
            onClick={() => setHeaderPanel(headerPanel === "help" ? null : "help")}><CircleHelp size={19}/></button>
          <button className={`icon-button ${headerPanel === "notifications" ? "active" : ""}`} title="Notifications" aria-label="Notifications"
            onClick={() => setHeaderPanel(headerPanel === "notifications" ? null : "notifications")}>
            <Bell size={19}/>{history.length > 0 && <span className="notification-indicator"/>}
          </button>
          <button className="top-avatar" title="Account" aria-label="Account"
            onClick={() => setHeaderPanel(headerPanel === "account" ? null : "account")}>PM</button>
          <button className="environment" title="Environment information"
            onClick={() => setHeaderPanel(headerPanel === "environment" ? null : "environment")}>
            <span className={`status-dot ${apiStatus === "Online" ? "online" : apiStatus === "Offline" ? "offline" : ""}`}/>
            DEVELOPMENT
          </button>
        </div>
        {headerPanel && <div style={{
          position: "absolute", right: "24px", top: "66px", zIndex: 50,
          width: "min(360px, calc(100vw - 40px))", padding: "18px",
          background: "#101d2d", color: "#e8f0f8", border: "1px solid #26384b",
          borderRadius: "14px", boxShadow: "0 18px 45px rgba(0,0,0,.28)"
        }}>
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"12px"}}>
            <b style={{fontSize:"15px"}}>
              {headerPanel === "help" ? "ForgeSense help" :
               headerPanel === "notifications" ? "Notifications" :
               headerPanel === "account" ? "Workspace account" : "Environment status"}
            </b>
            <button className="icon-button" aria-label="Close panel" onClick={() => setHeaderPanel(null)}>×</button>
          </div>
          {headerPanel === "help" && <div style={{fontSize:"13px", lineHeight:1.65, color:"#c2d0df"}}>
            <p><b>How to use ForgeSense</b></p>
            <p>1. Open Predict Failure and enter the machine's current sensor readings.</p>
            <p>2. Select machine type (L, M, or H), then enter air/process temperature, rotational speed, torque and tool wear.</p>
            <p>3. Set a risk threshold between 0 and 1 and select Analyze Machine.</p>
            <p>The result shows the model's estimated failure probability and recommended action. It is decision support, not a guarantee.</p>
          </div>}
          {headerPanel === "notifications" && <div style={{fontSize:"13px", lineHeight:1.65, color:"#c2d0df"}}>
            <p><b>Prediction API:</b> <span style={{color:apiStatus === "Online" ? "#45d6a0" : "#ff9a85"}}>{apiStatus}</span></p>
            <p><b>Saved predictions:</b> {history.length}</p>
            {history.length > 0 ? <>
              <p><b>Latest assessment:</b> {history[0].prediction} — {Number(history[0].failure_probability_percentage).toFixed(1)}% estimated failure probability.</p>
              <p><b>Recorded:</b> {new Date(history[0].created_at).toLocaleString()}</p>
            </> : <p>No predictions yet. Your latest prediction will appear here.</p>}
          </div>}
          {headerPanel === "account" && <div style={{fontSize:"13px", lineHeight:1.65, color:"#c2d0df"}}>
            <div style={{display:"flex", alignItems:"center", gap:"10px", marginBottom:"10px"}}>
              <div className="top-avatar" style={{flexShrink:0}}>PM</div>
              <div><b style={{display:"block", color:"#fff"}}>Project Demo</b><span>Local workspace</span></div>
            </div>
            <p>This is a project demonstration profile. User sign-in and account management are not configured in this version.</p>
          </div>}
          {headerPanel === "environment" && <div style={{fontSize:"13px", lineHeight:1.65, color:"#c2d0df"}}>
            <p><b>Mode:</b> Development (local testing)</p>
            <p><b>Prediction API:</b> {API_BASE}</p>
            <p><b>API health:</b> <span style={{color:apiStatus === "Online" ? "#45d6a0" : "#ff9a85"}}>{apiStatus}</span></p>
            <p>The green dot means the API health check succeeded. It does not mean a machine is healthy or that the application is deployed publicly.</p>
          </div>}
        </div>}
      </header>

      <div className="content">
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line"/> INDUSTRIAL AI PLATFORM</div>
            <h1>{page === "Overview" ? "Machine health overview" : page === "Predict Failure" ? "Predict machine failure" : "Prediction history"}</h1>
            <p>{page === "Overview" ? "Monitor equipment signals and identify potential failures before they happen." : page === "Predict Failure" ? "Enter operating conditions to estimate machine failure risk." : "Review predictions made from this browser."}</p>
          </div>
          <button className="primary-button" onClick={() => setPage("Predict Failure")}><Zap size={16}/> New prediction</button>
        </div>

        {page === "Overview" && <>
          <section className="hero-panel">
            <div className="hero-copy">
              <div className="hero-chip"><Sparkles size={13}/> MACHINE LEARNING POWERED</div>
              <h2>Make maintenance<br/><em>predictive, not reactive.</em></h2>
              <p>Turn machine operating data into actionable failure-risk insights with your Random Forest prediction model.</p>
              <button className="hero-button" onClick={() => setPage("Predict Failure")}>Run a prediction <ArrowUpRight size={17}/></button>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
              <div className="machine-core"><Cpu size={58}/><span>AI</span></div>
              <div className="floating-tag tag-a"><Activity size={15}/> Live signals</div>
              <div className="floating-tag tag-b"><ShieldCheck size={15}/> Risk analysis</div>
              <div className="art-grid"/>
            </div>
          </section>

          <div className="section-title-row"><div><h3>Workspace snapshot</h3><p>Summary of prediction activity in this browser</p></div><span className="period-label">ALL TIME</span></div>
          <div className="metrics-grid">
            <Metric icon={Gauge} label="Total predictions" value={history.length} detail="Saved in this browser" tone="blue"/>
            <Metric icon={AlertTriangle} label="Failure-risk alerts" value={riskCount} detail="Predictions above threshold" tone="orange"/>
            <Metric icon={Activity} label="Average predicted risk" value={avgRisk === "—" ? "—" : `${avgRisk}%`} detail="Across saved predictions" tone="purple"/>
            <Metric icon={ShieldCheck} label="Prediction service" value={apiStatus} detail="FastAPI health check" tone="green"/>
          </div>

          <div className="lower-grid">
            <section className="panel">
              <div className="panel-heading"><div><h3>Recent predictions</h3><p>Your latest machine risk assessments</p></div><button className="text-button" onClick={() => setPage("Prediction History")}>View history <ArrowUpRight size={14}/></button></div>
              {history.length ? <div className="table-wrap"><table><thead><tr><th>TIME</th><th>MACHINE</th><th>RISK</th><th>RESULT</th></tr></thead><tbody>
                {history.slice(0, 5).map((x, i) => <tr key={i}><td>{new Date(x.created_at).toLocaleString()}</td><td>Type {x.machine_type}</td><td>{x.failure_probability_percentage.toFixed(1)}%</td><td><span className={`pill ${x.prediction === "Failure Risk" ? "danger" : "safe"}`}>{x.prediction}</span></td></tr>)}
              </tbody></table></div> : <EmptyState text="No predictions yet. Run your first assessment to see results here."/>}
            </section>
            <section className="panel model-panel">
              <div className="model-icon"><Cpu size={21}/></div><div className="model-tag">ACTIVE MODEL</div>
              <h3>Random Forest</h3><p>Supervised machine-learning classifier trained on the AI4I 2020 predictive maintenance dataset.</p>
              <div className="model-facts"><div><b>6</b><span>Input features</span></div><div><b>2</b><span>Output classes</span></div><div><b>0.5</b><span>Default threshold</span></div></div>
            </section>
          </div>
        </>}
        
        {page === "Predict Failure" && <div className="predict-layout">
          <section className="panel form-panel">
            <div className="panel-heading"><div><h3>Machine operating parameters</h3><p>Provide the current sensor readings for one machine.</p></div><SlidersHorizontal size={19} className="muted"/></div>
            <form onSubmit={runPrediction}>
              <div className="form-grid">
                <label className="field"><span>Machine type</span><select value={form.machine_type} onChange={e => update("machine_type", e.target.value)}><option value="L">L — Low quality</option><option value="M">M — Medium quality</option><option value="H">H — High quality</option></select><small>Product quality variant</small></label>
                <label className="field"><span>Air temperature <i>Kelvin (K)</i></span><input type="number" step="0.1" required value={form.air_temperature} onChange={e => update("air_temperature", e.target.value)}/><small>Ambient air temperature</small></label>
                <label className="field"><span>Process temperature <i>Kelvin (K)</i></span><input type="number" step="0.1" required value={form.process_temperature} onChange={e => update("process_temperature", e.target.value)}/><small>Machine process temperature</small></label>
                <label className="field"><span>Rotational speed <i>RPM</i></span><input type="number" step="1" required value={form.rotational_speed} onChange={e => update("rotational_speed", e.target.value)}/><small>Rotational speed of the machine</small></label>
                <label className="field"><span>Torque <i>Nm</i></span><input type="number" step="0.1" required value={form.torque} onChange={e => update("torque", e.target.value)}/><small>Torque applied to the machine</small></label>
                <label className="field"><span>Tool wear <i>minutes</i></span><input type="number" step="1" required value={form.tool_wear} onChange={e => update("tool_wear", e.target.value)}/><small>Accumulated tool usage</small></label>
                <label className="field threshold-field"><span>Risk threshold <i>0–1</i></span><input type="number" min="0" max="1" step="0.01" required value={form.threshold} onChange={e => update("threshold", e.target.value)}/><small>Probability above this value is flagged as risk.</small></label>
              </div>
              {error && <div className="error-box"><AlertTriangle size={17}/>{String(error)}</div>}
              <div className="form-footer"><span><ShieldCheck size={15}/> Sent securely to your configured prediction API.</span><button className="primary-button" disabled={loading}>{loading ? "Analyzing..." : "Analyze machine"} <ArrowUpRight size={16}/></button></div>
            </form>
          </section>
          <aside className="result-column">
            <section className="panel result-panel">
              <div className="result-heading"><div className="result-symbol"><Activity size={20}/></div><div><h3>Prediction result</h3><p>Model response</p></div></div>
              {result ? <>
                <div className={`result-status ${result.prediction === "Failure Risk" ? "risk" : "normal"}`}>{result.prediction === "Failure Risk" ? <AlertTriangle size={18}/> : <CheckCircle2 size={18}/>} {result.prediction}</div>
                <div className="probability-label">PREDICTED FAILURE PROBABILITY</div>
                <div className="probability-value">{Number(result.failure_probability_percentage).toFixed(1)}<small>%</small></div>
                <div className="progress-track"><div className={`progress-fill ${result.prediction === "Failure Risk" ? "risk-fill" : ""}`} style={{width: `${Math.max(0, Math.min(100, result.failure_probability_percentage))}%`}}/></div>
                <div className="threshold-row"><span>0%</span><span>Threshold {Number(result.threshold).toFixed(2)}</span><span>100%</span></div>
                <div className="recommendation"><div><Wrench size={17}/><b>Recommended action</b></div><p>{result.recommendation}</p></div>
                <div className="model-response">Model: <b>{result.model}</b></div>
              </> : <div className="empty-result"><div className="empty-graphic"><Gauge size={35}/></div><b>Awaiting machine data</b><p>Complete the operating parameters and run an analysis to see the model's result here.</p></div>}
            </section>
            <div className="info-note"><AlertTriangle size={16}/><p><b>Decision support only.</b> Predictions are estimates from a machine-learning model and should be reviewed by qualified maintenance personnel.</p></div>
          </aside>
        </div>}

        {page === "Prediction History" && <section className="panel history-panel">
          <div className="panel-heading"><div><h3>Prediction records</h3><p>Recent assessments saved locally in this browser.</p></div><span className="period-label">{history.length} RECORDS</span></div>
          {history.length ? <div className="table-wrap"><table><thead><tr><th>DATE & TIME</th><th>MACHINE TYPE</th><th>FAILURE PROBABILITY</th><th>THRESHOLD</th><th>CLASSIFICATION</th></tr></thead><tbody>
            {history.map((x, i) => <tr key={i}><td>{new Date(x.created_at).toLocaleString()}</td><td>Type {x.machine_type}</td><td><b>{Number(x.failure_probability_percentage).toFixed(1)}%</b></td><td>{Number(x.threshold).toFixed(2)}</td><td><span className={`pill ${x.prediction === "Failure Risk" ? "danger" : "safe"}`}>{x.prediction}</span></td></tr>)}
          </tbody></table></div> : <EmptyState text="Your prediction history will appear here after you run your first machine assessment."/>}
        </section>}

        <footer className="footer"><span>© 2026 ForgeSense Predictive Maintenance AI</span><span><span className={`status-dot ${apiStatus === "Online" ? "online" : "offline"}`}/> API {apiStatus} <span className="footer-divider">·</span> Built with React + FastAPI + Random Forest</span></footer>
      </div>
    </main>
  </div>;
}

function EmptyState({ text }) {
  return <div className="empty-state"><div><Search size={21}/></div><p>{text}</p></div>;
}