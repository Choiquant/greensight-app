import { useState, useEffect, createContext, useContext, useCallback } from "react";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Area, AreaChart, Legend, LineChart, Line
} from "recharts";

const API = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api";

// ============================================================
// AUTH
// ============================================================
const AuthCtx = createContext(null);
function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("skai_token"));
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("skai_user")); } catch { return null; } });
  const [company, setCompany] = useState(() => localStorage.getItem("skai_company"));
  const login = async (username, password) => {
    const r = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const d = await r.json(); if (!r.ok) throw new Error(d.error || "Erro");
    localStorage.setItem("skai_token", d.token); localStorage.setItem("skai_user", JSON.stringify(d.user)); localStorage.setItem("skai_company", d.company);
    setToken(d.token); setUser(d.user); setCompany(d.company);
  };
  const logout = () => { fetch(`${API}/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    ["skai_token","skai_user","skai_company"].forEach(k => localStorage.removeItem(k)); setToken(null); setUser(null); setCompany(null); };
  const authFetch = useCallback(async (ep, opts = {}) => {
    const r = await fetch(`${API}${ep}`, { ...opts, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(opts.headers || {}) } });
    if (r.status === 401) { logout(); throw new Error("Sessão expirada"); } if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
  }, [token]);
  return <AuthCtx.Provider value={{ token, user, company, login, logout, authFetch, isAuth: !!token }}>{children}</AuthCtx.Provider>;
}
const useAuth = () => useContext(AuthCtx);

function useApi(ep, deps = []) {
  const { authFetch, isAuth } = useAuth(); const [data, setData] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(null);
  useEffect(() => { if (!isAuth || !ep) { setLoading(false); return; } let c = false; setLoading(true);
    authFetch(ep).then(d => { if (!c) { setData(d); setError(null); } }).catch(e => { if (!c) setError(e.message); }).finally(() => { if (!c) setLoading(false); });
    return () => { c = true; }; }, [ep, isAuth, ...deps]);
  return { data, loading, error };
}

// ============================================================
// HELPERS
// ============================================================
const fmt = v => `R$ ${(v||0).toLocaleString("pt-BR",{minimumFractionDigits:0})}`;
const fmtK = v => v>=1e6?`${(v/1e6).toFixed(1)}M`:v>=1e3?`${(v/1e3).toFixed(0)}K`:v?.toString()||"0";
const pct = (v,t) => t?Math.round((v/t)*100):0;
const PALETTE = ["#4a7c6f","#c4956a","#7a6b99","#5a8fa8","#c47a7a","#8aaa5a","#aa7a5a","#6a8a9a","#9a8a5a","#8a6a7a","#5a9a7a","#aa8a6a"];
const COR_MAP = {MARINHO:"#2c4a7c",PRETO:"#2a2a2e",BRANCO:"#d8d4cf",VERDE:"#3a7a5a",NATURAL:"#baa88a",MARROM:"#6a4a3a",AZUL:"#3a6a9c",ROSA:"#c48a9a",VINHO:"#7a3a5a",AMARELO:"#c4a842",BEGE:"#c4b09a",VERMELHO:"#b04040",CINZA:"#7a7a7a","VERDE TROPICAL":"#2d8a5e","PESSEGO":"#e8a87c","VERDE PISTACHE":"#8cb868","TELHA":"#b86848","OFF WHITE":"#e8e0d4","MOSTARDA":"#c4a030"};
const getCor = n => COR_MAP[n?.toUpperCase()]||PALETTE[Math.abs(hash(n||""))%PALETTE.length];
const hash = s => { let h=0; for(let i=0;i<s.length;i++) h=((h<<5)-h+s.charCodeAt(i))|0; return h; };
const STATUS_COLORS = { CRITICO:"#c45a5a", ATENCAO:"#c49a40", OK:"#4a8a60", EXCESSO:"#4a7aaa" };

const T = { bg:"#f5f3f0", surface:"#ffffff", surfaceAlt:"#faf9f7", border:"#e8e4df", borderLight:"#f0ede8",
  accent:"#4a7c6f", accentLight:"#e8f0ec", accentDark:"#3a6258", text:"#2a2826", textMid:"#6a6460", textLight:"#9a9490",
  green:"#4a8a60", red:"#c45a5a", blue:"#4a7aaa", amber:"#c49a40",
  shadow:"0 1px 3px rgba(0,0,0,0.06)", shadowLg:"0 4px 12px rgba(0,0,0,0.08)" };

// ============================================================
// LOGIN
// ============================================================
function LoginScreen() {
  const { login } = useAuth(); const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState(""); const [ld, setLd] = useState(false);
  const go = async (e) => { e?.preventDefault(); setErr(""); setLd(true); try { await login(u,p); } catch(e) { setErr(e.message); } finally { setLd(false); } };
  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${T.bg} 0%,#ece8e2 100%)`,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif"}}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
      <div style={{width:400,background:T.surface,borderRadius:20,boxShadow:T.shadowLg,padding:"48px 40px",border:`1px solid ${T.border}`}}>
        <div style={{textAlign:"center",marginBottom:36}}>
          <div style={{width:56,height:56,borderRadius:14,background:T.accent,display:"inline-flex",alignItems:"center",justifyContent:"center",marginBottom:16}}>
            <span style={{fontSize:24,fontWeight:700,color:"#fff",fontFamily:"'Playfair Display',serif"}}>B</span></div>
          <h1 style={{fontSize:28,fontWeight:700,fontFamily:"'Playfair Display',serif",color:T.text,margin:"0 0 4px"}}>Bizu</h1>
          <p style={{fontSize:13,color:T.textLight,margin:0}}>Dashboard Analytics</p></div>
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div><label style={{fontSize:12,fontWeight:500,color:T.textMid,display:"block",marginBottom:6}}>Usuário</label>
            <input value={u} onChange={e=>setU(e.target.value)} placeholder="seu.usuario" style={{width:"100%",padding:"12px 16px",borderRadius:10,border:`1px solid ${T.border}`,fontSize:14,color:T.text,background:T.surfaceAlt,outline:"none",boxSizing:"border-box"}}/></div>
          <div><label style={{fontSize:12,fontWeight:500,color:T.textMid,display:"block",marginBottom:6}}>Senha</label>
            <input value={p} onChange={e=>setP(e.target.value)} type="password" placeholder="••••••••" onKeyDown={e=>{if(e.key==="Enter")go(e)}}
              style={{width:"100%",padding:"12px 16px",borderRadius:10,border:`1px solid ${T.border}`,fontSize:14,color:T.text,background:T.surfaceAlt,outline:"none",boxSizing:"border-box"}}/></div>
          {err&&<div style={{fontSize:13,color:T.red,background:"#fef2f2",padding:"10px 14px",borderRadius:8}}>{err}</div>}
          <button onClick={go} disabled={ld} style={{padding:"13px",borderRadius:10,border:"none",background:T.accent,color:"#fff",fontSize:14,fontWeight:600,cursor:ld?"wait":"pointer",opacity:ld?0.7:1,marginTop:4}}>
            {ld?"Conectando...":"Entrar"}</button></div></div></div>);
}

// ============================================================
// UI COMPONENTS
// ============================================================
function KPI({label,value,sub,color}) {
  return (<div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,padding:"18px 22px",flex:1,minWidth:140,boxShadow:T.shadow,position:"relative",overflow:"hidden"}}>
    <div style={{position:"absolute",top:0,left:0,width:3,height:"100%",background:color||T.accent}}/>
    <div style={{fontSize:10,color:T.textLight,textTransform:"uppercase",letterSpacing:1.8,fontWeight:600,marginBottom:6}}>{label}</div>
    <div style={{fontSize:22,fontWeight:700,color:T.text,fontFamily:"'Playfair Display',serif"}}>{value}</div>
    {sub&&<div style={{fontSize:11,color:color||T.accent,marginTop:4,fontWeight:500}}>{sub}</div>}</div>);
}
function Card({children,title,icon,style,onClick}) {
  return (<div onClick={onClick} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,padding:22,boxShadow:T.shadow,cursor:onClick?"pointer":"default",...style}}>
    {title&&<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16}}>
      {icon&&<span style={{fontSize:13,opacity:0.5}}>{icon}</span>}
      <span style={{fontSize:12,fontWeight:600,color:T.text,textTransform:"uppercase",letterSpacing:0.8}}>{title}</span>
      <div style={{flex:1,height:1,background:T.borderLight}}/></div>}{children}</div>);
}
function LS({loading,error,children}) {
  if(loading) return <div style={{padding:40,textAlign:"center",color:T.textLight,fontSize:13}}>Carregando...</div>;
  if(error) return <div style={{padding:40,textAlign:"center",color:T.red,fontSize:13}}>Erro: {error}</div>;
  return children;
}
function Chip({label,active,onClear}) {
  if(!active) return null;
  return (<span style={{display:"inline-flex",alignItems:"center",gap:6,padding:"4px 12px",borderRadius:20,fontSize:11,fontWeight:500,background:T.accentLight,color:T.accent,border:`1px solid ${T.accent}33`}}>
    {label}<span onClick={onClear} style={{cursor:"pointer",fontWeight:700,fontSize:14,lineHeight:1}}>×</span></span>);
}
function Badge({text,color}) {
  return <span style={{fontSize:9,fontWeight:700,padding:"3px 8px",borderRadius:12,background:color+"22",color:color,whiteSpace:"nowrap"}}>{text}</span>;
}
function PBar({value,max,color}) {
  const p=Math.min((value/(max||1))*100,120);
  return (<div style={{background:T.borderLight,borderRadius:4,height:6,width:"100%",overflow:"hidden"}}>
    <div style={{width:`${Math.min(p,100)}%`,height:"100%",borderRadius:4,background:color||T.accent,transition:"width 0.8s"}}/></div>);
}
const CTip = ({active,payload,label}) => {
  if(!active||!payload) return null;
  return (<div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:10,padding:"10px 14px",fontSize:12,boxShadow:T.shadowLg}}>
    <div style={{color:T.text,fontWeight:600,marginBottom:4}}>{label}</div>
    {payload.map((p,i)=><div key={i} style={{color:p.color||T.textMid}}>{p.name}: {typeof p.value==="number"&&p.value>100?fmt(p.value):p.value}</div>)}</div>);
};

// ============================================================
// TAB: VENDAS — pie cor + pie cat + daily chart + cross-filter
// ============================================================
function TabVendas({q, onFilter}) {
  const d = useApi(`/vendas/mensal?${q}`);
  const diario = useApi(`/vendas/diario?${q}`);
  const cores = useApi(`/vendas/por-cor?${q}`);
  const cats = useApi(`/vendas/por-categoria?${q}`);
  const fp = useApi(`/vendas/forma-pagamento?${q}`);
  const tot = d.data?.reduce((a,m)=>({b:a.b+(m.faturamento_bruto||0),l:a.l+(m.faturamento_liquido||0),v:a.v+(m.qtd_vendas||0),p:a.p+(m.volume_pecas||0),desc:a.desc+(m.desconto_total||0)}),{b:0,l:0,v:0,p:0,desc:0})||{};
  return (<LS loading={d.loading} error={d.error}><div style={{display:"flex",flexDirection:"column",gap:20}}>
    <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
      <KPI label="Fat. Bruto" value={fmt(tot.b)} sub={`${tot.v} vendas`}/>
      <KPI label="Fat. Líquido" value={fmt(tot.l)} color={T.green}/>
      <KPI label="Desconto" value={fmt(tot.desc)} sub={`${pct(tot.desc,tot.b)}%`} color={T.amber}/>
      <KPI label="Ticket Médio" value={fmt(tot.v?tot.b/tot.v:0)} color={T.blue}/>
      <KPI label="Peças Vendidas" value={(tot.p||0).toLocaleString("pt-BR")} color={T.accent}/>
    </div>

    {/* Row 1: Monthly evolution + Pie charts */}
    <div style={{display:"grid",gridTemplateColumns:"3fr 1fr",gap:20}}>
      <Card title="Evolução Mensal" icon="◆">
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={d.data||[]}>
            <defs><linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={T.accent} stopOpacity={0.2}/><stop offset="95%" stopColor={T.accent} stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="mes" tick={{fill:T.textLight,fontSize:10}} axisLine={{stroke:T.border}}/>
            <YAxis yAxisId="left" tick={{fill:T.textLight,fontSize:10}} axisLine={{stroke:T.border}} tickFormatter={fmtK}/>
            <YAxis yAxisId="right" orientation="right" tick={{fill:T.textLight,fontSize:10}} axisLine={{stroke:T.border}}/>
            <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:10}}/>
            <Area yAxisId="left" type="monotone" dataKey="faturamento_bruto" name="Bruto" stroke={T.accent} fill="url(#gB)" strokeWidth={2}/>
            <Area yAxisId="left" type="monotone" dataKey="faturamento_liquido" name="Líquido" stroke={T.green} fill="none" strokeWidth={1.5} strokeDasharray="4 4"/>
            <Line yAxisId="right" type="monotone" dataKey="volume_pecas" name="Peças" stroke={T.amber} strokeWidth={2} dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </Card>
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        {/* Pie Cor — clickable cross-filter */}
        <Card title="Por Cor" icon="◇">
          <LS loading={cores.loading} error={cores.error}>
            <ResponsiveContainer width="100%" height={130}>
              <PieChart><Pie data={(cores.data||[]).slice(0,10)} dataKey="faturamento_total" nameKey="cor" cx="50%" cy="50%" innerRadius={30} outerRadius={52} paddingAngle={2}
                onClick={(d)=>{if(d?.cor) onFilter("cor",d.cor);}}>
                {(cores.data||[]).slice(0,10).map((c,i)=><Cell key={i} fill={getCor(c.cor)} cursor="pointer"/>)}</Pie>
                <Tooltip content={<CTip/>}/></PieChart>
            </ResponsiveContainer>
            <div style={{display:"flex",flexWrap:"wrap",gap:3,justifyContent:"center"}}>
              {(cores.data||[]).slice(0,8).map((c,i)=><span key={i} onClick={()=>onFilter("cor",c.cor)}
                style={{display:"flex",alignItems:"center",gap:3,fontSize:8,color:T.textMid,cursor:"pointer",padding:"1px 4px",borderRadius:4}}
                onMouseEnter={e=>e.currentTarget.style.background=T.accentLight} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <span style={{width:6,height:6,borderRadius:2,background:getCor(c.cor),display:"inline-block"}}/>{c.cor}</span>)}</div>
          </LS></Card>
        {/* Pie Categoria — clickable cross-filter */}
        <Card title="Por Categoria" icon="▣">
          <LS loading={cats.loading} error={cats.error}>
            <ResponsiveContainer width="100%" height={130}>
              <PieChart><Pie data={(cats.data||[]).slice(0,8)} dataKey="faturamento_total" nameKey="categoria" cx="50%" cy="50%" innerRadius={30} outerRadius={52} paddingAngle={2}
                onClick={(d)=>{if(d?.categoria) onFilter("categoria",d.categoria);}}>
                {(cats.data||[]).slice(0,8).map((_,i)=><Cell key={i} fill={PALETTE[i%PALETTE.length]} cursor="pointer"/>)}</Pie>
                <Tooltip content={<CTip/>}/></PieChart>
            </ResponsiveContainer>
            <div style={{display:"flex",flexWrap:"wrap",gap:3,justifyContent:"center"}}>
              {(cats.data||[]).slice(0,6).map((c,i)=><span key={i} onClick={()=>onFilter("categoria",c.categoria)}
                style={{display:"flex",alignItems:"center",gap:3,fontSize:8,color:T.textMid,cursor:"pointer",padding:"1px 4px",borderRadius:4}}
                onMouseEnter={e=>e.currentTarget.style.background=T.accentLight} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <span style={{width:6,height:6,borderRadius:2,background:PALETTE[i%PALETTE.length],display:"inline-block"}}/>{c.categoria}</span>)}</div>
          </LS></Card>
      </div>
    </div>

    {/* Row 2: Daily sales + Forma pgto */}
    <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:20}}>
      <Card title="Vendas Diárias" icon="◈">
        <LS loading={diario.loading} error={diario.error}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={diario.data||[]}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
              <XAxis dataKey="dia" tick={{fill:T.textLight,fontSize:8}} angle={-45} textAnchor="end" height={55} interval={Math.max(0,Math.floor((diario.data||[]).length/30))}/>
              <YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
              <Tooltip content={<CTip/>}/>
              <Bar dataKey="faturamento_bruto" name="Faturamento" fill={T.accent} radius={[2,2,0,0]} maxBarSize={8}/>
            </BarChart>
          </ResponsiveContainer>
        </LS>
      </Card>
      <Card title="Forma de Pagamento" icon="$">
        <LS loading={fp.loading} error={fp.error}>
          {(fp.data||[]).map((f,i)=>{const tot=(fp.data||[]).reduce((s,x)=>s+(x.faturamento||0),0);
            return (<div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:i<(fp.data||[]).length-1?`1px solid ${T.borderLight}`:undefined}}>
              <div style={{fontSize:12,color:T.text,fontWeight:500}}>{f.forma_pagamento||"Outro"}</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:60,background:T.borderLight,borderRadius:3,height:5}}><div style={{width:`${pct(f.faturamento,tot)}%`,height:"100%",borderRadius:3,background:PALETTE[i%PALETTE.length]}}/></div>
                <span style={{fontSize:11,color:T.accent,fontWeight:600,minWidth:50,textAlign:"right"}}>{fmtK(f.faturamento)}</span></div></div>);})}
        </LS>
      </Card>
    </div>
  </div></LS>);
}

// ============================================================
// TAB: PRODUTOS — removed subcategoria
// ============================================================
function TabProdutos({q,onFilter}) {
  const prods = useApi(`/vendas/por-produto?${q}&limit=15`);
  const cores = useApi(`/vendas/por-cor?${q}`);
  const cats = useApi(`/vendas/por-categoria?${q}`);
  const mats = useApi(`/vendas/por-material?${q}`);
  const devs = useApi(`/vendas/devolucoes?${q}`);
  return (<div style={{display:"flex",flexDirection:"column",gap:20}}>
    <Card title="Top Produtos" icon="◆">
      <LS loading={prods.loading} error={prods.error}>
        <ResponsiveContainer width="100%" height={Math.max(300,(prods.data||[]).length*32)}>
          <BarChart data={prods.data||[]} layout="vertical" margin={{left:20}}
            onClick={e=>{if(e?.activePayload?.[0]) onFilter("produto",e.activePayload[0].payload.produto_id);}}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight} horizontal={false}/>
            <XAxis type="number" tick={{fill:T.textLight,fontSize:10}} axisLine={{stroke:T.border}} tickFormatter={fmtK}/>
            <YAxis type="category" dataKey="produto_nome" tick={{fill:T.textMid,fontSize:10}} width={180} axisLine={{stroke:T.border}}/>
            <Tooltip content={<CTip/>}/><Bar dataKey="faturamento_total" name="Faturamento" radius={[0,6,6,0]} fill={T.accent} cursor="pointer"/></BarChart>
        </ResponsiveContainer></LS></Card>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:20}}>
      <Card title="Por Cor" icon="◇">
        <LS loading={cores.loading} error={cores.error}>
          <ResponsiveContainer width="100%" height={Math.max(200,(cores.data||[]).slice(0,10).length*26)}>
            <BarChart data={(cores.data||[]).slice(0,10)} layout="vertical" onClick={e=>{if(e?.activePayload?.[0]) onFilter("cor",e.activePayload[0].payload.cor);}}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight} horizontal={false}/>
              <XAxis type="number" tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
              <YAxis type="category" dataKey="cor" tick={{fill:T.textMid,fontSize:10}} width={90}/>
              <Tooltip content={<CTip/>}/><Bar dataKey="faturamento_total" name="Fat." radius={[0,5,5,0]} cursor="pointer">
                {(cores.data||[]).slice(0,10).map((c,i)=><Cell key={i} fill={getCor(c.cor)}/>)}</Bar></BarChart>
          </ResponsiveContainer></LS></Card>
      <Card title="Por Material/Tecido" icon="◈">
        <LS loading={mats.loading} error={mats.error}>
          <ResponsiveContainer width="100%" height={Math.max(200,(mats.data||[]).slice(0,8).length*26)}>
            <BarChart data={(mats.data||[]).slice(0,8)} layout="vertical" onClick={e=>{if(e?.activePayload?.[0]) onFilter("material",e.activePayload[0].payload.material);}}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight} horizontal={false}/>
              <XAxis type="number" tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
              <YAxis type="category" dataKey="material" tick={{fill:T.textMid,fontSize:10}} width={80}/>
              <Tooltip content={<CTip/>}/><Bar dataKey="faturamento_total" name="Fat." radius={[0,5,5,0]} fill={T.blue} cursor="pointer"/></BarChart>
          </ResponsiveContainer></LS></Card>
      <Card title="Devoluções" icon="↩">
        <LS loading={devs.loading} error={devs.error}>
          {(devs.data||[]).slice(0,8).map((d,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"7px 4px",borderBottom:`1px solid ${T.borderLight}`}}>
              <span style={{fontSize:11,color:T.text}}>{d.produto_nome?.slice(0,25)}</span>
              <div style={{display:"flex",gap:8}}>
                <span style={{fontSize:10,color:T.textLight}}>{d.volume_devolvido} pç</span>
                <span style={{fontSize:11,fontWeight:600,color:T.red}}>{fmt(d.valor_devolvido)}</span></div></div>))}
        </LS></Card>
    </div>
    {/* Treemap-style categories */}
    <Card title="Categorias" icon="▣">
      <LS loading={cats.loading} error={cats.error}>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {(cats.data||[]).map((c,i)=>{const tot=(cats.data||[]).reduce((s,x)=>s+x.faturamento_total,0);
            return (<div key={i} onClick={()=>onFilter("categoria",c.categoria)}
              style={{background:PALETTE[i%PALETTE.length],borderRadius:10,padding:"12px 14px",minWidth:80,minHeight:60,cursor:"pointer",
                flex:`${Math.max(40,(c.faturamento_total/(tot||1))*100)} 0 0`,transition:"transform 0.15s"}}
              onMouseEnter={e=>e.currentTarget.style.transform="scale(1.03)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
              <div style={{fontSize:11,fontWeight:700,color:"#fff"}}>{c.categoria}</div>
              <div style={{fontSize:15,fontWeight:700,color:"#fff",fontFamily:"'Playfair Display',serif"}}>{fmtK(c.faturamento_total)}</div>
              <div style={{fontSize:9,color:"rgba(255,255,255,0.75)"}}>{c.volume_total} pç</div></div>);})}
        </div></LS></Card>
  </div>);
}

// ============================================================
// TAB: TENDÊNCIAS
// ============================================================
function TabTendencias({q}) {
  const [modo,setModo]=useState("faturamento");
  const [subTab,setSubTab]=useState("categoria");
  const tc=useApi(`/tendencia/categoria?${q}`);
  const tr=useApi(`/tendencia/cor?${q}`);
  const tp=useApi(`/tendencia/produto?${q}`);
  const rv=useApi(`/tendencia/ranking-variacao?${q}`);
  const vf=modo==="faturamento"?"faturamento":"volume";
  const pivot=(raw,key,vf)=>{if(!raw)return[];const ms=[...new Set(raw.map(r=>r.mes))].sort();const its=[...new Set(raw.map(r=>r[key]))];
    return ms.map(m=>{const row={mes:m};its.forEach(it=>{const f=raw.find(r=>r.mes===m&&r[key]===it);row[it]=f?f[vf]:0;});return row;});};
  const topProds = tp.data ? [...new Set(tp.data.map(r=>r.produto_nome))].slice(0,10) : [];
  const prodP = pivot(tp.data?.filter(r=>topProds.includes(r.produto_nome)),"produto_nome",vf);
  const catP=pivot(tc.data,"categoria",vf);
  const corP=pivot(tr.data,"cor",vf);
  const catK=tc.data?[...new Set(tc.data.map(r=>r.categoria))]:[];
  const corK=tr.data?[...new Set(tr.data.map(r=>r.cor))].slice(0,10):[];
  const latestMonth = rv.data?.[0]?.mes;
  const latestRanking = (rv.data||[]).filter(r=>r.mes===latestMonth);

  return (<div style={{display:"flex",flexDirection:"column",gap:20}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{display:"flex",background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
        {["categoria","cor","produto"].map(t=>(
          <button key={t} onClick={()=>setSubTab(t)} style={{padding:"8px 18px",border:"none",cursor:"pointer",fontSize:12,fontWeight:500,
            background:subTab===t?T.accent:"transparent",color:subTab===t?"#fff":T.textMid}}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
      </div>
      <div style={{display:"flex",background:T.surfaceAlt,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
        {["faturamento","volume"].map(m=>(
          <button key={m} onClick={()=>setModo(m)} style={{padding:"8px 18px",border:"none",cursor:"pointer",fontSize:12,fontWeight:500,
            background:modo===m?T.accent:"transparent",color:modo===m?"#fff":T.textMid}}>{m==="faturamento"?"R$":"Peças"}</button>))}
      </div>
    </div>
    {subTab==="categoria"&&<Card title="Tendência por Categoria" icon="◆"><LS loading={tc.loading} error={tc.error}>
      <ResponsiveContainer width="100%" height={350}><AreaChart data={catP}><CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
        <XAxis dataKey="mes" tick={{fill:T.textLight,fontSize:10}}/><YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
        <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:10}}/>
        {catK.map((k,i)=><Area key={k} type="monotone" dataKey={k} stackId="1" stroke={PALETTE[i%PALETTE.length]} fill={PALETTE[i%PALETTE.length]} fillOpacity={0.6}/>)}</AreaChart>
      </ResponsiveContainer></LS></Card>}
    {subTab==="cor"&&<Card title="Tendência por Cor" icon="◇"><LS loading={tr.loading} error={tr.error}>
      <ResponsiveContainer width="100%" height={350}><AreaChart data={corP}><CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
        <XAxis dataKey="mes" tick={{fill:T.textLight,fontSize:10}}/><YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
        <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:10}}/>
        {corK.map((k,i)=><Area key={k} type="monotone" dataKey={k} stackId="1" stroke={getCor(k)} fill={getCor(k)} fillOpacity={0.7}/>)}</AreaChart>
      </ResponsiveContainer></LS></Card>}
    {subTab==="produto"&&<Card title="Top 10 Produtos (mês a mês)" icon="↗"><LS loading={tp.loading} error={tp.error}>
      <ResponsiveContainer width="100%" height={350}><LineChart data={prodP}><CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
        <XAxis dataKey="mes" tick={{fill:T.textLight,fontSize:10}}/><YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
        <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:9}}/>
        {topProds.map((k,i)=><Line key={k} type="monotone" dataKey={k} stroke={PALETTE[i%PALETTE.length]} strokeWidth={2} dot={false}/>)}</LineChart>
      </ResponsiveContainer></LS></Card>}
    <Card title={`Ranking ${latestMonth||""} — Variação`} icon="↕"><LS loading={rv.loading} error={rv.error}>
      <div style={{display:"grid",gridTemplateColumns:"40px 1fr 100px 80px 60px",gap:8,padding:"6px 8px",fontSize:10,color:T.textLight,textTransform:"uppercase",borderBottom:`1px solid ${T.border}`}}>
        <span>#</span><span>Produto</span><span>Faturamento</span><span>Posição</span><span>Var.</span></div>
      {latestRanking.slice(0,15).map((r,i)=>{
        const diff=r.posicao_anterior?r.posicao_anterior-r.posicao:0;
        const arrow=diff>0?"↑":diff<0?"↓":"=";
        const color=diff>0?T.green:diff<0?T.red:T.textLight;
        return (<div key={i} style={{display:"grid",gridTemplateColumns:"40px 1fr 100px 80px 60px",gap:8,padding:"8px 8px",background:i%2===0?T.surfaceAlt:"transparent",borderRadius:6}}>
          <span style={{fontSize:12,fontWeight:700,color:T.accent}}>{r.posicao}</span>
          <span style={{fontSize:12,color:T.text}}>{r.produto_nome?.slice(0,30)}</span>
          <span style={{fontSize:12,fontWeight:600,color:T.accent}}>{fmt(r.faturamento)}</span>
          <span style={{fontSize:11,color:T.textMid}}>{r.posicao_anterior||"—"} → {r.posicao}</span>
          <span style={{fontSize:14,fontWeight:700,color}}>{arrow} {Math.abs(diff)||""}</span></div>);})}
    </LS></Card>
  </div>);
}

// ============================================================
// TAB: CLIENTES
// ============================================================
function TabClientes({q,onFilter}) {
  const top=useApi(`/clientes/top?${q}&limit=50`);
  const reg=useApi(`/clientes/por-regiao?${q}`);
  const inat=useApi(`/clientes/inativos?dias=180&limit=20`);
  const [selClient,setSelClient]=useState(null);
  const perfil=useApi(selClient?`/clientes/${selClient}/perfil`:null,[selClient]);
  const tot=top.data?.reduce((a,c)=>({c:a.c+c.total_compras,q:a.q+c.qtd_compras}),{c:0,q:0})||{};
  return (<div style={{display:"flex",flexDirection:"column",gap:20}}>
    <LS loading={top.loading} error={top.error}><div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
      <KPI label="Clientes" value={top.data?.length||0}/>
      <KPI label="Faturamento" value={fmt(tot.c)} color={T.green}/>
      <KPI label="Ticket Médio" value={fmt(tot.q?tot.c/tot.q:0)} color={T.blue}/>
      <KPI label="Inativos (6m+)" value={inat.data?.length||"..."} color={T.red}/>
    </div></LS>
    <div style={{display:"grid",gridTemplateColumns:selClient?"1fr 1fr 300px":"1fr 1fr",gap:20}}>
      <Card title="Top Clientes" icon="◆" style={{maxHeight:500,overflow:"auto"}}>
        <LS loading={top.loading} error={top.error}>
          {(top.data||[]).slice(0,20).map((c,i)=>(
            <div key={i} onClick={()=>{onFilter("cliente",c.cliente_id);setSelClient(c.cliente_id);}}
              style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 6px",borderBottom:`1px solid ${T.borderLight}`,cursor:"pointer",borderRadius:6}}
              onMouseEnter={e=>e.currentTarget.style.background=T.surfaceAlt} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <div><div style={{fontSize:12,fontWeight:600,color:T.text}}>{i+1}. {c.cliente_nome?.slice(0,28)}</div>
                <div style={{fontSize:10,color:T.textLight}}>{c.cidade||"—"},{c.uf||""} · {c.qtd_compras}x · Freq:{c.freq_anual}/ano</div>
                {c.dias_sem_compra>180&&<Badge text={`${c.dias_sem_compra}d inativo`} color={T.red}/>}</div>
              <div style={{fontSize:14,fontWeight:700,color:T.accent,fontFamily:"'Playfair Display',serif"}}>{fmt(c.total_compras)}</div></div>))}
        </LS></Card>
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        <Card title="Por Região" icon="◇"><LS loading={reg.loading} error={reg.error}>
          <ResponsiveContainer width="100%" height={220}><BarChart data={(reg.data||[]).slice(0,8)}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/><XAxis dataKey="cidade" tick={{fill:T.textLight,fontSize:9}} angle={-20} textAnchor="end" height={50}/>
            <YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/><Tooltip content={<CTip/>}/><Bar dataKey="faturamento" name="Fat." radius={[6,6,0,0]} fill={T.accent}/></BarChart>
          </ResponsiveContainer></LS></Card>
        <Card title="Clientes Inativos (6+ meses)" icon="⚠" style={{maxHeight:250,overflow:"auto"}}>
          <LS loading={inat.loading} error={inat.error}>
            {(inat.data||[]).slice(0,10).map((c,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 4px",borderBottom:`1px solid ${T.borderLight}`,fontSize:11}}>
                <div><span style={{fontWeight:600,color:T.text}}>{c.cliente_nome?.slice(0,25)}</span><span style={{color:T.textLight}}> · {c.cidade||"—"}</span></div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}><Badge text={`${c.dias_sem_compra}d`} color={T.red}/>
                  <span style={{fontWeight:600,color:T.accent}}>{fmt(c.faturamento_historico)}</span></div></div>))}
          </LS></Card>
      </div>
      {selClient&&<Card title="Perfil do Cliente" icon="◈"><LS loading={perfil.loading} error={perfil.error}>
        <div style={{marginBottom:16}}><div style={{fontSize:11,color:T.textLight,textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>Categorias Preferidas</div>
          {(perfil.data?.categorias||[]).map((c,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:`1px solid ${T.borderLight}`}}>
              <span style={{fontSize:12,color:T.text}}>{c.categoria}</span><span style={{fontSize:12,fontWeight:600,color:T.accent}}>{fmt(c.faturamento)}</span></div>))}</div>
        <div><div style={{fontSize:11,color:T.textLight,textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>Cores Preferidas</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{(perfil.data?.cores||[]).map((c,i)=>(
            <div key={i} style={{background:getCor(c.cor),borderRadius:8,padding:"8px 12px",minWidth:60,textAlign:"center"}}>
              <div style={{fontSize:10,color:"#fff",fontWeight:600}}>{c.cor}</div><div style={{fontSize:12,color:"#fff",fontWeight:700}}>{fmt(c.faturamento)}</div></div>))}</div></div>
        <button onClick={()=>setSelClient(null)} style={{marginTop:12,width:"100%",padding:8,border:`1px solid ${T.border}`,borderRadius:8,background:"transparent",color:T.textMid,fontSize:11,cursor:"pointer"}}>Fechar perfil</button>
      </LS></Card>}
    </div>
  </div>);
}

// ============================================================
// TAB: ESTOQUE — removed giro por categoria + estoque por categoria
// ============================================================
function TabEstoque({q}) {
  const res=useApi(`/estoque/resumo?${q}`);
  const al=useApi(`/estoque/alertas?limite=5&${q}`);
  const dem=useApi(`/estoque/demanda?${q}`);
  const totSaldo=(res.data||[]).reduce((s,r)=>s+(r.saldo_total||0),0);
  const totSkus=(res.data||[]).reduce((s,r)=>s+(r.qtd_skus||0),0);
  return (<div style={{display:"flex",flexDirection:"column",gap:20}}>
    <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
      <KPI label="SKUs Ativos" value={totSkus.toLocaleString("pt-BR")}/>
      <KPI label="Peças em Estoque" value={totSaldo.toLocaleString("pt-BR")} color={T.green}/>
      <KPI label="Alertas Baixo" value={(al.data||[]).length} sub="saldo ≤ 5" color={T.red}/>
    </div>
    <Card title="Estoque vs Demanda — Cobertura em Dias" icon="⚡">
      <LS loading={dem.loading} error={dem.error}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 80px 80px 80px 80px 90px",gap:8,padding:"6px 8px",fontSize:10,color:T.textLight,textTransform:"uppercase",borderBottom:`1px solid ${T.border}`}}>
          <span>Produto</span><span>Categoria</span><span>Estoque</span><span>Venda/mês</span><span>Cobertura</span><span>Status</span></div>
        {(dem.data||[]).slice(0,25).map((d,i)=>(
          <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 80px 80px 80px 80px 90px",gap:8,padding:"8px 8px",background:i%2===0?T.surfaceAlt:"transparent",borderRadius:6,fontSize:12}}>
            <span style={{color:T.text,fontWeight:500}}>{d.produto_nome?.slice(0,30)}</span>
            <span style={{color:T.textMid}}>{d.categoria}</span>
            <span style={{color:T.text}}>{d.saldo_atual}</span>
            <span style={{color:T.textMid}}>{d.media_mensal}</span>
            <span style={{fontWeight:700,color:STATUS_COLORS[d.status_cobertura]||T.text}}>{d.dias_cobertura>=999?"∞":d.dias_cobertura+"d"}</span>
            <Badge text={d.status_cobertura} color={STATUS_COLORS[d.status_cobertura]||T.textMid}/></div>))}
      </LS></Card>
    <Card title="Alertas de Estoque Baixo" icon="⚠">
      <LS loading={al.loading} error={al.error}>
        {(al.data||[]).map((a,i)=>(
          <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 6px",borderBottom:`1px solid ${T.borderLight}`,fontSize:12}}>
            <div><span style={{color:T.accent,fontWeight:600}}>{a.referencia}</span>
              <span style={{color:T.text}}> {a.produto_nome?.slice(0,25)}</span>
              <span style={{color:T.textLight}}> · {a.cor} · {a.tamanho}</span></div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <span style={{fontWeight:700,color:a.saldo<=2?T.red:T.amber}}>{a.saldo} pç</span>
              <Badge text={a.saldo<=2?"CRÍTICO":"BAIXO"} color={a.saldo<=2?T.red:T.amber}/></div></div>))}
      </LS></Card>
  </div>);
}

// ============================================================
// TAB: VENDEDORAS — all metrics PER MONTH, removed meta
// ============================================================
function TabVendedoras({q,onFilter}) {
  const{data,loading,error}=useApi(`/vendedoras?${q}`);
  const totF=(data||[]).reduce((s,v)=>s+(v.fat_mensal||0),0);
  return (<LS loading={loading} error={error}><div style={{display:"flex",flexDirection:"column",gap:20}}>
    <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
      <KPI label="Vendedoras" value={(data||[]).length}/>
      <KPI label="Fat. Médio/Mês (total)" value={fmt(totF)} color={T.green}/>
      <KPI label="Melhor (média/mês)" value={data?.[0]?.vendedor_nome?.split(" ")[0]||"—"} sub={fmt(data?.[0]?.fat_mensal)}/>
    </div>
    <Card title="Performance Mensal" icon="◇">
      <div style={{display:"grid",gridTemplateColumns:"130px 100px 100px 80px 70px 70px 50px",gap:8,padding:"6px 8px",fontSize:10,color:T.textLight,textTransform:"uppercase",borderBottom:`1px solid ${T.border}`}}>
        <span>Nome</span><span>Fat/Mês</span><span>Ranking</span><span>Ticket M.</span><span>Vendas/m</span><span>Clientes/m</span><span>Meses</span></div>
      {(data||[]).map((v,i)=>(
        <div key={i} onClick={()=>onFilter("vendedor",v.vendedor_id)}
          style={{display:"grid",gridTemplateColumns:"130px 100px 100px 80px 70px 70px 50px",alignItems:"center",gap:8,padding:"10px 8px",
            background:i%2===0?T.surfaceAlt:"transparent",borderRadius:8,cursor:"pointer"}}
          onMouseEnter={e=>e.currentTarget.style.background=T.accentLight} onMouseLeave={e=>e.currentTarget.style.background=i%2===0?T.surfaceAlt:"transparent"}>
          <span style={{fontWeight:600,fontSize:13,color:T.text}}>{v.vendedor_nome?.split(" ")[0]}</span>
          <span style={{fontSize:14,fontWeight:700,color:T.accent,fontFamily:"'Playfair Display',serif"}}>{fmt(v.fat_mensal)}</span>
          <div><PBar value={v.fat_mensal} max={data?.[0]?.fat_mensal||1} color={T.accent}/></div>
          <span style={{fontSize:12,fontWeight:600,color:T.blue,textAlign:"center"}}>{fmt(v.ticket_medio)}</span>
          <span style={{fontSize:12,color:T.text,textAlign:"center"}}>{v.vendas_mes}</span>
          <span style={{fontSize:12,color:T.textMid,textAlign:"center"}}>{v.clientes_mes}</span>
          <span style={{fontSize:11,color:T.textLight,textAlign:"center"}}>{v.meses_ativos}</span>
        </div>))}
    </Card>
    {/* Bar chart of monthly revenue per seller */}
    <Card title="Faturamento Médio Mensal" icon="◆">
      <ResponsiveContainer width="100%" height={Math.max(200,(data||[]).length*36)}>
        <BarChart data={data||[]} layout="vertical" margin={{left:10}}>
          <CartesianGrid strokeDasharray="3 3" stroke={T.borderLight} horizontal={false}/>
          <XAxis type="number" tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
          <YAxis type="category" dataKey="vendedor_nome" tick={{fill:T.textMid,fontSize:11}} width={100}
            tickFormatter={n=>n?.split(" ")[0]||n}/>
          <Tooltip content={<CTip/>}/><Bar dataKey="fat_mensal" name="Fat. Mensal" radius={[0,6,6,0]} fill={T.accent}/></BarChart>
      </ResponsiveContainer></Card>
  </div></LS>);
}

// ============================================================
// TAB: RECEBÍVEIS
// ============================================================
function TabRecebiveis() {
  const res=useApi("/recebiveis/resumo");
  const men=useApi("/recebiveis/mensal");
  const pf=useApi("/recebiveis/por-forma");
  const ag=useApi("/recebiveis/aging");
  const vc=useApi("/recebiveis/vencidos?limit=30");
  const gv=s=>res.data?.find(r=>r.status_parcela===s)?.valor_total||0;
  const gq=s=>res.data?.find(r=>r.status_parcela===s)?.qtd_parcelas||0;
  const AGING_COLORS={"01-30 dias":T.amber,"31-60 dias":"#c48a40","61-90 dias":"#c47040","91-120 dias":"#b04040","120+ dias":"#8a2020"};
  return (<div style={{display:"flex",flexDirection:"column",gap:20}}>
    <LS loading={res.loading} error={res.error}><div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
      <KPI label="Recebido" value={fmt(gv("RECEBIDO"))} sub={`${gq("RECEBIDO")} parcelas`} color={T.green}/>
      <KPI label="A Vencer" value={fmt(gv("A_VENCER"))} sub={`${gq("A_VENCER")} parcelas`} color={T.blue}/>
      <KPI label="Vencido" value={fmt(gv("VENCIDO"))} sub={`${gq("VENCIDO")} parcelas`} color={T.red}/>
      <KPI label="Inadimplência" value={`${pct(gv("VENCIDO"),gv("RECEBIDO")+gv("A_VENCER")+gv("VENCIDO"))}%`} color={T.red}/>
    </div></LS>
    <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:20}}>
      <Card title="Recebíveis por Mês" icon="◈"><LS loading={men.loading} error={men.error}>
        <ResponsiveContainer width="100%" height={280}><BarChart data={men.data||[]}><CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
          <XAxis dataKey="mes" tick={{fill:T.textLight,fontSize:10}}/><YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
          <Tooltip content={<CTip/>}/><Legend wrapperStyle={{fontSize:10}}/>
          <Bar dataKey="recebido" name="Recebido" stackId="a" fill={T.green}/><Bar dataKey="a_vencer" name="A Vencer" stackId="a" fill={T.blue}/>
          <Bar dataKey="vencido" name="Vencido" stackId="a" fill={T.red} radius={[4,4,0,0]}/></BarChart>
        </ResponsiveContainer></LS></Card>
      <div style={{display:"flex",flexDirection:"column",gap:20}}>
        <Card title="Por Forma de Pagamento" icon="$"><LS loading={pf.loading} error={pf.error}>
          {(pf.data||[]).map((f,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"7px 4px",borderBottom:`1px solid ${T.borderLight}`}}>
              <span style={{fontSize:12,color:T.text}}>{f.forma_pagamento||"Outro"}</span>
              <div style={{display:"flex",gap:12,fontSize:11}}>
                <span style={{color:T.green}}>{fmtK(f.recebido)}</span><span style={{color:T.red}}>{fmtK(f.vencido)}</span>
                <span style={{fontWeight:600,color:T.text}}>{fmtK(f.valor_total)}</span></div></div>))}
        </LS></Card>
        <Card title="Aging — Parcelas Vencidas" icon="⏰"><LS loading={ag.loading} error={ag.error}>
          <ResponsiveContainer width="100%" height={150}><BarChart data={ag.data||[]}><CartesianGrid strokeDasharray="3 3" stroke={T.borderLight}/>
            <XAxis dataKey="faixa" tick={{fill:T.textLight,fontSize:9}}/><YAxis tick={{fill:T.textLight,fontSize:10}} tickFormatter={fmtK}/>
            <Tooltip content={<CTip/>}/><Bar dataKey="valor_total" name="Valor" radius={[6,6,0,0]}>
              {(ag.data||[]).map((a,i)=><Cell key={i} fill={AGING_COLORS[a.faixa]||T.red}/>)}</Bar></BarChart>
          </ResponsiveContainer></LS></Card>
      </div>
    </div>
    <Card title="Parcelas Vencidas" icon="⚠" style={{maxHeight:400,overflow:"auto"}}><LS loading={vc.loading} error={vc.error}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 90px 90px 70px 100px 100px",gap:8,padding:"6px 8px",fontSize:10,color:T.textLight,textTransform:"uppercase",borderBottom:`1px solid ${T.border}`}}>
        <span>Cliente</span><span>Valor</span><span>Vencimento</span><span>Atraso</span><span>Forma</span><span>Contato</span></div>
      {(vc.data||[]).slice(0,25).map((v,i)=>(
        <div key={i} style={{display:"grid",gridTemplateColumns:"1fr 90px 90px 70px 100px 100px",gap:8,padding:"8px 8px",background:i%2===0?T.surfaceAlt:"transparent",borderRadius:6,fontSize:12}}>
          <span style={{color:T.text,fontWeight:500}}>{v.cliente_nome?.slice(0,22)}</span>
          <span style={{fontWeight:600,color:T.red}}>{fmt(v.valor)}</span>
          <span style={{color:T.textMid}}>{v.vencimento?.slice(0,10)}</span>
          <span style={{fontWeight:700,color:v.dias_atraso>90?T.red:T.amber}}>{v.dias_atraso}d</span>
          <span style={{color:T.textMid}}>{v.forma_pagamento||"—"}</span>
          <span style={{color:T.textLight,fontSize:10}}>{v.celular||v.fone||"—"}</span></div>))}
    </LS></Card>
  </div>);
}

// ============================================================
// TAB: MARKETING PREMIUM
// ============================================================
function TabMarketing() {
  const { authFetch } = useAuth();
  const [subTab, setSubTab] = useState("integracoes");
  const [integrations, setIntegrations] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Form states for each integration
  const [metaForm, setMetaForm] = useState({ access_token: "", ad_account_id: "", pixel_id: "" });
  const [googleForm, setGoogleForm] = useState({ client_id: "", client_secret: "", refresh_token: "", developer_token: "", customer_id: "" });
  const [whatsappForm, setWhatsappForm] = useState({ access_token: "", phone_number_id: "", waba_id: "" });

  // Persona & WhatsApp preview
  const personas = useApi("/marketing/personas");
  const [recoveryDias, setRecoveryDias] = useState(180);
  const preview = useApi(`/marketing/whatsapp/preview-recovery?dias=${recoveryDias}`, [recoveryDias]);
  const [sendResult, setSendResult] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => { loadIntegrations(); }, []);
  const loadIntegrations = async () => { try { const d = await authFetch("/marketing/integrations"); setIntegrations(d); } catch {} finally { setLoading(false); } };

  const saveIntegration = async (service, creds) => {
    setSaving(true); setTestResult(null);
    try {
      await authFetch(`/marketing/integrations/${service}`, { method: "POST", body: JSON.stringify({ credentials: creds }) });
      await loadIntegrations();
      setTestResult({ service, status: "saved", msg: "Credenciais salvas!" });
    } catch (e) { setTestResult({ service, status: "error", msg: e.message }); }
    finally { setSaving(false); }
  };

  const testIntegration = async (service) => {
    setTestResult(null);
    try {
      const r = await authFetch(`/marketing/integrations/${service}/test`, { method: "POST" });
      setTestResult({ service, status: r.status === "ok" ? "ok" : "error", msg: r.message || r.data?.name || "Conexão OK!" });
    } catch (e) { setTestResult({ service, status: "error", msg: e.message }); }
  };

  const disconnectIntegration = async (service) => {
    try { await authFetch(`/marketing/integrations/${service}`, { method: "DELETE" }); await loadIntegrations(); } catch {}
  };

  const sendRecovery = async () => {
    setSending(true); setSendResult(null);
    try {
      const r = await authFetch("/marketing/whatsapp/send-recovery", { method: "POST", body: JSON.stringify({ dias_inativo: recoveryDias, limit: 10, template_name: "recovery_message" }) });
      setSendResult(r);
    } catch (e) { setSendResult({ error: e.message }); }
    finally { setSending(false); }
  };

  const inputStyle = { width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 13, color: T.text, background: T.surfaceAlt, outline: "none", boxSizing: "border-box" };
  const labelStyle = { fontSize: 11, fontWeight: 600, color: T.textMid, display: "block", marginBottom: 4 };
  const btnStyle = (c) => ({ padding: "10px 20px", borderRadius: 8, border: "none", background: c || T.accent, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" });

  const IntegrationCard = ({ service, title, icon, desc, connected, children }) => (
    <Card title={title} icon={icon} style={{ border: connected ? `2px solid ${T.green}` : `1px solid ${T.border}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: T.textMid }}>{desc}</div>
        {connected ? <Badge text="CONECTADO" color={T.green} /> : <Badge text="DESCONECTADO" color={T.textLight} />}
      </div>
      {children}
      {testResult?.service === service && (
        <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, fontSize: 12,
          background: testResult.status === "ok" || testResult.status === "saved" ? T.accentLight : "#fef2f2",
          color: testResult.status === "ok" || testResult.status === "saved" ? T.green : T.red }}>
          {testResult.msg}
        </div>
      )}
    </Card>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", gap: 2, background: T.surfaceAlt, borderRadius: 8, padding: 3, border: `1px solid ${T.border}`, width: "fit-content" }}>
        {[{ id: "integracoes", label: "Integrações" }, { id: "personas", label: "Personas" }, { id: "whatsapp", label: "WhatsApp Recovery" }].map(t => (
          <button key={t.id} onClick={() => setSubTab(t.id)} style={{ padding: "8px 18px", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 500,
            background: subTab === t.id ? T.accent : "transparent", color: subTab === t.id ? "#fff" : T.textMid }}>{t.label}</button>))}
      </div>

      {/* INTEGRAÇÕES */}
      {subTab === "integracoes" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
          <IntegrationCard service="meta_ads" title="Meta Ads" icon="📘" desc="Facebook + Instagram Ads" connected={integrations.meta_ads?.active}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Access Token</label>
                <input style={inputStyle} value={metaForm.access_token} onChange={e => setMetaForm({ ...metaForm, access_token: e.target.value })} placeholder="EAA..." /></div>
              <div><label style={labelStyle}>Ad Account ID (sem act_)</label>
                <input style={inputStyle} value={metaForm.ad_account_id} onChange={e => setMetaForm({ ...metaForm, ad_account_id: e.target.value })} placeholder="1234567890" /></div>
              <div><label style={labelStyle}>Pixel ID (opcional)</label>
                <input style={inputStyle} value={metaForm.pixel_id} onChange={e => setMetaForm({ ...metaForm, pixel_id: e.target.value })} placeholder="1234567890" /></div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => saveIntegration("meta_ads", metaForm)} disabled={saving} style={btnStyle()}>Salvar</button>
                {integrations.meta_ads?.active && <><button onClick={() => testIntegration("meta_ads")} style={btnStyle(T.blue)}>Testar</button>
                  <button onClick={() => disconnectIntegration("meta_ads")} style={btnStyle(T.red)}>Desconectar</button></>}
              </div>
            </div>
            <div style={{ marginTop: 12, padding: 12, background: T.surfaceAlt, borderRadius: 8, fontSize: 11, color: T.textMid }}>
              <strong>Como obter:</strong> Acesse <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" style={{ color: T.accent }}>developers.facebook.com</a> →
              Criar App → Marketing API → Gerar token com permissões <code>ads_management</code> e <code>ads_read</code></div>
          </IntegrationCard>

          <IntegrationCard service="google_ads" title="Google Ads" icon="🔍" desc="Google Search + Display" connected={integrations.google_ads?.active}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Client ID</label>
                <input style={inputStyle} value={googleForm.client_id} onChange={e => setGoogleForm({ ...googleForm, client_id: e.target.value })} placeholder="xxx.apps.googleusercontent.com" /></div>
              <div><label style={labelStyle}>Client Secret</label>
                <input style={inputStyle} type="password" value={googleForm.client_secret} onChange={e => setGoogleForm({ ...googleForm, client_secret: e.target.value })} /></div>
              <div><label style={labelStyle}>Refresh Token</label>
                <input style={inputStyle} value={googleForm.refresh_token} onChange={e => setGoogleForm({ ...googleForm, refresh_token: e.target.value })} /></div>
              <div><label style={labelStyle}>Developer Token</label>
                <input style={inputStyle} value={googleForm.developer_token} onChange={e => setGoogleForm({ ...googleForm, developer_token: e.target.value })} /></div>
              <div><label style={labelStyle}>Customer ID (sem hífens)</label>
                <input style={inputStyle} value={googleForm.customer_id} onChange={e => setGoogleForm({ ...googleForm, customer_id: e.target.value })} placeholder="1234567890" /></div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => saveIntegration("google_ads", googleForm)} disabled={saving} style={btnStyle()}>Salvar</button>
                {integrations.google_ads?.active && <button onClick={() => disconnectIntegration("google_ads")} style={btnStyle(T.red)}>Desconectar</button>}
              </div>
            </div>
            <div style={{ marginTop: 12, padding: 12, background: T.surfaceAlt, borderRadius: 8, fontSize: 11, color: T.textMid }}>
              <strong>Como obter:</strong> <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" style={{ color: T.accent }}>Google Cloud Console</a> →
              APIs & Services → Credentials → OAuth 2.0. Developer Token via <a href="https://ads.google.com/aw/apicenter" target="_blank" rel="noreferrer" style={{ color: T.accent }}>Google Ads API Center</a></div>
          </IntegrationCard>

          <IntegrationCard service="whatsapp" title="WhatsApp Business" icon="💬" desc="Mensagens + Recovery" connected={integrations.whatsapp?.active}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Access Token (permanente)</label>
                <input style={inputStyle} value={whatsappForm.access_token} onChange={e => setWhatsappForm({ ...whatsappForm, access_token: e.target.value })} placeholder="EAA..." /></div>
              <div><label style={labelStyle}>Phone Number ID</label>
                <input style={inputStyle} value={whatsappForm.phone_number_id} onChange={e => setWhatsappForm({ ...whatsappForm, phone_number_id: e.target.value })} placeholder="1234567890" /></div>
              <div><label style={labelStyle}>WABA ID (WhatsApp Business Account)</label>
                <input style={inputStyle} value={whatsappForm.waba_id} onChange={e => setWhatsappForm({ ...whatsappForm, waba_id: e.target.value })} placeholder="1234567890" /></div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => saveIntegration("whatsapp", whatsappForm)} disabled={saving} style={btnStyle()}>Salvar</button>
                {integrations.whatsapp?.active && <><button onClick={() => testIntegration("whatsapp")} style={btnStyle(T.blue)}>Testar</button>
                  <button onClick={() => disconnectIntegration("whatsapp")} style={btnStyle(T.red)}>Desconectar</button></>}
              </div>
            </div>
            <div style={{ marginTop: 12, padding: 12, background: T.surfaceAlt, borderRadius: 8, fontSize: 11, color: T.textMid }}>
              <strong>Como obter:</strong> <a href="https://business.facebook.com" target="_blank" rel="noreferrer" style={{ color: T.accent }}>Meta Business Suite</a> →
              WhatsApp → Configurações da API → Gerar token permanente. Phone Number ID aparece na configuração do número.</div>
          </IntegrationCard>
        </div>
      )}

      {/* PERSONAS */}
      {subTab === "personas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <LS loading={personas.loading} error={personas.error}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
              {(personas.data?.segments || []).map((s, i) => {
                const colors = { PREMIUM: T.accent, MEDIO: T.blue, ENTRADA: T.amber };
                const icons = { PREMIUM: "👑", MEDIO: "◆", ENTRADA: "○" };
                const segCats = (personas.data?.top_categories || []).filter(c => c.segmento === s.segmento).slice(0, 3);
                const segRegions = (personas.data?.top_regions || []).filter(r => r.segmento === s.segmento).slice(0, 3);
                return (
                  <Card key={i} title={`${icons[s.segmento]||""} ${s.segmento}`} style={{ borderTop: `3px solid ${colors[s.segmento] || T.accent}` }}>
                    <div style={{ display: "flex", gap: 14, marginBottom: 16 }}>
                      <div style={{ textAlign: "center", flex: 1 }}>
                        <div style={{ fontSize: 26, fontWeight: 700, color: colors[s.segmento], fontFamily: "'Playfair Display',serif" }}>{s.qtd_clientes}</div>
                        <div style={{ fontSize: 10, color: T.textLight }}>clientes</div></div>
                      <div style={{ textAlign: "center", flex: 1 }}>
                        <div style={{ fontSize: 18, fontWeight: 700, color: T.text }}>{fmt(s.ticket_medio)}</div>
                        <div style={{ fontSize: 10, color: T.textLight }}>ticket médio</div></div>
                      <div style={{ textAlign: "center", flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: T.text }}>{fmt(s.faturamento_total)}</div>
                        <div style={{ fontSize: 10, color: T.textLight }}>faturamento</div></div>
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 10, color: T.textLight, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Top Categorias</div>
                      {segCats.map((c, j) => (
                        <div key={j} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", fontSize: 11 }}>
                          <span style={{ color: T.text }}>{c.categoria}</span><span style={{ color: T.accent, fontWeight: 600 }}>{fmtK(c.faturamento)}</span></div>
                      ))}
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: T.textLight, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>Top Regiões</div>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {segRegions.map((r, j) => <Badge key={j} text={`${r.uf} (${r.qtd})`} color={colors[s.segmento] || T.accent} />)}
                      </div>
                    </div>
                    {integrations.meta_ads?.active && (
                      <button onClick={() => { /* create audience */ }} style={{ ...btnStyle(colors[s.segmento]), width: "100%", marginTop: 14, fontSize: 11 }}>
                        Criar Audiência Meta Ads</button>
                    )}
                  </Card>
                );
              })}
            </div>
          </LS>
        </div>
      )}

      {/* WHATSAPP RECOVERY */}
      {subTab === "whatsapp" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card title="Configuração de Envio" icon="⚙">
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div><label style={labelStyle}>Dias de inatividade mínimo</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    {[90, 120, 180, 365].map(d => (
                      <button key={d} onClick={() => setRecoveryDias(d)}
                        style={{ ...btnStyle(recoveryDias === d ? T.accent : T.textLight), padding: "8px 14px", fontSize: 12 }}>{d}d</button>
                    ))}
                  </div>
                </div>
                {!integrations.whatsapp?.active && (
                  <div style={{ padding: 14, background: "#fef2f2", borderRadius: 8, fontSize: 12, color: T.red }}>
                    ⚠ WhatsApp Business não conectado. Configure na aba Integrações primeiro.</div>
                )}
                {integrations.whatsapp?.active && (
                  <button onClick={sendRecovery} disabled={sending} style={{ ...btnStyle(), opacity: sending ? 0.6 : 1 }}>
                    {sending ? "Enviando..." : `Enviar para ${(preview.data?.clientes || []).length} clientes`}</button>
                )}
                {sendResult && (
                  <div style={{ padding: 14, background: sendResult.error ? "#fef2f2" : T.accentLight, borderRadius: 8, fontSize: 12 }}>
                    {sendResult.error ? `Erro: ${sendResult.error}` : `✅ ${sendResult.sent} enviados · ${sendResult.errors} erros`}</div>
                )}
              </div>
            </Card>
            <Card title="Bestsellers do Mês (inclusos na msg)" icon="🔥">
              <LS loading={preview.loading} error={preview.error}>
                {(preview.data?.bestsellers || []).map((b, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "7px 4px", borderBottom: `1px solid ${T.borderLight}` }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{i + 1}. {b.descricao?.slice(0, 30)}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: T.accent }}>{fmt(b.fat)}</span></div>
                ))}
              </LS>
            </Card>
          </div>
          <Card title={`Clientes Inativos (${recoveryDias}+ dias)`} icon="📋" style={{ maxHeight: 600, overflow: "auto" }}>
            <LS loading={preview.loading} error={preview.error}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 60px 90px", gap: 6, padding: "6px 4px", fontSize: 10, color: T.textLight, textTransform: "uppercase", borderBottom: `1px solid ${T.border}` }}>
                <span>Cliente</span><span>Fat. Hist.</span><span>Dias</span><span>Celular</span></div>
              {(preview.data?.clientes || []).map((c, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 80px 60px 90px", gap: 6, padding: "8px 4px", background: i % 2 === 0 ? T.surfaceAlt : "transparent", borderRadius: 6, fontSize: 12 }}>
                  <div><div style={{ fontWeight: 500, color: T.text }}>{c.cliente_nome?.slice(0, 22)}</div>
                    <div style={{ fontSize: 10, color: T.textLight }}>{c.cidade || "—"}, {c.uf || ""}</div></div>
                  <span style={{ fontWeight: 600, color: T.accent }}>{fmtK(c.fat_hist)}</span>
                  <Badge text={`${c.dias_sem}d`} color={T.red} />
                  <span style={{ fontSize: 10, color: T.textMid }}>{c.celular || "—"}</span></div>
              ))}
            </LS>
          </Card>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MAIN DASHBOARD
// ============================================================
function Dashboard() {
  const { company, logout } = useAuth();
  const [tab, setTab] = useState("vendas");
  const [loja, setLoja] = useState("todas");
  const [di, setDi] = useState(""); const [df, setDf] = useState("");
  const [cf, setCf] = useState({});
  const lojas = useApi("/lojas");
  const onFilter = (k, v) => setCf(p => ({ ...p, [k]: p[k] === v ? undefined : v }));
  const clearF = k => setCf(p => { const n = { ...p }; delete n[k]; return n; });
  const af = Object.entries(cf).filter(([_, v]) => v);

  const q = [loja !== "todas" ? `loja=${loja}` : "", di ? `data_inicio=${di}` : "", df ? `data_fim=${df}` : "",
    ...Object.entries(cf).filter(([_, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`)].filter(Boolean).join("&");

  const tabs = [
    { id: "vendas", label: "Vendas", icon: "◆" }, { id: "produtos", label: "Produtos", icon: "◇" },
    { id: "tendencias", label: "Tendências", icon: "↗" }, { id: "clientes", label: "Clientes", icon: "◈" },
    { id: "estoque", label: "Estoque", icon: "▣" }, { id: "vendedoras", label: "Vendedoras", icon: "★" },
    { id: "recebiveis", label: "Recebíveis", icon: "$" }, { id: "marketing", label: "Marketing", icon: "🚀" }
  ];

  return (<div style={{ minHeight: "100vh", background: T.bg, color: T.text, fontFamily: "'DM Sans',sans-serif" }}>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
    <header style={{ background: T.surface, borderBottom: `1px solid ${T.border}`, padding: "10px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, boxShadow: T.shadow }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: "#fff", fontFamily: "'Playfair Display',serif" }}>B</div>
        <div><div style={{ fontSize: 16, fontWeight: 700, fontFamily: "'Playfair Display',serif", color: T.text }}>{company || "Bizu"}</div>
          <div style={{ fontSize: 9, color: T.textLight, textTransform: "uppercase", letterSpacing: 2 }}>Dashboard Analytics</div></div></div>
      <nav style={{ display: "flex", gap: 2, background: T.surfaceAlt, borderRadius: 10, padding: 3, border: `1px solid ${T.border}` }}>
        {tabs.map(t => <button key={t.id} onClick={() => setTab(t.id)} style={{ padding: "7px 12px", border: "none", borderRadius: 7, cursor: "pointer", fontSize: 11, fontWeight: 500, transition: "all 0.2s",
          background: tab === t.id ? T.accent : "transparent", color: tab === t.id ? "#fff" : T.textMid }}><span style={{ marginRight: 4, fontSize: 9 }}>{t.icon}</span>{t.label}</button>)}</nav>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="date" value={di} onChange={e => setDi(e.target.value)} style={{ background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text, padding: "5px 10px", fontSize: 11 }} />
        <span style={{ color: T.textLight, fontSize: 11 }}>até</span>
        <input type="date" value={df} onChange={e => setDf(e.target.value)} style={{ background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text, padding: "5px 10px", fontSize: 11 }} />
        <select value={loja} onChange={e => setLoja(e.target.value)} style={{ background: T.surfaceAlt, border: `1px solid ${T.border}`, borderRadius: 8, color: T.text, padding: "5px 10px", fontSize: 11 }}>
          <option value="todas">Todas Lojas</option>
          {(lojas.data || []).map(l => <option key={l.idloja} value={l.idloja}>{l.fantasia || l.loja}</option>)}</select>
        <button onClick={logout} style={{ background: "transparent", border: `1px solid ${T.border}`, borderRadius: 8, color: T.textMid, padding: "5px 12px", fontSize: 11, cursor: "pointer" }}>Sair</button></div>
    </header>
    {af.length > 0 && <div style={{ background: T.accentLight, padding: "8px 28px", display: "flex", gap: 8, alignItems: "center", borderBottom: `1px solid ${T.accent}22` }}>
      <span style={{ fontSize: 11, color: T.accent, fontWeight: 600 }}>Filtros:</span>
      {af.map(([k, v]) => <Chip key={k} label={`${k}: ${v}`} active onClear={() => clearF(k)} />)}
      <button onClick={() => setCf({})} style={{ fontSize: 11, color: T.textMid, background: "transparent", border: "none", cursor: "pointer", textDecoration: "underline" }}>Limpar todos</button></div>}
    <main style={{ padding: "22px 28px", maxWidth: 1440, margin: "0 auto" }}>
      {tab === "vendas" && <TabVendas q={q} onFilter={onFilter} />}
      {tab === "produtos" && <TabProdutos q={q} onFilter={onFilter} />}
      {tab === "tendencias" && <TabTendencias q={q} />}
      {tab === "clientes" && <TabClientes q={q} onFilter={onFilter} />}
      {tab === "estoque" && <TabEstoque q={q} />}
      {tab === "vendedoras" && <TabVendedoras q={q} onFilter={onFilter} />}
      {tab === "recebiveis" && <TabRecebiveis />}
      {tab === "marketing" && <TabMarketing />}
    </main></div>);
}

export default function App() { return <AuthProvider><AppRouter /></AuthProvider>; }
function AppRouter() { const { isAuth } = useAuth(); return isAuth ? <Dashboard /> : <LoginScreen />; }
