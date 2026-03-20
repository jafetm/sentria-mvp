/*
 * SecureAnalytics Platform — MVP
 * SaaS multi-tenant for corporate physical security risk analysis
 * Modules: AUTH, TMPL, AI-V, ANLZ, RESP, AI-E, AI-R, DASH, CONF
 * Uses Anthropic Claude API for AI features
 */
import { useState, useEffect, useCallback, createContext, useContext } from "react";

const AppCtx = createContext(null);
const useApp = () => useContext(AppCtx);
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
const fmt = (d) => d ? new Date(d).toLocaleDateString("es-AR",{day:"2-digit",month:"short",year:"numeric"}) : "—";

// ── Seed Data ───────────────────────────────────────────────────────
const USERS = [
  {id:"u1",email:"admin@demo.com",name:"Carlos Méndez",pw:"admin123",role:"admin",orgId:"o1",status:"active"},
  {id:"u2",email:"laura@demo.com",name:"Laura González",pw:"op123",role:"operator",orgId:"o1",status:"active"},
  {id:"u3",email:"marcos@demo.com",name:"Marcos Ruiz",pw:"op123",role:"operator",orgId:"o1",status:"active"},
];

const INSTALLATION_TYPES = [
  {
    id:"datacenter",
    label:"Data Centers / Centros de Cómputo",
    industry:"Tecnología y Comunicaciones",
    color:"cyan",
    officialRegs:[
      {id:"iso27001",name:"ISO/IEC 27001",desc:"Seguridad de la Información",normCtx:"ISO/IEC 27001:2022 (Sistema de Gestión de Seguridad de la Información — controles de seguridad física A.11, gestión de activos, control de acceso). Prioriza: control de acceso a salas de servidores, monitoreo ambiental (temperatura, humedad), seguridad perimetral multicapa."},
      {id:"tia942",name:"TIA-942",desc:"Infraestructura de Centros de Datos",normCtx:"TIA-942 (estándar de infraestructura de telecomunicaciones para Data Centers — clasificación Tier, redundancia de sistemas, protección contra incendios, control ambiental, redundancia de energía y conectividad)."},
    ]
  },
  {
    id:"residencial",
    label:"Complejos Residenciales / Barrios Privados",
    industry:"Real Estate / Residencial",
    color:"green",
    officialRegs:[
      {id:"nfpa730-res",name:"NFPA 730",desc:"Seguridad de Instalaciones",normCtx:"NFPA 730 (Guía para la Seguridad de Instalaciones — evaluación de vulnerabilidades, seguridad perimetral, control de acceso, iluminación, procedimientos de emergencia). Prioriza: control de acceso vehicular y peatonal, seguridad perimetral, protocolos de visitantes."},
      {id:"nfpa731",name:"NFPA 731",desc:"Sistemas de Seguridad Electrónica",normCtx:"NFPA 731 (Instalación de Sistemas de Seguridad Electrónica — CCTV, alarmas de intrusión, control de acceso electrónico, integración de sistemas). Prioriza: vigilancia electrónica integrada, respuesta a emergencias residenciales."},
    ]
  },
  {
    id:"educacion",
    label:"Establecimientos Educativos (Campus)",
    industry:"Educación",
    color:"amber",
    officialRegs:[
      {id:"nfpa730-edu",name:"NFPA 730",desc:"Seguridad de Instalaciones (Educación)",normCtx:"NFPA 730 (Guía para la Seguridad de Instalaciones aplicada a entornos educativos). Prioriza: control de acceso a edificios y aulas, planes de evacuación, seguridad en perímetro del campus."},
      {id:"asis-school",name:"ASIS School Security",desc:"Guías de Seguridad Escolar",normCtx:"Guías de ASIS International sobre Seguridad Escolar (School Security Guidelines — protección de estudiantes y personal, prevención de violencia, gestión de visitantes, planes de emergencia, protocolos anti-intrusión y lockdown, protección de menores, coordinación con fuerzas de seguridad)."},
    ]
  },
  {
    id:"industrial",
    label:"Plantas Industriales / Manufactura",
    industry:"Industria",
    color:"red",
    officialRegs:[
      {id:"iso45001",name:"ISO 45001",desc:"Seguridad y Salud en el Trabajo",normCtx:"ISO 45001:2018 (Sistema de Gestión de Seguridad y Salud en el Trabajo — identificación de peligros, evaluación de riesgos, controles operacionales, preparación y respuesta ante emergencias). Prioriza: seguridad perimetral industrial, control de acceso a zonas de producción, gestión de materiales peligrosos, protección contra incendios industriales, seguridad de maquinaria."},
      {id:"asis-orm1",name:"ASIS ORM.1",desc:"Gestión de Riesgos y Resiliencia",normCtx:"ASIS ORM.1 (Security Management Standard — gestión de riesgos organizacionales, resiliencia, protección de activos críticos). Prioriza: protocolos de emergencia y evacuación, seguridad de carga y logística."},
    ]
  },
  {
    id:"retail",
    label:"Centros Comerciales (Retail de Gran Escala)",
    industry:"Retail",
    color:"blue",
    officialRegs:[
      {id:"nfpa730-ret",name:"NFPA 730",desc:"Seguridad de Instalaciones (Retail)",normCtx:"NFPA 730 (Guía para la Seguridad de Instalaciones — aplicada a espacios comerciales de alto tráfico). Prioriza: seguridad de accesos peatonales y vehiculares, CCTV con cobertura total, personal de seguridad, protección contra incendios, planes de evacuación masiva, gestión de estacionamientos."},
      {id:"loss-prev",name:"Loss Prevention",desc:"Prevención de Pérdidas",normCtx:"Protocolos de prevención de pérdidas (Loss Prevention — sistemas EAS/anti-hurto, gestión de merma, vigilancia CCTV, investigación de incidentes). Prioriza: sistemas anti-hurto, prevención de pérdidas, respuesta a emergencias en espacios de alta concurrencia."},
    ]
  },
];

const getInstType = (id) => INSTALLATION_TYPES.find(b=>b.id===id);

// Build normative context from selected regulations only
const getNormContext = (selectedRegs) => {
  if(!selectedRegs||selectedRegs.length===0) return "Evalúa según ISO 31000:2018 (Gestión de Riesgos) y mejores prácticas generales de ASIS International para protección física.";
  return "Evalúa según: " + selectedRegs.map(r=>r.normCtx||r.name).join(" ");
};

// Get the display standards string from a template's selectedRegs
const getStandardsDisplay = (selectedRegs) => {
  if(!selectedRegs||selectedRegs.length===0) return "";
  return selectedRegs.map(r=>r.name).join(", ");
};

const SEED_TEMPLATES = [
  {
    id:"tpl-1",name:"Protección Física — Local Gastronómico",
    desc:"Evaluación de seguridad en restaurantes y locales gastronómicos según NFPA 730 y protocolos de prevención de pérdidas.",
    preset:true,status:"published",ver:1,instType:"retail",
    selectedRegs:[
      {id:"nfpa730-ret",name:"NFPA 730",desc:"Seguridad de Instalaciones (Retail)",type:"official",normCtx:"NFPA 730 (Guía para la Seguridad de Instalaciones — aplicada a espacios comerciales de alto tráfico). Prioriza: seguridad de accesos peatonales y vehiculares, CCTV con cobertura total, personal de seguridad, protección contra incendios, planes de evacuación masiva, gestión de estacionamientos."},
      {id:"loss-prev",name:"Loss Prevention",desc:"Prevención de Pérdidas",type:"official",normCtx:"Protocolos de prevención de pérdidas (Loss Prevention — sistemas EAS/anti-hurto, gestión de merma, vigilancia CCTV, investigación de incidentes). Prioriza: sistemas anti-hurto, prevención de pérdidas, respuesta a emergencias en espacios de alta concurrencia."},
    ],
    sections:[
      {id:"s1",title:"Información General",ord:0},
      {id:"s2",title:"Control de Accesos",ord:1},
      {id:"s3",title:"Vigilancia Electrónica",ord:2},
      {id:"s4",title:"Protección contra Incendios",ord:3},
      {id:"s5",title:"Procedimientos de Emergencia",ord:4},
    ],
    fields:[
      {id:"f1",sec:"s1",label:"Nombre del establecimiento",type:"text",req:true,ord:0},
      {id:"f2",sec:"s1",label:"Dirección completa",type:"text",req:true,ord:1},
      {id:"f3",sec:"s1",label:"Superficie total (m²)",type:"number",req:true,ord:2},
      {id:"f4",sec:"s1",label:"Empleados por turno",type:"number",req:true,ord:3},
      {id:"f5",sec:"s2",label:"¿Control de acceso en entrada principal?",type:"yesno",req:true,ord:0},
      {id:"f6",sec:"s2",label:"Tipo de cerradura en accesos",type:"select",req:true,ord:1,opts:["Mecánica","Electrónica","Biométrica","Tarjeta","Sin cerradura"]},
      {id:"f7",sec:"s2",label:"Control de áreas restringidas (cocina, depósito)",type:"likert",req:true,ord:2},
      {id:"f8",sec:"s2",label:"Evidencia fotográfica de accesos",type:"file",req:false,ord:3},
      {id:"f9",sec:"s3",label:"¿Cuenta con sistema CCTV?",type:"yesno",req:true,ord:0},
      {id:"f10",sec:"s3",label:"Cámaras operativas",type:"number",req:false,ord:1},
      {id:"f11",sec:"s3",label:"Cobertura del área total (%)",type:"percentage",req:false,ord:2},
      {id:"f12",sec:"s3",label:"¿Se graban y almacenan grabaciones?",type:"yesno",req:true,ord:3},
      {id:"f13",sec:"s4",label:"¿Sistema de detección de incendios?",type:"yesno",req:true,ord:0},
      {id:"f14",sec:"s4",label:"Extintores disponibles",type:"number",req:true,ord:1},
      {id:"f15",sec:"s4",label:"¿Extintores vigentes?",type:"yesno",req:true,ord:2},
      {id:"f16",sec:"s5",label:"¿Plan de evacuación documentado?",type:"yesno",req:true,ord:0},
      {id:"f17",sec:"s5",label:"¿Simulacros periódicos?",type:"yesno",req:true,ord:1},
      {id:"f18",sec:"s5",label:"Observaciones generales de seguridad",type:"text",req:false,ord:2},
    ],
  },
  {
    id:"tpl-2",name:"Protección Física — Retail / Centro Comercial",
    desc:"Evaluación integral de seguridad para centros comerciales y locales de retail según NFPA 730 y protocolos de Loss Prevention.",
    preset:true,status:"published",ver:1,instType:"retail",
    selectedRegs:[
      {id:"nfpa730-ret",name:"NFPA 730",desc:"Seguridad de Instalaciones (Retail)",type:"official",normCtx:"NFPA 730 (Guía para la Seguridad de Instalaciones — aplicada a espacios comerciales de alto tráfico)."},
      {id:"loss-prev",name:"Loss Prevention",desc:"Prevención de Pérdidas",type:"official",normCtx:"Protocolos de prevención de pérdidas (Loss Prevention — sistemas EAS/anti-hurto, gestión de merma, vigilancia CCTV, investigación de incidentes)."},
    ],
    sections:[
      {id:"s1",title:"Datos del Establecimiento",ord:0},
      {id:"s2",title:"Perímetro y Accesos",ord:1},
      {id:"s3",title:"Vigilancia y Personal",ord:2},
      {id:"s4",title:"Prevención de Pérdidas",ord:3},
    ],
    fields:[
      {id:"f1",sec:"s1",label:"Razón social",type:"text",req:true,ord:0},
      {id:"f2",sec:"s1",label:"Superficie comercial (m²)",type:"number",req:true,ord:1},
      {id:"f3",sec:"s1",label:"Horario de operación",type:"text",req:true,ord:2},
      {id:"f4",sec:"s2",label:"Accesos peatonales",type:"number",req:true,ord:0},
      {id:"f5",sec:"s2",label:"Accesos vehiculares",type:"number",req:true,ord:1},
      {id:"f6",sec:"s2",label:"¿Barreras físicas en accesos?",type:"yesno",req:true,ord:2},
      {id:"f7",sec:"s2",label:"Control de acceso vehicular",type:"likert",req:true,ord:3},
      {id:"f8",sec:"s3",label:"¿CCTV operativo?",type:"yesno",req:true,ord:0},
      {id:"f9",sec:"s3",label:"¿Centro de monitoreo 24/7?",type:"yesno",req:true,ord:1},
      {id:"f10",sec:"s3",label:"Guardias por turno",type:"number",req:true,ord:2},
      {id:"f11",sec:"s3",label:"Cobertura del personal de seguridad",type:"likert",req:true,ord:3},
      {id:"f12",sec:"s4",label:"¿Sistema anti-hurto (EAS)?",type:"yesno",req:true,ord:0},
      {id:"f13",sec:"s4",label:"Merma conocida último período (%)",type:"percentage",req:false,ord:1},
      {id:"f14",sec:"s4",label:"Observaciones",type:"text",req:false,ord:2},
    ],
  },
  {
    id:"tpl-3",name:"Protección Física — Oficina Corporativa",
    desc:"Evaluación de seguridad para edificios de oficinas y sedes corporativas según ISO/IEC 27001 y TIA-942.",
    preset:true,status:"published",ver:1,instType:"datacenter",
    selectedRegs:[
      {id:"iso27001",name:"ISO/IEC 27001",desc:"Seguridad de la Información",type:"official",normCtx:"ISO/IEC 27001:2022 (Sistema de Gestión de Seguridad de la Información — controles de seguridad física A.11, gestión de activos, control de acceso)."},
      {id:"tia942",name:"TIA-942",desc:"Infraestructura de Centros de Datos",type:"official",normCtx:"TIA-942 (estándar de infraestructura de telecomunicaciones para Data Centers — clasificación Tier, redundancia de sistemas, protección contra incendios, control ambiental)."},
    ],
    sections:[
      {id:"s1",title:"Información del Edificio",ord:0},
      {id:"s2",title:"Control de Acceso",ord:1},
      {id:"s3",title:"Seguridad Electrónica",ord:2},
      {id:"s4",title:"Seguridad de Información Física",ord:3},
    ],
    fields:[
      {id:"f1",sec:"s1",label:"Nombre del edificio",type:"text",req:true,ord:0},
      {id:"f2",sec:"s1",label:"Dirección",type:"text",req:true,ord:1},
      {id:"f3",sec:"s1",label:"Pisos",type:"number",req:true,ord:2},
      {id:"f4",sec:"s1",label:"Empleados",type:"number",req:true,ord:3},
      {id:"f5",sec:"s2",label:"Tipo de control de acceso",type:"select",req:true,ord:0,opts:["Recepción manual","Tarjeta magnética","Biométrico","Mixto","Sin control"]},
      {id:"f6",sec:"s2",label:"¿Se registran visitantes?",type:"yesno",req:true,ord:1},
      {id:"f7",sec:"s2",label:"Control de áreas sensibles (data center)",type:"likert",req:true,ord:2},
      {id:"f8",sec:"s3",label:"¿CCTV operativo?",type:"yesno",req:true,ord:0},
      {id:"f9",sec:"s3",label:"¿Alarma anti-intrusión?",type:"yesno",req:true,ord:1},
      {id:"f10",sec:"s3",label:"Cobertura de sistemas electrónicos",type:"likert",req:true,ord:2},
      {id:"f11",sec:"s4",label:"¿Política de escritorio limpio?",type:"yesno",req:true,ord:0},
      {id:"f12",sec:"s4",label:"¿Documentos sensibles bajo llave?",type:"yesno",req:true,ord:1},
    ],
  },
];

// ── AI Service ──────────────────────────────────────────────────────
async function aiCall(sys, usr, maxTok=1024) {
  try {
    const combinedPrompt = `${sys}\n\n---\n\n${usr}`;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        model:"claude-sonnet-4-20250514",
        max_tokens:maxTok,
        messages:[{role:"user",content:combinedPrompt}]
      })
    });
    if (!r.ok) {
      console.error("AI API error status:", r.status, await r.text().catch(()=>""));
      return null;
    }
    const d = await r.json();
    if (d.error) {
      console.error("AI API error:", d.error);
      return null;
    }
    const text = d.content?.filter(c=>c.type==="text").map(c=>c.text||"").join("\n") || null;
    if (d.stop_reason === "max_tokens") {
      console.warn("AI response truncated (max_tokens reached)");
    }
    return text;
  } catch(e) {
    console.error("AI call exception:", e);
    return null;
  }
}

function parseJSON(raw, fallback) {
  if(!raw) return fallback;
  try {
    // Strip markdown fences if present
    let cleaned = raw.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
    // Try direct parse first
    return JSON.parse(cleaned);
  } catch {
    // Try to find JSON object in the text
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) return JSON.parse(match[0]);
    } catch {}
    console.warn("Failed to parse AI JSON:", raw?.slice(0, 200));
    return fallback;
  }
}

async function aiFieldFeedback(label, type, others, selectedRegs, btLabel) {
  const fb = {alignment:"Campo relevante para el análisis.",relevance:"media",suggestion:"",redundancy:null};
  const norm = getNormContext(selectedRegs);
  const raw = await aiCall(
    `Eres experto en seguridad corporativa y protección física. ${norm}\n\nEvalúas campos de plantillas de protección física para el tipo de instalaciones: ${btLabel}.\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional, sin explicaciones, sin markdown. El formato exacto es:\n{"alignment":"descripción breve de alineación con el estándar normativo aplicable","relevance":"alta|media|baja","suggestion":"sugerencia concreta o cadena vacía","redundancy":null}`,
    `Evalúa este campo de una plantilla de protección física para ${btLabel}:\nNormativa aplicada: ${getStandardsDisplay(selectedRegs)}\nCampo: "${label}" (tipo: ${type})\nOtros campos existentes: ${others.join(", ")||"ninguno todavía"}`
  );
  return parseJSON(raw, fb);
}

async function aiTemplateEval(tpl) {
  const fb = {score:65,strengths:["Plantilla estructurada"],gaps:["Evaluación no disponible"],recs:["Reintentar"],coverage:60};
  const fields = tpl.fields.map(f=>`- ${f.label} (${f.type}${f.req?", obligatorio":""})`).join("\n");
  const norm = getNormContext(tpl.selectedRegs);
  const bt = getInstType(tpl.instType);
  const btLabel = bt ? `${bt.label} (${bt.industry})` : "General";
  const stds = getStandardsDisplay(tpl.selectedRegs) || "ISO 31000:2018";
  const raw = await aiCall(
    `Eres experto en protección física y seguridad corporativa. ${norm}\n\nEvalúas plantillas completas de estudios de protección física para el tipo de instalaciones: ${btLabel}.\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional, sin explicaciones, sin markdown. El formato exacto es:\n{"score":75,"strengths":["fortaleza 1","fortaleza 2"],"gaps":["brecha 1"],"recs":["recomendación 1"],"coverage":70}`,
    `Evalúa esta plantilla contra ${stds}:\n\nPlantilla: "${tpl.name}"\nTipo de Instalaciones: ${btLabel}\nNormativa seleccionada: ${stds}\nSecciones: ${tpl.sections.map(s=>s.title).join(", ")}\n\nCampos:\n${fields}`
  );
  return parseJSON(raw, fb);
}

async function aiOnePager(analysis, resp, tpl) {
  const fb = {score:50,risk:"Medio",dims:[{name:"General",score:50,note:"Evaluación parcial"}],critical:["Revisar manualmente"],positive:[],actions:[]};
  const answers = Object.entries(resp.data||{}).map(([k,v])=>{
    const f=tpl.fields.find(ff=>ff.id===k); return `- ${f?.label||k}: ${typeof v==="object"?JSON.stringify(v):v}`;
  }).join("\n");
  const norm = getNormContext(tpl.selectedRegs);
  const bt = getInstType(tpl.instType);
  const btLabel = bt ? `${bt.label} (${bt.industry})` : "General";
  const stds = getStandardsDisplay(tpl.selectedRegs) || "General";
  const raw = await aiCall(
    `Eres experto en análisis de riesgo de seguridad física. ${norm}\n\nGeneras evaluaciones One-Pager para el tipo de instalaciones: ${btLabel}.\n\nIMPORTANTE: Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional, sin explicaciones, sin markdown. El formato exacto es:\n{"score":65,"risk":"Alto","dims":[{"name":"Control de Accesos","score":45,"note":"hallazgo"}],"critical":["hallazgo crítico 1"],"positive":["aspecto positivo 1"],"actions":["acción inmediata 1"]}`,
    `Genera evaluación de riesgo One-Pager para esta iteración:\n\nAnálisis: "${analysis.name}"\nPlantilla: "${tpl.name}"\nTipo de Instalaciones: ${btLabel}\nNormativa aplicada: ${stds}\n\nRespuestas del operador:\n${answers}`,
    1500
  );
  return parseJSON(raw, fb);
}

async function aiReport(analysis, resps, tpl) {
  const fb = {summary:"Informe no disponible",score:0,risk:"N/A",kpis:[],vulns:[],strategies:[],actions:[],conclusions:""};
  const data = resps.map((r,i)=>{
    const a=Object.entries(r.data||{}).map(([k,v])=>{const f=tpl.fields.find(ff=>ff.id===k);return `${f?.label||k}: ${typeof v==="object"?JSON.stringify(v):v}`;}).join("; ");
    return `Iter${i+1}: ${a}`;
  }).join("\n");
  const norm = getNormContext(tpl.selectedRegs);
  const bt = getInstType(tpl.instType);
  const btLabel = bt ? `${bt.label} (${bt.industry})` : "General";
  const stds = getStandardsDisplay(tpl.selectedRegs) || "General";
  const raw = await aiCall(
    `Eres experto en seguridad corporativa. ${norm}\n\nGeneras informes consolidados de riesgo para el tipo de instalaciones: ${btLabel}.\n\nResponde SOLO con JSON válido, sin texto extra. Sé conciso (máx 1-2 oraciones por campo). Formato:\n{"summary":"resumen ejecutivo breve","score":65,"risk":"Alto|Medio|Bajo|Crítico","kpis":[{"name":"nombre","value":"valor","trend":"up|down|stable"}],"vulns":["vuln 1"],"strategies":[{"text":"estrategia","priority":"Alta|Media|Baja"}],"actions":[{"text":"acción","urgency":"Alta|Media|Baja"}],"conclusions":"conclusión breve"}`,
    `Informe para: "${analysis.name}" (${tpl.name})\nTipo de Instalaciones: ${btLabel}\nNormativa aplicada: ${stds}\n${resps.length} iteraciones.\nDatos:\n${data}`,
    2048
  );
  return parseJSON(raw, fb);
}

// ── Icons ───────────────────────────────────────────────────────────
const I = ({n,s=18}) => {
  const p = {width:s,height:s,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};
  const m = {
    dash:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    doc:<><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></>,
    box:<><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></>,
    edit:<><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
    bar:<><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
    users:<><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></>,
    sun:<><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></>,
    plus:<><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
    x:<><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
    back:<><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></>,
    menu:<><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></>,
    out:<><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
    shield:<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
    eye:<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>,
    check:<><polyline points="20 6 9 17 4 12"/></>,
    alert:<><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
    pause:<><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></>,
    play:<><polygon points="5 3 19 12 5 21 5 3"/></>,
    gear:<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></>,
    upload:<><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></>,
  };
  return <svg {...p}>{m[n]}</svg>;
};

// ── Reusable Components ─────────────────────────────────────────────
const Badge = ({children,c="gray"}) => <span style={{display:"inline-flex",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,letterSpacing:.2,background:`var(--${c}-bg)`,color:`var(--${c})`}}>{children}</span>;

const StatusB = ({s}) => {
  const m={draft:["Borrador","muted"],active:["Activo","green"],paused:["Pausado","amber"],completed:["Completado","blue"],closed:["Cerrado","red"],published:["Publicado","green"],submitted:["Enviado","green"]};
  const [l,c]=m[s]||[s,"muted"];
  return <Badge c={c}>{l}</Badge>;
};

const RiskB = ({level}) => {
  const c = level==="Crítico"||level==="Alto"?"red":level==="Medio"?"amber":"green";
  return <Badge c={c}>{level}</Badge>;
};

const ScoreRing = ({score=0,size=90}) => {
  const sw=7,r=(size-sw)/2,ci=2*Math.PI*r,off=ci-(score/100)*ci;
  const col = score>=70?"var(--green)":score>=40?"var(--amber)":"var(--red)";
  return (
    <div style={{position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",width:size,height:size}}>
      <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--border)" strokeWidth={sw}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={col} strokeWidth={sw} strokeDasharray={ci} strokeDashoffset={off} strokeLinecap="round" style={{transition:"stroke-dashoffset .8s ease"}}/>
      </svg>
      <span style={{position:"absolute",fontSize:22,fontWeight:700,color:col}}>{score}</span>
    </div>
  );
};

const ProgressBar = ({pct=0,color="var(--blue)"}) => (
  <div style={{height:6,background:"var(--bg3)",borderRadius:3,overflow:"hidden"}}>
    <div style={{height:"100%",width:`${Math.min(pct,100)}%`,background:color,borderRadius:3,transition:"width .4s ease"}}/>
  </div>
);

const Modal = ({title,onClose,wide,children}) => (
  <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100,padding:20}} onClick={onClose}>
    <div style={{background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:14,width:"100%",maxWidth:wide?900:560,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 8px 40px rgba(0,0,0,.4)"}} onClick={e=>e.stopPropagation()}>
      <div style={{padding:"16px 20px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <h3 style={{fontSize:15,fontWeight:600}}>{title}</h3>
        <button className="gbtn" onClick={onClose}><I n="x" s={16}/></button>
      </div>
      <div style={{padding:20}}>{children}</div>
    </div>
  </div>
);

const Empty = ({title,text,action}) => (
  <div style={{textAlign:"center",padding:"48px 20px",color:"var(--t3)"}}>
    <I n="box" s={40}/><h4 style={{fontSize:15,fontWeight:600,color:"var(--t2)",margin:"10px 0 4px"}}>{title}</h4>
    <p style={{fontSize:13,maxWidth:340,margin:"0 auto 14px",lineHeight:1.5}}>{text}</p>{action}
  </div>
);

// ── Login Screen ────────────────────────────────────────────────────
function Login({onLogin,users}) {
  const [email,setEmail]=useState("");
  const [pw,setPw]=useState("");
  const [err,setErr]=useState("");
  const go = () => {
    const u=users.find(u=>u.email===email&&u.pw===pw);
    if(!u){setErr("Credenciales inválidas");return;}
    if(u.status==="inactive"){setErr("Usuario desactivado. Contacte al administrador.");return;}
    setErr("");onLogin(u);
  };
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--bg1)"}}>
      <div style={{width:"100%",maxWidth:380,padding:20,animation:"fadeUp .4s ease"}}>
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:50,height:50,borderRadius:13,background:"var(--blue-bg)",marginBottom:14}}><I n="shield" s={24}/></div>
          <h1 style={{fontSize:21,fontWeight:700,letterSpacing:-.4}}>Secure<span style={{color:"var(--blue)"}}>Analytics</span></h1>
          <p style={{fontSize:12,color:"var(--t3)",marginTop:3}}>Plataforma de Análisis de Riesgo</p>
        </div>
        <div className="card">
          <div style={{padding:22}}>
            <div style={{marginBottom:14}}>
              <label className="lbl">Email</label>
              <input className="inp" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@demo.com" onKeyDown={e=>e.key==="Enter"&&go()}/>
            </div>
            <div style={{marginBottom:14}}>
              <label className="lbl">Contraseña</label>
              <input className="inp" type="password" value={pw} onChange={e=>setPw(e.target.value)} placeholder="••••••" onKeyDown={e=>e.key==="Enter"&&go()}/>
            </div>
            {err&&<p style={{fontSize:12,color:"var(--red)",marginBottom:10}}>{err}</p>}
            <button className="btn primary" style={{width:"100%"}} onClick={go}>Iniciar Sesión</button>
          </div>
        </div>
        <p style={{textAlign:"center",marginTop:18,fontSize:11,color:"var(--t3)",lineHeight:1.7}}>
          <b>Admin:</b> admin@demo.com / admin123<br/><b>Operador:</b> laura@demo.com / op123
        </p>
      </div>
    </div>
  );
}

// ── Dashboard ───────────────────────────────────────────────────────
function Dashboard() {
  const {user,analyses,responses,templates,users}=useApp();
  const admin=user.role==="admin";
  const active=analyses.filter(a=>a.status==="active").length;
  const done=analyses.filter(a=>a.status==="completed").length;
  const myR=responses.filter(r=>r.userId===user.id).length;
  const myA=admin?analyses:analyses.filter(a=>a.status==="active"&&(a.assign==="open"||a.ops?.includes(user.id)));
  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <h2 style={{fontSize:20,fontWeight:700,marginBottom:4}}>Bienvenido, {user.name.split(" ")[0]}</h2>
      <p style={{fontSize:13,color:"var(--t3)",marginBottom:22}}>Resumen de tu plataforma de análisis de riesgo</p>
      <div className="grid4" style={{marginBottom:22}}>
        {[
          ["Análisis Activos",active,`${done} completados`,"blue"],
          [admin?"Plantillas":"Mis Respuestas",admin?templates.length:myR,admin?`${templates.filter(t=>t.preset).length} pre-establecidos`:`de ${responses.length} totales`,"green"],
          ["Respuestas",responses.length,`${responses.filter(r=>r.status==="submitted").length} enviadas`,"amber"],
          [admin?"Operadores":"Asignaciones",admin?users.filter(u=>u.role==="operator"&&u.status!=="inactive").length:myA.length,admin?"en el dominio":"disponibles","cyan"],
        ].map(([label,val,sub,c],i) => (
          <div key={i} className="card" style={{padding:16}}>
            <p style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:.5,color:"var(--t3)",marginBottom:5}}>{label}</p>
            <p style={{fontSize:26,fontWeight:700,letterSpacing:-.5,color:`var(--${c})`}}>{val}</p>
            <p style={{fontSize:11,color:"var(--t3)",marginTop:2}}>{sub}</p>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-h"><h3>{admin?"Análisis Recientes":"Mis Análisis"}</h3></div>
        {myA.length===0?<Empty title="Sin análisis" text={admin?"Cree su primer análisis.":"No tiene análisis asignados."}/>:(
          <div style={{overflowX:"auto"}}>
            <table><thead><tr><th>Nombre</th><th>Estado</th><th>Progreso</th><th>Vigencia</th></tr></thead>
            <tbody>{myA.slice(0,8).map(a=>{
              const p=a.iters>0?Math.round(((a.done||0)/a.iters)*100):0;
              return <tr key={a.id}><td style={{fontWeight:500}}>{a.name}</td><td><StatusB s={a.status}/></td>
              <td><div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:70}}><ProgressBar pct={p}/></div><span style={{fontSize:11,color:"var(--t3)"}}>{a.done||0}/{a.iters}</span></div></td>
              <td style={{fontSize:12,color:"var(--t3)"}}>{fmt(a.start)} — {fmt(a.end)}</td></tr>;
            })}</tbody></table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Templates Page ──────────────────────────────────────────────────
function Templates() {
  const {templates,setTemplates,nav,user,customRegs}=useApp();
  const admin=user.role==="admin";
  const [tab,setTab]=useState("all");
  const list = tab==="all"?templates:tab==="preset"?templates.filter(t=>t.preset):templates.filter(t=>!t.preset);
  const getRegsForType=(instType)=>customRegs.filter(r=>r.orgId===user.orgId&&(!r.instType||r.instType===instType));
  const create = () => {
    const t={id:uid(),name:"Nueva Plantilla",desc:"",preset:false,status:"draft",ver:1,instType:null,selectedRegs:[],
      sections:[{id:uid(),title:"Sección 1",ord:0}],fields:[],orgId:user.orgId,by:user.id};
    setTemplates(p=>[...p,t]);
    nav("builder",{tid:t.id});
  };
  const dup = (t) => {
    const sMap={};
    const secs=t.sections.map(s=>{const nid=uid();sMap[s.id]=nid;return{...s,id:nid};});
    const flds=t.fields.map(f=>({...f,id:uid(),sec:sMap[f.sec]||secs[0]?.id}));
    setTemplates(p=>[...p,{...t,id:uid(),name:t.name+" (copia)",preset:false,status:"draft",sections:secs,fields:flds}]);
  };
  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div><h2 style={{fontSize:20,fontWeight:700}}>Librería de Plantillas</h2><p style={{fontSize:12,color:"var(--t3)",marginTop:2}}>Estudios de Protección Física</p></div>
        {admin&&<button className="btn primary" onClick={create}><I n="plus" s={15}/> Crear Plantilla</button>}
      </div>
      <div className="tabs" style={{marginBottom:18}}>
        {[["all","Todos"],["preset","Pre-establecidos"],["custom","Personalizados"]].map(([k,l])=>
          <button key={k} className={`tab ${tab===k?"active":""}`} onClick={()=>setTab(k)}>{l}</button>
        )}
      </div>
      <div className="grid3">
        {list.map(t=>(
          <div key={t.id} className="card hover" onClick={()=>admin&&nav("builder",{tid:t.id})}>
            <div style={{padding:18}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,flexWrap:"wrap",gap:4}}><div style={{display:"flex",gap:4,flexWrap:"wrap"}}><StatusB s={t.status}/>{t.instType&&<Badge c={getInstType(t.instType)?.color||"muted"}>{getInstType(t.instType)?.industry||""}</Badge>}</div>{t.preset&&<Badge c="blue">Pre-establecido</Badge>}</div>
              <h4 style={{fontSize:14,fontWeight:600,margin:"6px 0 4px",lineHeight:1.3}}>{t.name}</h4>
              <p style={{fontSize:12,color:"var(--t3)",lineHeight:1.4,marginBottom:8}}>{(t.desc||"").slice(0,90)||"Sin descripción"}</p>
              {t.selectedRegs?.length>0&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>
                {t.selectedRegs.map(r=><span key={r.id} style={{fontSize:9,padding:"2px 7px",borderRadius:4,background:r.type==="custom"?"var(--amber-bg)":"var(--bg3)",border:`1px solid ${r.type==="custom"?"rgba(245,158,11,.2)":"var(--border)"}`,color:r.type==="custom"?"var(--amber)":"var(--t2)"}}>{r.name}</span>)}
              </div>}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:11,color:"var(--t3)"}}>
                <span>{t.fields.length} campos · {t.sections.length} secciones</span>
                {admin&&<button className="gbtn" onClick={e=>{e.stopPropagation();dup(t);}}>Duplicar</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Template Builder ────────────────────────────────────────────────
function Builder() {
  const {templates,setTemplates,navParams,nav,customRegs,user}=useApp();
  const src=templates.find(t=>t.id===navParams?.tid);
  const [tpl,setTpl]=useState(src?JSON.parse(JSON.stringify(src)):null);
  const [sec,setSec]=useState(null);
  const [showEval,setShowEval]=useState(false);
  const [evalR,setEvalR]=useState(null);
  const [evalL,setEvalL]=useState(false);
  const [ffb,setFfb]=useState({});
  const [ffl,setFfl]=useState({});
  const [instWarn,setInstWarn]=useState(false);

  useEffect(()=>{if(tpl?.sections?.length&&!sec)setSec(tpl.sections[0].id);},[tpl]);
  useEffect(()=>{if(tpl?.instType)setInstWarn(false);},[tpl?.instType]);

  if(!tpl) return <Empty title="No encontrado" action={<button className="btn sec" onClick={()=>nav("templates")}>Volver</button>}/>;

  const save=()=>{tpl.status="published";setTemplates(p=>p.map(t=>t.id===tpl.id?{...tpl}:t));};
  const addSec=()=>{const s={id:uid(),title:`Sección ${tpl.sections.length+1}`,ord:tpl.sections.length};setTpl({...tpl,sections:[...tpl.sections,s]});setSec(s.id);};
  const addField=(type)=>{
    if(!sec)return;
    const labels={text:"Campo de texto",number:"Campo numérico",percentage:"Porcentaje",select:"Selección",file:"Archivo/Imagen",likert:"Escala Likert 1-5",yesno:"Verificación Sí/No"};
    const f={id:uid(),sec,label:labels[type]||"Campo",type,req:false,ord:tpl.fields.filter(ff=>ff.sec===sec).length,opts:type==="select"?["Opción 1","Opción 2","Opción 3"]:undefined};
    setTpl({...tpl,fields:[...tpl.fields,f]});
  };
  const upField=(id,u)=>setTpl({...tpl,fields:tpl.fields.map(f=>f.id===id?{...f,...u}:f)});
  const rmField=(id)=>setTpl({...tpl,fields:tpl.fields.filter(f=>f.id!==id)});

  const doFfb=async(f,others)=>{
    if(!tpl.instType||!(tpl.selectedRegs?.length)){setInstWarn(true);return;}
    setFfl(p=>({...p,[f.id]:true}));
    const bt=getInstType(tpl.instType);
    const btLabel=bt?`${bt.label} (${bt.industry})`:"General";
    const r=await aiFieldFeedback(f.label,f.type,others.filter(ff=>ff.id!==f.id).map(ff=>ff.label),tpl.selectedRegs,btLabel);
    setFfb(p=>({...p,[f.id]:r}));setFfl(p=>({...p,[f.id]:false}));
  };

  const runEval=async()=>{
    if(!tpl.instType||!(tpl.selectedRegs?.length)){setInstWarn(true);return;}
    setEvalL(true);setShowEval(true);const r=await aiTemplateEval(tpl);setEvalR(r);setEvalL(false);
  };

  const sFields=tpl.fields.filter(f=>f.sec===sec).sort((a,b)=>a.ord-b.ord);
  const types=[["text","Texto"],["number","Numérico"],["percentage","%"],["select","Selección"],["file","Archivo"],["likert","Likert"],["yesno","Sí/No"]];

  const drawerW = 300;

  // Normativa checkboxes data
  const curIt=getInstType(tpl.instType);
  const offRegs=(curIt?.officialRegs||[]).map(r=>({...r,type:"official"}));
  const custRegs=customRegs.filter(r=>r.orgId===user.orgId&&(!r.instType||r.instType===tpl.instType)).map(r=>({...r,type:"custom",normCtx:r.name}));
  const isRegSelected=(reg)=>(tpl.selectedRegs||[]).some(s=>s.id===reg.id);
  const toggleReg=(reg)=>{
    const cur=tpl.selectedRegs||[];
    const sel=isRegSelected(reg)?cur.filter(s=>s.id!==reg.id):[...cur,reg];
    setTpl({...tpl,selectedRegs:sel});setFfb({});setEvalR(null);
  };

  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,flexWrap:"wrap",gap:10}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button className="gbtn" onClick={()=>nav("templates")}><I n="back" s={16}/></button>
          <div>
            <input style={{fontSize:17,fontWeight:700,background:"transparent",border:"none",color:"var(--t1)",fontFamily:"inherit",padding:0,width:360,outline:"none"}} value={tpl.name} onChange={e=>setTpl({...tpl,name:e.target.value})}/>
            <div style={{display:"flex",alignItems:"center",gap:6,marginTop:3}}>
              <p style={{fontSize:11,color:"var(--t3)"}}>v{tpl.ver} · {tpl.fields.length} campos</p>
              {tpl.instType&&<Badge c={getInstType(tpl.instType)?.color||"muted"}>{getInstType(tpl.instType)?.industry||""}</Badge>}
            </div>
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button className={`btn ${showEval?"sec":"sec"}`} onClick={()=>{if(!evalR&&!evalL)runEval();else setShowEval(!showEval);}} style={showEval?{borderColor:"var(--blue)",color:"var(--blue)"}:{}}>
            <I n="sun" s={14}/> {evalL?"Evaluando...":showEval?"Ocultar Evaluación":"Evaluar IA"}
          </button>
          <button className="btn primary" onClick={()=>{save();nav("templates");}}>Guardar y Publicar</button>
        </div>
      </div>
      {/* Tipo de Instalaciones + Normativa — full width above columns */}
      <div className="card" style={{marginBottom:14}}>
        <div style={{padding:"10px 16px",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
          <span style={{fontSize:11,fontWeight:600,color:"var(--t3)",textTransform:"uppercase",letterSpacing:.5,whiteSpace:"nowrap"}}>Tipo de Instalaciones:</span>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {INSTALLATION_TYPES.map(bt=>(
              <button key={bt.id} onClick={()=>{
                const offRegs=(bt.officialRegs||[]).map(r=>({...r,type:"official"}));
                setTpl({...tpl,instType:bt.id,selectedRegs:offRegs});setFfb({});setEvalR(null);
              }}
                style={{padding:"5px 12px",borderRadius:20,fontSize:11,fontWeight:tpl.instType===bt.id?600:400,border:`1px solid ${tpl.instType===bt.id?`var(--${bt.color})`:"var(--border)"}`,background:tpl.instType===bt.id?`var(--${bt.color}-bg)`:"transparent",color:tpl.instType===bt.id?`var(--${bt.color})`:"var(--t2)",cursor:"pointer",transition:"all .15s",display:"flex",alignItems:"center",gap:5}}>
                <span style={{width:6,height:6,borderRadius:3,background:`var(--${bt.color})`}}/>{bt.label}
              </button>
            ))}
          </div>
        </div>
        {instWarn&&(!tpl.instType||!(tpl.selectedRegs?.length))&&<div style={{padding:"8px 16px",background:"var(--amber-bg)",borderTop:"1px solid rgba(245,158,11,.25)",display:"flex",alignItems:"center",gap:8}}>
          <I n="alert" s={14}/><span style={{fontSize:12,color:"var(--amber)",fontWeight:500}}>{!tpl.instType?"Seleccione un Tipo de Instalaciones para activar las funciones de IA":"Seleccione al menos una normativa para activar las funciones de IA"}</span>
        </div>}
        {tpl.instType&&<div style={{padding:"8px 16px",borderTop:"1px solid var(--border)"}}>
          <div style={{display:"flex",gap:20,flexWrap:"wrap"}}>
            <div>
              <p style={{fontSize:9,fontWeight:600,color:"var(--t3)",textTransform:"uppercase",letterSpacing:.5,marginBottom:6}}>Normativa Oficial</p>
              {offRegs.map(r=><label key={r.id} style={{display:"flex",alignItems:"center",gap:6,fontSize:12,padding:"3px 0",cursor:"pointer",color:isRegSelected(r)?"var(--t1)":"var(--t3)"}}>
                <input type="checkbox" checked={isRegSelected(r)} onChange={()=>toggleReg(r)}/><span style={{fontWeight:500}}>{r.name}</span><span style={{fontSize:10,color:"var(--t3)"}}>— {r.desc}</span>
              </label>)}
            </div>
            {custRegs.length>0&&<div>
              <p style={{fontSize:9,fontWeight:600,color:"var(--amber)",textTransform:"uppercase",letterSpacing:.5,marginBottom:6}}>Normativa Personalizada</p>
              {custRegs.map(r=><label key={r.id} style={{display:"flex",alignItems:"center",gap:6,fontSize:12,padding:"3px 0",cursor:"pointer",color:isRegSelected(r)?"var(--amber)":"var(--t3)"}}>
                <input type="checkbox" checked={isRegSelected(r)} onChange={()=>toggleReg(r)}/><span style={{fontWeight:500}}>{r.name}</span>
              </label>)}
            </div>}
          </div>
          <p style={{fontSize:10,color:"var(--t3)",marginTop:6}}>{(tpl.selectedRegs||[]).length} normativa(s) seleccionada(s)</p>
        </div>}
      </div>
      <div style={{display:"flex",gap:14}}>
        {/* Left: Sections + Add Field */}
        <div style={{width:200,flexShrink:0}}>
          <div className="card" style={{marginBottom:10}}>
            <div className="card-h"><h3 style={{fontSize:12}}>Secciones</h3><button className="gbtn" onClick={addSec}><I n="plus" s={13}/></button></div>
            <div style={{padding:6}}>
              {tpl.sections.sort((a,b)=>a.ord-b.ord).map(s=>(
                <div key={s.id} className={`navitem ${sec===s.id?"act":""}`} onClick={()=>setSec(s.id)}>
                  <input style={{background:"transparent",border:"none",color:"inherit",fontSize:12,fontFamily:"inherit",fontWeight:"inherit",width:"100%",padding:0,outline:"none"}}
                    value={s.title} onChange={e=>setTpl({...tpl,sections:tpl.sections.map(ss=>ss.id===s.id?{...ss,title:e.target.value}:ss)})} onClick={e=>e.stopPropagation()}/>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-h"><h3 style={{fontSize:12}}>Agregar Campo</h3></div>
            <div style={{padding:6}}>
              {types.map(([t,l])=><button key={t} className="gbtn" style={{width:"100%",textAlign:"left",padding:"7px 10px",marginBottom:1,fontSize:12}} onClick={()=>addField(t)}>+ {l}</button>)}
            </div>
          </div>
        </div>
        {/* Center: Fields */}
        <div style={{flex:1,minWidth:0}}>
          <div className="card">
            <div className="card-h"><h3 style={{fontSize:13}}>{tpl.sections.find(s=>s.id===sec)?.title||"Seleccione sección"}</h3></div>
            <div style={{padding:14}}>
              {sFields.length===0?<Empty title="Sin campos" text="Agregue campos desde el panel izquierdo."/>:
                sFields.map(f=>(
                  <div key={f.id} style={{background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:8,padding:"10px 12px",marginBottom:8,display:"flex",gap:10}}>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:5}}>
                        <span style={{fontSize:9,fontWeight:700,textTransform:"uppercase",padding:"1px 7px",borderRadius:4,background:"var(--blue-bg)",color:"var(--blue)"}}>{f.type}</span>
                        <label style={{display:"flex",alignItems:"center",gap:3,fontSize:10,color:"var(--t3)",cursor:"pointer"}}>
                          <input type="checkbox" checked={f.req} onChange={e=>upField(f.id,{req:e.target.checked})}/> Obligatorio
                        </label>
                      </div>
                      <div style={{display:"flex",gap:6,alignItems:"center"}}>
                        <input className="inp" value={f.label} onChange={e=>upField(f.id,{label:e.target.value})} style={{fontSize:13,flex:1}}/>
                        <button className="gbtn" title="Analizar con IA" disabled={ffl[f.id]} onClick={()=>doFfb(f,tpl.fields)} style={{padding:"6px 8px",borderRadius:6,background:ffb[f.id]?"rgba(59,130,246,.1)":"transparent",color:ffl[f.id]?"var(--t3)":"var(--blue)",fontSize:12,whiteSpace:"nowrap",display:"flex",alignItems:"center",gap:4}}>
                          {ffl[f.id]?<><div className="spin" style={{width:12,height:12,borderWidth:1.5}}/>IA</>:"✦ IA"}
                        </button>
                      </div>
                      {f.type==="select"&&<input className="inp" value={f.opts?.join(", ")||""} onChange={e=>upField(f.id,{opts:e.target.value.split(",").map(o=>o.trim())})} placeholder="Opciones separadas por coma" style={{fontSize:11,marginTop:3}}/>}
                      {ffb[f.id]&&!ffl[f.id]&&(
                        <div style={{background:"linear-gradient(135deg,rgba(59,130,246,.06),rgba(6,182,212,.06))",border:"1px solid rgba(59,130,246,.15)",borderRadius:8,padding:"8px 10px",marginTop:6,fontSize:11.5,lineHeight:1.5,color:"var(--t2)"}}>
                          <p style={{fontSize:9,fontWeight:700,textTransform:"uppercase",color:"var(--blue)",marginBottom:2}}>✦ IA Feedback</p>
                          <p>{ffb[f.id].alignment}</p>
                          {ffb[f.id].suggestion&&<p style={{marginTop:3}}><b>Sugerencia:</b> {ffb[f.id].suggestion}</p>}
                          {ffb[f.id].redundancy&&<p style={{color:"var(--amber)",marginTop:3}}>⚠ Posible redundancia: {ffb[f.id].redundancy}</p>}
                        </div>
                      )}
                    </div>
                    <button className="gbtn" onClick={()=>rmField(f.id)}><I n="x" s={14}/></button>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
        {/* Right: AI Evaluation Drawer */}
        <div style={{width:showEval?drawerW:0,flexShrink:0,overflow:"hidden",transition:"width .3s ease"}}>
          <div style={{width:drawerW}}>
            <div className="card" style={{position:"sticky",top:70}}>
              <div className="card-h" style={{gap:6}}>
                <h3 style={{fontSize:12,flex:1}}>✦ Evaluación IA</h3>
                <button className="gbtn" onClick={runEval} title="Re-evaluar" disabled={evalL} style={{fontSize:11,color:"var(--blue)"}}>{evalL?"...":"↻"}</button>
                <button className="gbtn" onClick={()=>setShowEval(false)} style={{fontSize:11}}><I n="x" s={13}/></button>
              </div>
              <div style={{padding:12,maxHeight:"calc(100vh - 180px)",overflowY:"auto"}}>
                {evalL?(
                  <div style={{textAlign:"center",padding:"30px 10px"}}><div className="spin"/><p style={{fontSize:11,color:"var(--t3)",marginTop:8}}>Evaluando contra {getStandardsDisplay(tpl.selectedRegs)||"estándares"}...</p></div>
                ):evalR?(
                  <div style={{animation:"fadeUp .3s ease"}}>
                    {/* Normative context */}
                    {tpl.selectedRegs?.length>0&&<div style={{padding:"6px 9px",background:"var(--bg3)",borderRadius:6,marginBottom:10,fontSize:10,lineHeight:1.4,color:"var(--t3)"}}>
                      <span style={{fontWeight:600,color:`var(--${getInstType(tpl.instType)?.color||"blue"})`}}>{getInstType(tpl.instType)?.industry}</span>
                      <div style={{display:"flex",gap:3,flexWrap:"wrap",marginTop:4}}>
                        {tpl.selectedRegs.map(r=><span key={r.id} style={{fontSize:8,padding:"1px 5px",borderRadius:3,background:r.type==="custom"?"var(--amber-bg)":"var(--bg4)",color:r.type==="custom"?"var(--amber)":"var(--t2)"}}>{r.name}</span>)}
                      </div>
                    </div>}
                    {/* Score */}
                    <div style={{textAlign:"center",marginBottom:14,padding:"12px 0"}}>
                      <ScoreRing score={evalR.score||0} size={76}/>
                      <p style={{fontSize:10,color:"var(--t3)",marginTop:6}}>Cobertura: <b style={{color:"var(--t1)"}}>{evalR.coverage||0}%</b></p>
                    </div>
                    {/* Strengths */}
                    {evalR.strengths?.length>0&&<div style={{marginBottom:12}}>
                      <p style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:.5,color:"var(--green)",marginBottom:5}}>✓ Fortalezas</p>
                      {evalR.strengths.map((s,i)=><div key={i} style={{padding:"6px 9px",background:"var(--bg3)",borderRadius:6,marginBottom:4,borderLeft:"3px solid var(--green)",fontSize:11.5,lineHeight:1.4}}>{s}</div>)}
                    </div>}
                    {/* Gaps */}
                    {evalR.gaps?.length>0&&<div style={{marginBottom:12}}>
                      <p style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:.5,color:"var(--red)",marginBottom:5}}>⚠ Brechas</p>
                      {evalR.gaps.map((g,i)=><div key={i} style={{padding:"6px 9px",background:"var(--bg3)",borderRadius:6,marginBottom:4,borderLeft:"3px solid var(--red)",fontSize:11.5,lineHeight:1.4}}>{g}</div>)}
                    </div>}
                    {/* Recommendations */}
                    {evalR.recs?.length>0&&<div style={{marginBottom:12}}>
                      <p style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:.5,color:"var(--blue)",marginBottom:5}}>→ Recomendaciones</p>
                      {evalR.recs.map((r,i)=><div key={i} style={{padding:"6px 9px",background:"var(--bg3)",borderRadius:6,marginBottom:4,borderLeft:"3px solid var(--amber)",fontSize:11.5,lineHeight:1.4}}>{r}</div>)}
                    </div>}
                    {/* Actions */}
                    <div style={{display:"flex",gap:6,marginTop:14}}>
                      <button className="btn primary" style={{flex:1,fontSize:11,padding:"7px 10px"}} onClick={()=>{save();nav("templates");}}>Guardar</button>
                    </div>
                  </div>
                ):(
                  <div style={{textAlign:"center",padding:"30px 10px",color:"var(--t3)"}}>
                    <I n="sun" s={28}/><p style={{fontSize:11,marginTop:8}}>Presione ↻ para evaluar la plantilla</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Analyses Page ───────────────────────────────────────────────────
function Analyses() {
  const {user,analyses,setAnalyses,templates,responses,nav}=useApp();
  const admin=user.role==="admin";
  const [tab,setTab]=useState("active");
  const myAnalyses=admin?analyses:analyses.filter(a=>(a.assign==="open"||a.ops?.includes(user.id)));
  const list=admin?(tab==="all"?analyses:analyses.filter(a=>a.status===tab)):
    (tab==="active"?myAnalyses.filter(a=>a.status==="active"):tab==="completed"?myAnalyses.filter(a=>a.status==="completed"):myAnalyses);
  const toggle=(id,s)=>setAnalyses(p=>p.map(a=>a.id===id?{...a,status:s}:a));
  const opTabs=admin?[["all","Todos"],["active","Activos"],["completed","Completados"],["paused","Pausados"],["closed","Cerrados"]]:[["active","Activos"],["completed","Completados"]];
  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <h2 style={{fontSize:20,fontWeight:700}}>{admin?"Gestión de Análisis":"Mis Análisis"}</h2>
        {admin&&<button className="btn primary" onClick={()=>nav("create-analysis")}><I n="plus" s={15}/> Nuevo Análisis</button>}
      </div>
      <div className="tabs" style={{marginBottom:14}}>
        {opTabs.map(([k,l])=><button key={k} className={`tab ${tab===k?"active":""}`} onClick={()=>setTab(k)}>{l} {!admin&&k==="completed"&&`(${myAnalyses.filter(a=>a.status==="completed").length})`}</button>)}
      </div>
      {list.length===0?<div className="card"><Empty title="Sin análisis" text={tab==="completed"?"No tiene análisis completados aún.":admin?"Cree su primer análisis.":"No tiene análisis asignados."}/></div>:
        <div style={{display:"grid",gap:10}}>
          {list.map(a=>{
            const t=templates.find(tt=>tt.id===a.tid);
            const rc=responses.filter(r=>r.aid===a.id&&r.status==="submitted").length;
            const p=a.iters>0?Math.round((rc/a.iters)*100):0;
            const isCompleted=a.status==="completed";
            const isClickable=admin||(!isCompleted&&a.status==="active");
            return (
              <div key={a.id} className={`card ${isClickable?"hover":""}`} onClick={()=>isClickable&&nav(admin?"analysis-detail":"response-form",{aid:a.id})} style={!isClickable?{opacity:.85,cursor:"default"}:{}}>
                <div style={{padding:16,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
                  <div style={{flex:1,minWidth:200}}>
                    <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:3}}>
                      <h4 style={{fontSize:14,fontWeight:600}}>{a.name}</h4><StatusB s={a.status}/>
                      {t?.instType&&<Badge c={getInstType(t.instType)?.color||"muted"}>{getInstType(t.instType)?.industry||""}</Badge>}
                    </div>
                    <p style={{fontSize:12,color:"var(--t3)"}}>{t?.name||"—"} · {fmt(a.start)} — {fmt(a.end)}</p>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:14}}>
                    <div style={{textAlign:"center"}}><p style={{fontSize:17,fontWeight:700,color:isCompleted?"var(--green)":"var(--blue)"}}>{rc}/{a.iters}</p><p style={{fontSize:9,color:"var(--t3)"}}>iteraciones</p></div>
                    <div style={{width:55}}><ProgressBar pct={p} color={p>=100?"var(--green)":"var(--blue)"}/></div>
                    {admin&&<div style={{display:"flex",gap:3}} onClick={e=>e.stopPropagation()}>
                      {a.status==="active"&&<button className="gbtn" onClick={()=>toggle(a.id,"paused")} title="Pausar"><I n="pause" s={14}/></button>}
                      {a.status==="paused"&&<button className="gbtn" onClick={()=>toggle(a.id,"active")} title="Reactivar"><I n="play" s={14}/></button>}
                      {a.status!=="closed"&&<button className="gbtn" onClick={()=>toggle(a.id,"closed")} title="Cerrar"><I n="x" s={14}/></button>}
                    </div>}
                    {!admin&&isCompleted&&<span style={{fontSize:11,color:"var(--green)",fontWeight:500}}>✓ Completo</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      }
    </div>
  );
}

// ── Create Analysis ─────────────────────────────────────────────────
function CreateAnalysis() {
  const {templates,setAnalyses,nav,user,users}=useApp();
  const pubs=templates.filter(t=>t.status==="published");
  const ops=users.filter(u=>u.role==="operator"&&u.orgId===user.orgId&&u.status!=="inactive");
  const [f,setF]=useState({name:"",tid:"",iters:3,assign:"open",ops:[],start:"",end:""});
  const go=()=>{
    if(!f.name||!f.tid)return;
    setAnalyses(p=>[...p,{id:uid(),name:f.name,tid:f.tid,iters:+f.iters||1,done:0,assign:f.assign,ops:f.ops,status:"active",orgId:user.orgId,by:user.id,start:f.start,end:f.end,at:new Date().toISOString()}]);
    nav("analyses");
  };
  return (
    <div style={{maxWidth:560,animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
        <button className="gbtn" onClick={()=>nav("analyses")}><I n="back" s={16}/></button>
        <h2 style={{fontSize:20,fontWeight:700}}>Crear Análisis</h2>
      </div>
      <div className="card"><div style={{padding:20}}>
        <div className="fg"><label className="lbl">Nombre del Análisis *</label><input className="inp" value={f.name} onChange={e=>setF({...f,name:e.target.value})} placeholder="Ej: Estudio Sucursales Q1 2026"/></div>
        <div className="fg"><label className="lbl">Template *</label>
          <select className="inp sel" value={f.tid} onChange={e=>setF({...f,tid:e.target.value})}>
            <option value="">Seleccionar...</option>{pubs.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select></div>
        <div className="grid2">
          <div className="fg"><label className="lbl">Repeticiones</label><input className="inp" type="number" min={1} value={f.iters} onChange={e=>setF({...f,iters:e.target.value})}/></div>
          <div className="fg"><label className="lbl">Asignación</label>
            <select className="inp sel" value={f.assign} onChange={e=>setF({...f,assign:e.target.value})}>
              <option value="open">Abierto (todos)</option><option value="specific">Operadores específicos</option>
            </select></div>
        </div>
        {f.assign==="specific"&&<div className="fg"><label className="lbl">Operadores</label>
          {ops.map(o=><label key={o.id} style={{display:"flex",alignItems:"center",gap:6,fontSize:12,padding:"3px 0",cursor:"pointer"}}>
            <input type="checkbox" checked={f.ops.includes(o.id)} onChange={e=>{const ns=e.target.checked?[...f.ops,o.id]:f.ops.filter(x=>x!==o.id);setF({...f,ops:ns});}}/>{o.name}
          </label>)}
        </div>}
        <div className="grid2">
          <div className="fg"><label className="lbl">Fecha inicio</label><input className="inp" type="date" value={f.start} onChange={e=>setF({...f,start:e.target.value})}/></div>
          <div className="fg"><label className="lbl">Fecha límite</label><input className="inp" type="date" value={f.end} onChange={e=>setF({...f,end:e.target.value})}/></div>
        </div>
        <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:8}}>
          <button className="btn sec" onClick={()=>nav("analyses")}>Cancelar</button>
          <button className="btn primary" onClick={go} disabled={!f.name||!f.tid}>Publicar Análisis</button>
        </div>
      </div></div>
    </div>
  );
}

// ── Analysis Detail (Admin) ─────────────────────────────────────────
function AnalysisDetail() {
  const {navParams:np,analyses,responses,templates,nav,users,customRegs,user}=useApp();
  const a=analyses.find(x=>x.id===np?.aid);
  const tpl=templates.find(t=>t.id===a?.tid);
  const resps=responses.filter(r=>r.aid===a?.id&&r.status==="submitted");
  const [showRpt,setShowRpt]=useState(false);
  const [rpt,setRpt]=useState(null);
  const [rptL,setRptL]=useState(false);
  const [rptErr,setRptErr]=useState(false);

  if(!a)return <Empty title="No encontrado" action={<button className="btn sec" onClick={()=>nav("analyses")}>Volver</button>}/>;

  const genReport=async()=>{
    setShowRpt(true);setRptErr(false);setRpt(null);
    if(resps.length===0) return;
    setRptL(true);
    const r=await aiReport(a,resps,tpl);
    setRptL(false);
    if(!r||r.score===0&&r.risk==="N/A"){setRptErr(true);return;}
    setRpt(r);
  };

  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18,flexWrap:"wrap"}}>
        <button className="gbtn" onClick={()=>nav("analyses")}><I n="back" s={16}/></button>
        <div style={{flex:1}}><h2 style={{fontSize:18,fontWeight:700}}>{a.name}</h2><p style={{fontSize:12,color:"var(--t3)",display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>{tpl?.name} · <StatusB s={a.status}/>{tpl?.instType&&<Badge c={getInstType(tpl.instType)?.color||"muted"}>{getInstType(tpl.instType)?.industry||""}</Badge>}</p></div>
        <button className="btn primary" onClick={genReport}><I n="bar" s={14}/> Generar Informe {resps.length>0&&`(${resps.length})`}</button>
      </div>
      <div className="grid4" style={{marginBottom:18}}>
        {[["Iteraciones",`${resps.length} / ${a.iters}`],["Estado",null,<StatusB s={a.status}/>],["Inicio",fmt(a.start)],["Vencimiento",fmt(a.end)]].map(([l,v,c],i)=>
          <div key={i} className="card" style={{padding:14}}><p style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:.5,color:"var(--t3)",marginBottom:4}}>{l}</p>{c||<p style={{fontSize:16,fontWeight:600}}>{v}</p>}</div>
        )}
      </div>
      {tpl?.selectedRegs?.length>0&&<div className="card" style={{padding:"10px 16px",marginBottom:18,display:"flex",gap:4,flexWrap:"wrap",alignItems:"center"}}>
        <span style={{fontSize:9,fontWeight:600,color:"var(--t3)",textTransform:"uppercase",letterSpacing:.5}}>Normativa aplicada:</span>
        {tpl.selectedRegs.map(r=><span key={r.id} style={{fontSize:9,padding:"2px 7px",borderRadius:4,background:r.type==="custom"?"var(--amber-bg)":"var(--bg3)",border:`1px solid ${r.type==="custom"?"rgba(245,158,11,.2)":"var(--border)"}`,color:r.type==="custom"?"var(--amber)":"var(--t2)"}}>{r.name}</span>)}
      </div>}
      <div className="card">
        <div className="card-h"><h3>Respuestas ({resps.length})</h3></div>
        {resps.length===0?<Empty title="Sin respuestas" text="Aún no hay iteraciones completadas."/>:
          <div style={{overflowX:"auto"}}><table><thead><tr><th>Operador</th><th>Fecha</th><th>Estado</th><th></th></tr></thead>
          <tbody>{resps.map(r=>{
            const op=users.find(u=>u.id===r.uid);
            return <tr key={r.id}><td>{op?.name||"—"}</td><td style={{fontSize:12}}>{fmt(r.at)}</td><td><StatusB s={r.status}/></td>
              <td><button className="gbtn" onClick={()=>nav("one-pager",{rid:r.id})}>One-Pager →</button></td></tr>;
          })}</tbody></table></div>
        }
      </div>
      {showRpt&&<Modal title="Informe General Consolidado" onClose={()=>setShowRpt(false)} wide>
        {resps.length===0?(
          <div style={{textAlign:"center",padding:40}}><I n="alert" s={36}/><h4 style={{fontSize:14,fontWeight:600,color:"var(--t2)",margin:"12px 0 6px"}}>Sin datos para generar informe</h4><p style={{fontSize:12.5,color:"var(--t3)",lineHeight:1.5,maxWidth:360,margin:"0 auto"}}>Se necesita al menos una iteración completada por un operador para poder generar el informe consolidado.</p></div>
        ):rptErr?(
          <div style={{textAlign:"center",padding:40}}><I n="alert" s={36}/><h4 style={{fontSize:14,fontWeight:600,color:"var(--amber)",margin:"12px 0 6px"}}>Error al generar el informe</h4><p style={{fontSize:12.5,color:"var(--t3)",lineHeight:1.5,maxWidth:360,margin:"0 auto 16px"}}>La generación con IA no pudo completarse. Esto puede ocurrir por alta demanda o un error temporal.</p><button className="btn primary" onClick={genReport}>Reintentar</button></div>
        ):rptL?<div style={{textAlign:"center",padding:50}}><div className="spin"/><p style={{fontSize:12,color:"var(--t3)",marginTop:10}}>Generando informe consolidado con IA...</p><p style={{fontSize:11,color:"var(--t3)",marginTop:4}}>Esto puede tomar unos segundos</p></div>:rpt?<ReportView rpt={rpt} normTags={tpl?.selectedRegs?.length?
          tpl.selectedRegs.map(r=><span key={r.id} style={{fontSize:9,padding:"2px 7px",borderRadius:4,background:r.type==="custom"?"var(--amber-bg)":"var(--bg3)",border:`1px solid ${r.type==="custom"?"rgba(245,158,11,.2)":"var(--border)"}`,color:r.type==="custom"?"var(--amber)":"var(--t2)"}}>{r.name}</span>)
        :null}/>:null}
      </Modal>}
    </div>
  );
}

// ── Report View ─────────────────────────────────────────────────────
function ReportView({rpt,normTags}) {
  const Finding=({text,color="var(--red)"})=><div style={{padding:"8px 12px",background:"var(--bg3)",borderRadius:7,marginBottom:5,borderLeft:`3px solid ${color}`,fontSize:12.5,lineHeight:1.5}}>{text}</div>;
  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",gap:20,alignItems:"center",marginBottom:20,padding:16,background:"var(--bg3)",borderRadius:10}}>
        <ScoreRing score={rpt.score||0}/><div><p style={{fontSize:10,color:"var(--t3)",textTransform:"uppercase"}}>Score General</p><RiskB level={rpt.risk||"N/A"}/></div>
      </div>
      {normTags&&normTags.length>0&&<div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:14,alignItems:"center"}}>
        <span style={{fontSize:9,fontWeight:600,color:"var(--t3)",textTransform:"uppercase",letterSpacing:.5}}>Normativa aplicada:</span>
        {normTags}
      </div>}
      <div style={{background:"linear-gradient(135deg,rgba(59,130,246,.06),rgba(6,182,212,.06))",border:"1px solid rgba(59,130,246,.15)",borderRadius:9,padding:"12px 14px",marginBottom:18,fontSize:12.5,lineHeight:1.6,color:"var(--t2)"}}>
        <p style={{fontSize:9,fontWeight:700,color:"var(--blue)",marginBottom:3}}>✦ RESUMEN EJECUTIVO</p>
        <p>{rpt.summary}</p>
      </div>
      {rpt.kpis?.length>0&&<div style={{marginBottom:16}}><h4 style={{fontSize:13,fontWeight:600,marginBottom:8}}>KPIs</h4>
        <div className="grid3">{rpt.kpis.map((k,i)=><div key={i} className="card" style={{padding:12}}><p style={{fontSize:10,color:"var(--t3)",textTransform:"uppercase"}}>{k.name}</p><p style={{fontSize:18,fontWeight:700}}>{k.value}</p><p style={{fontSize:10,color:"var(--t3)"}}>{k.trend==="up"?"↑":"↓"} {k.trend}</p></div>)}</div></div>}
      {rpt.vulns?.length>0&&<div style={{marginBottom:16}}><h4 style={{fontSize:13,fontWeight:600,color:"var(--red)",marginBottom:6}}>Vulnerabilidades Sistémicas</h4>{rpt.vulns.map((v,i)=><Finding key={i} text={v}/>)}</div>}
      {rpt.strategies?.length>0&&<div style={{marginBottom:16}}><h4 style={{fontSize:13,fontWeight:600,marginBottom:6}}>Estrategias de Mitigación</h4>
        {rpt.strategies.map((s,i)=><div key={i} style={{padding:"8px 12px",background:"var(--bg3)",borderRadius:7,marginBottom:5,borderLeft:"3px solid var(--amber)",fontSize:12.5,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span>{s.text}</span><Badge c={s.priority==="Alta"?"red":s.priority==="Media"?"amber":"green"}>{s.priority}</Badge>
        </div>)}</div>}
      {rpt.actions?.length>0&&<div style={{marginBottom:16}}><h4 style={{fontSize:13,fontWeight:600,marginBottom:6}}>Medidas Correctivas</h4>
        {rpt.actions.map((a,i)=><div key={i} style={{padding:"8px 12px",background:"var(--bg3)",borderRadius:7,marginBottom:5,borderLeft:"3px solid var(--cyan)",fontSize:12.5,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span>{a.text}</span><Badge c={a.urgency==="Alta"?"red":"amber"}>{a.urgency}</Badge>
        </div>)}</div>}
      {rpt.conclusions&&<div style={{marginBottom:16}}><h4 style={{fontSize:13,fontWeight:600,marginBottom:6}}>Conclusiones</h4><p style={{fontSize:12.5,lineHeight:1.6,color:"var(--t2)"}}>{rpt.conclusions}</p></div>}
      <p style={{fontSize:10,color:"var(--t3)",textAlign:"center",padding:10,background:"var(--bg3)",borderRadius:7}}>ⓘ Informe generado con asistencia de IA — Se recomienda validación profesional antes de entrega.</p>
    </div>
  );
}

// ── Response Form ───────────────────────────────────────────────────
function ResponseForm() {
  const {navParams:np,analyses,templates,responses,setResponses,setAnalyses,nav,user}=useApp();
  const a=analyses.find(x=>x.id===np?.aid);
  const tpl=templates.find(t=>t.id===a?.tid);
  const [data,setData]=useState({});
  const [obs,setObs]=useState({});
  const [saving,setSaving]=useState(false);
  const [submitErr,setSubmitErr]=useState(null);
  const draft=responses.find(r=>r.aid===a?.id&&r.uid===user.id&&r.status==="draft");

  useEffect(()=>{if(draft){setData(draft.data||{});setObs(draft.obs||{});}},[]);

  if(!a||!tpl)return <Empty title="No encontrado" action={<button className="btn sec" onClick={()=>nav("analyses")}>Volver</button>}/>;
  const subCount=responses.filter(r=>r.aid===a.id&&r.status==="submitted").length;
  if(subCount>=a.iters) return <Empty title="Análisis Completo" text={`Todas las iteraciones (${a.iters}) han sido completadas.`} action={<button className="btn sec" onClick={()=>nav("analyses")}>Volver</button>}/>;

  const setV=(fid,v)=>setData(p=>({...p,[fid]:v}));
  const setO=(fid,v)=>setObs(p=>({...p,[fid]:v}));

  const saveDraft=()=>{
    const r=draft||{id:uid(),aid:a.id,uid:user.id};
    r.data=data;r.obs=obs;r.status="draft";
    setResponses(p=>draft?p.map(rr=>rr.id===r.id?{...r}:rr):[...p,r]);
  };

  const submit=async()=>{
    const miss=tpl.fields.filter(f=>f.req&&data[f.id]===undefined&&data[f.id]!==0&&data[f.id]!==false);
    if(miss.length){setSubmitErr(miss.map(f=>f.label));return;}
    setSubmitErr(null);setSaving(true);
    const r=draft||{id:uid(),aid:a.id,uid:user.id};
    r.data=data;r.obs=obs;r.status="submitted";r.at=new Date().toISOString();
    const ev=await aiOnePager(a,r,tpl);
    r.eval=ev;
    setResponses(p=>draft?p.map(rr=>rr.id===r.id?{...r}:rr):[...p,r]);
    setAnalyses(p=>p.map(aa=>aa.id===a.id?{...aa,done:(aa.done||0)+1,status:((aa.done||0)+1)>=aa.iters?"completed":aa.status}:aa));
    setSaving(false);
    nav("one-pager",{rid:r.id});
  };

  const renderField=(f)=>{
    const v=data[f.id];
    switch(f.type){
      case "text": return <textarea className="inp ta" value={v||""} onChange={e=>setV(f.id,e.target.value)} placeholder="Escriba aquí..." rows={2}/>;
      case "number": return <input className="inp" type="number" value={v??""}  onChange={e=>setV(f.id,e.target.value)}/>;
      case "percentage": return <div style={{display:"flex",alignItems:"center",gap:8}}><input className="inp" type="number" min={0} max={100} value={v??""} onChange={e=>setV(f.id,e.target.value)} style={{width:90}}/><span style={{color:"var(--t3)"}}>%</span><div style={{flex:1}}><ProgressBar pct={v||0}/></div></div>;
      case "select": return <select className="inp sel" value={v||""} onChange={e=>setV(f.id,e.target.value)}><option value="">Seleccionar...</option>{f.opts?.map(o=><option key={o} value={o}>{o}</option>)}</select>;
      case "likert": return <div style={{display:"flex",gap:4}}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setV(f.id,n)} style={{flex:1,padding:"8px 4px",textAlign:"center",border:`1px solid ${v===n?"var(--blue)":"var(--border)"}`,borderRadius:6,background:v===n?"var(--blue)":"var(--bg3)",color:v===n?"#fff":"var(--t2)",fontSize:13,fontWeight:500,cursor:"pointer"}}>{n}</button>)}</div>;
      case "yesno": return <div><div style={{display:"flex",gap:6}}>
        <button onClick={()=>setV(f.id,true)} style={{flex:1,padding:10,textAlign:"center",border:`1px solid ${v===true?"var(--green)":"var(--border)"}`,borderRadius:7,background:v===true?"rgba(16,185,129,.12)":"var(--bg3)",color:v===true?"var(--green)":"var(--t2)",fontSize:13,fontWeight:600,cursor:"pointer"}}>Sí</button>
        <button onClick={()=>setV(f.id,false)} style={{flex:1,padding:10,textAlign:"center",border:`1px solid ${v===false?"var(--red)":"var(--border)"}`,borderRadius:7,background:v===false?"rgba(239,68,68,.12)":"var(--bg3)",color:v===false?"var(--red)":"var(--t2)",fontSize:13,fontWeight:600,cursor:"pointer"}}>No</button>
      </div>{v===false&&<textarea className="inp ta" style={{marginTop:7}} placeholder="Observaciones..." value={obs[f.id]||""} onChange={e=>setO(f.id,e.target.value)} rows={2}/>}</div>;
      case "file": return <div style={{border:"2px dashed var(--border)",borderRadius:8,padding:18,textAlign:"center",cursor:"pointer"}} onClick={()=>{const d=prompt("Describa la evidencia (simulación MVP):");if(d)setV(f.id,{name:`evidencia_${Date.now()}.jpg`,desc:d});}}>
        {v?<p style={{fontSize:12,color:"var(--green)"}}>✓ {v.name} — {v.desc}</p>:<p style={{fontSize:12,color:"var(--t3)"}}>Clic para adjuntar archivo</p>}</div>;
      default: return <input className="inp" value={v||""} onChange={e=>setV(f.id,e.target.value)}/>;
    }
  };

  return (
    <div style={{maxWidth:740,animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18,flexWrap:"wrap"}}>
        <button className="gbtn" onClick={()=>nav("analyses")}><I n="back" s={16}/></button>
        <div style={{flex:1}}><h2 style={{fontSize:17,fontWeight:700}}>{a.name}</h2><p style={{fontSize:12,color:"var(--t3)",display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>{tpl.name} · Iteración {subCount+1} de {a.iters}{tpl.instType&&<Badge c={getInstType(tpl.instType)?.color||"muted"}>{getInstType(tpl.instType)?.industry||""}</Badge>}</p></div>
        <div style={{display:"flex",gap:7}}>
          <button className="btn sec" onClick={saveDraft}>Guardar Borrador</button>
          <button className="btn primary" onClick={submit} disabled={saving}>{saving?<><div className="spin" style={{width:14,height:14,borderWidth:2}}/>Evaluando...</>:"Enviar Respuesta"}</button>
        </div>
      </div>
      {submitErr&&<div style={{padding:"10px 14px",background:"var(--red-bg)",border:"1px solid rgba(239,68,68,.25)",borderRadius:8,marginBottom:14,display:"flex",gap:8,alignItems:"flex-start"}}>
        <I n="alert" s={16}/><div><p style={{fontSize:12,fontWeight:600,color:"var(--red)",marginBottom:3}}>Complete los campos obligatorios:</p>
        {submitErr.map((l,i)=><p key={i} style={{fontSize:11.5,color:"var(--t2)",lineHeight:1.4}}>• {l}</p>)}</div>
      </div>}
      {tpl.sections.sort((a,b)=>a.ord-b.ord).map(s=>{
        const sf=tpl.fields.filter(f=>f.sec===s.id).sort((a,b)=>a.ord-b.ord);
        if(!sf.length)return null;
        return <div key={s.id} className="card" style={{marginBottom:14}}>
          <div className="card-h"><h3>{s.title}</h3></div>
          <div style={{padding:16}}>{sf.map(f=><div key={f.id} className="fg"><label className="lbl">{f.label} {f.req&&<span style={{color:"var(--red)"}}>*</span>}</label>{renderField(f)}</div>)}</div>
        </div>;
      })}
    </div>
  );
}

// ── One-Pager Page ──────────────────────────────────────────────────
function OnePager() {
  const {navParams:np,responses,analyses,templates,nav,user,users}=useApp();
  const r=responses.find(x=>x.id===np?.rid);
  const a=analyses.find(x=>x.id===r?.aid);
  const tpl=templates.find(t=>t.id===a?.tid);
  const ev=r?.eval;
  if(!r||!ev) return <Empty title="One-Pager no disponible" text="La evaluación IA no está lista." action={<button className="btn sec" onClick={()=>nav("analyses")}>Volver</button>}/>;
  const op=users.find(u=>u.id===r.uid);
  return (
    <div style={{maxWidth:800,animation:"fadeUp .3s ease"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
        <button className="gbtn" onClick={()=>nav(user.role==="admin"?"analysis-detail":"analyses",{aid:a.id})}><I n="back" s={16}/></button>
        <div><h2 style={{fontSize:17,fontWeight:700}}>One-Pager de Resultados</h2>
          <p style={{fontSize:12,color:"var(--t3)",display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>{a?.name} · {op?.name} · {fmt(r.at)}</p>
          {tpl?.selectedRegs?.length>0&&<div style={{display:"flex",gap:3,flexWrap:"wrap",marginTop:4}}>
            {tpl.selectedRegs.map(rg=><span key={rg.id} style={{fontSize:9,padding:"2px 6px",borderRadius:4,background:rg.type==="custom"?"var(--amber-bg)":"var(--bg3)",border:`1px solid ${rg.type==="custom"?"rgba(245,158,11,.2)":"var(--border)"}`,color:rg.type==="custom"?"var(--amber)":"var(--t2)"}}>{rg.name}</span>)}
          </div>}
        </div>
      </div>
      <div className="card" style={{marginBottom:14}}>
        <div style={{padding:18,display:"flex",gap:20,alignItems:"center"}}>
          <ScoreRing score={ev.score||0}/><div><p style={{fontSize:10,color:"var(--t3)",textTransform:"uppercase"}}>Score General de Riesgo</p><div style={{marginTop:4}}><RiskB level={ev.risk||"N/A"}/></div></div>
        </div>
      </div>
      {ev.dims?.length>0&&<div className="card" style={{marginBottom:14}}>
        <div className="card-h"><h3>Desglose por Dimensión</h3></div>
        <div style={{padding:16}}>{ev.dims.map((d,i)=>(
          <div key={i} style={{marginBottom:12}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
              <span style={{fontSize:12.5,fontWeight:500}}>{d.name}</span>
              <span style={{fontSize:12.5,fontWeight:700,color:d.score>=70?"var(--green)":d.score>=40?"var(--amber)":"var(--red)"}}>{d.score}/100</span>
            </div>
            <ProgressBar pct={d.score} color={d.score>=70?"var(--green)":d.score>=40?"var(--amber)":"var(--red)"}/>
            {d.note&&<p style={{fontSize:11,color:"var(--t3)",marginTop:3}}>{d.note}</p>}
          </div>
        ))}</div>
      </div>}
      <div className="grid2" style={{marginBottom:14}}>
        {ev.critical?.length>0&&<div className="card"><div className="card-h"><h3 style={{color:"var(--red)"}}>⚠ Hallazgos Críticos</h3></div><div style={{padding:14}}>{ev.critical.map((c,i)=><div key={i} style={{padding:"7px 10px",background:"var(--bg3)",borderRadius:6,marginBottom:4,borderLeft:"3px solid var(--red)",fontSize:12,lineHeight:1.4}}>{c}</div>)}</div></div>}
        {ev.positive?.length>0&&<div className="card"><div className="card-h"><h3 style={{color:"var(--green)"}}>✓ Aspectos Positivos</h3></div><div style={{padding:14}}>{ev.positive.map((p,i)=><div key={i} style={{padding:"7px 10px",background:"var(--bg3)",borderRadius:6,marginBottom:4,borderLeft:"3px solid var(--green)",fontSize:12,lineHeight:1.4}}>{p}</div>)}</div></div>}
      </div>
      {ev.actions?.length>0&&<div className="card"><div className="card-h"><h3>→ Acciones Inmediatas</h3></div><div style={{padding:14}}>{ev.actions.map((a,i)=><div key={i} style={{padding:"7px 10px",background:"var(--bg3)",borderRadius:6,marginBottom:4,borderLeft:"3px solid var(--amber)",fontSize:12,lineHeight:1.4}}>{a}</div>)}</div></div>}
      <p style={{fontSize:10,color:"var(--t3)",textAlign:"center",marginTop:14}}>ⓘ Generado con asistencia de IA · Validación profesional recomendada</p>
    </div>
  );
}

// ── Settings Page (Admin) ────────────────────────────────────────────
function SettingsPage() {
  const {user,users,setUsers,customRegs,setCustomRegs,darkMode,setDarkMode,templates}=useApp();
  const org=users.filter(u=>u.orgId===user.orgId);
  const [tab,setTab]=useState("users");
  const [showNew,setShowNew]=useState(false);
  const [nf,setNf]=useState({name:"",email:"",role:"operator",pw:""});
  const [menuId,setMenuId]=useState(null);
  const [userErr,setUserErr]=useState("");
  const [showUpload,setShowUpload]=useState(false);
  const [regForm,setRegForm]=useState({name:"",instType:"",desc:""});

  const createUser=()=>{
    if(!nf.name||!nf.email||!nf.pw)return;
    if(users.find(u=>u.email===nf.email)){setUserErr("Email ya registrado.");return;}
    setUserErr("");
    setUsers(p=>[...p,{id:uid(),email:nf.email,name:nf.name,pw:nf.pw,role:nf.role,orgId:user.orgId,status:"active"}]);
    setNf({name:"",email:"",role:"operator",pw:""});setShowNew(false);
  };
  const toggleStatus=(id)=>{setUsers(p=>p.map(u=>u.id===id?{...u,status:u.status==="inactive"?"active":"inactive"}:u));setMenuId(null);};

  const uploadReg=()=>{
    if(!regForm.name)return;
    setCustomRegs(p=>[...p,{id:uid(),name:regForm.name,instType:regForm.instType||null,desc:regForm.desc,orgId:user.orgId,status:"ready",at:new Date().toISOString()}]);
    setRegForm({name:"",instType:"",desc:""});setShowUpload(false);
  };
  const removeReg=(id)=>setCustomRegs(p=>p.filter(r=>r.id!==id));
  const orgRegs=customRegs.filter(r=>r.orgId===user.orgId);

  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <h2 style={{fontSize:20,fontWeight:700,marginBottom:18}}>Configuraciones</h2>
      <div className="tabs" style={{marginBottom:18}}>
        {[["users","Usuarios"],["regulations","Normativa Personalizada"],["appearance","Apariencia"]].map(([k,l])=>
          <button key={k} className={`tab ${tab===k?"active":""}`} onClick={()=>setTab(k)}>{l}</button>
        )}
      </div>

      {/* ── Usuarios Tab ── */}
      {tab==="users"&&<div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <p style={{fontSize:13,color:"var(--t3)"}}>Gestionar usuarios de la organización</p>
          <button className="btn primary" onClick={()=>setShowNew(true)}><I n="plus" s={15}/> Nuevo Usuario</button>
        </div>
        <div className="card"><div style={{overflowX:"auto"}}><table><thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th><th style={{width:40}}></th></tr></thead>
          <tbody>{org.map(u=>(
            <tr key={u.id} style={{opacity:u.status==="inactive"?.5:1}}>
              <td style={{fontWeight:500}}>{u.name}</td>
              <td style={{fontSize:12,color:"var(--t3)"}}>{u.email}</td>
              <td><Badge c={u.role==="admin"?"blue":"cyan"}>{u.role==="admin"?"Administrador":"Operador"}</Badge></td>
              <td><Badge c={u.status==="inactive"?"red":"green"}>{u.status==="inactive"?"Inactivo":"Activo"}</Badge></td>
              <td style={{position:"relative"}}>
                {u.id!==user.id&&<>
                  <button className="gbtn" onClick={(e)=>{e.stopPropagation();setMenuId(menuId===u.id?null:u.id);}} style={{padding:"4px 6px",fontSize:16,lineHeight:1}}>⋮</button>
                  {menuId===u.id&&<div style={{position:"absolute",right:0,top:"100%",background:"var(--bg2)",border:"1px solid var(--border)",borderRadius:8,boxShadow:"0 4px 20px rgba(0,0,0,.4)",zIndex:20,minWidth:150,overflow:"hidden"}}>
                    <button className="gbtn" style={{width:"100%",textAlign:"left",padding:"9px 14px",fontSize:12,borderRadius:0,color:u.status==="inactive"?"var(--green)":"var(--red)"}} onClick={()=>toggleStatus(u.id)}>
                      {u.status==="inactive"?"✓ Reactivar usuario":"✗ Desactivar usuario"}
                    </button>
                  </div>}
                </>}
              </td>
            </tr>
          ))}</tbody></table></div></div>
        {menuId&&<div style={{position:"fixed",inset:0,zIndex:15}} onClick={()=>setMenuId(null)}/>}
        {showNew&&<Modal title="Nuevo Usuario" onClose={()=>setShowNew(false)}>
          <div className="fg"><label className="lbl">Nombre completo *</label><input className="inp" value={nf.name} onChange={e=>setNf({...nf,name:e.target.value})} placeholder="Ej: María López"/></div>
          <div className="fg"><label className="lbl">Email *</label><input className="inp" type="email" value={nf.email} onChange={e=>setNf({...nf,email:e.target.value})} placeholder="maria@empresa.com"/></div>
          <div className="grid2">
            <div className="fg"><label className="lbl">Rol</label>
              <select className="inp sel" value={nf.role} onChange={e=>setNf({...nf,role:e.target.value})}>
                <option value="operator">Operador</option><option value="admin">Administrador</option>
              </select></div>
            <div className="fg"><label className="lbl">Contraseña *</label><input className="inp" type="password" value={nf.pw} onChange={e=>setNf({...nf,pw:e.target.value})} placeholder="••••••"/></div>
          </div>
          <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:8}}>
            {userErr&&<p style={{fontSize:12,color:"var(--red)",flex:1,alignSelf:"center"}}>{userErr}</p>}
            <button className="btn sec" onClick={()=>{setShowNew(false);setUserErr("");}}>Cancelar</button>
            <button className="btn primary" onClick={createUser} disabled={!nf.name||!nf.email||!nf.pw}>Crear Usuario</button>
          </div>
        </Modal>}
      </div>}

      {/* ── Normativa Personalizada Tab ── */}
      {tab==="regulations"&&<div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <div>
            <p style={{fontSize:13,color:"var(--t3)"}}>Normativa propia de la organización. Se inyecta automáticamente en las evaluaciones de IA.</p>
          </div>
          <button className="btn primary" onClick={()=>setShowUpload(true)}><I n="upload" s={15}/> Subir Normativa</button>
        </div>
        {orgRegs.length===0?<div className="card"><Empty title="Sin normativa personalizada" text="Suba documentos normativos propios de su organización (políticas internas, normas regionales, etc.) para que la IA los utilice en sus evaluaciones."/></div>:
          <div style={{display:"grid",gap:10}}>
            {orgRegs.map(r=>{
              const it=r.instType?getInstType(r.instType):null;
              return <div key={r.id} className="card" style={{padding:16}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                      <I n="doc" s={15}/>
                      <span style={{fontSize:14,fontWeight:600}}>{r.name}</span>
                      <Badge c="green">{r.status==="ready"?"Vectorizado":"Procesando"}</Badge>
                    </div>
                    <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:3}}>
                      {it?<Badge c={it.color}>{it.label}</Badge>:<Badge c="muted">Todos los tipos</Badge>}
                    </div>
                    {r.desc&&<p style={{fontSize:12,color:"var(--t3)"}}>{r.desc}</p>}
                    <p style={{fontSize:10,color:"var(--t3)",marginTop:3}}>Subido: {fmt(r.at)}</p>
                  </div>
                  <button className="gbtn" onClick={()=>removeReg(r.id)} style={{color:"var(--red)"}}><I n="x" s={16}/></button>
                </div>
              </div>;
            })}
          </div>
        }
        {showUpload&&<Modal title="Subir Normativa Personalizada" onClose={()=>setShowUpload(false)}>
          <div className="fg"><label className="lbl">Nombre del documento *</label><input className="inp" value={regForm.name} onChange={e=>setRegForm({...regForm,name:e.target.value})} placeholder="Ej: Política de Seguridad Interna v3"/></div>
          <div className="fg"><label className="lbl">Tipo de Instalaciones (dejar vacío para aplicar a todos)</label>
            <select className="inp sel" value={regForm.instType} onChange={e=>setRegForm({...regForm,instType:e.target.value})}>
              <option value="">Todos los tipos de instalaciones</option>
              {INSTALLATION_TYPES.map(bt=><option key={bt.id} value={bt.id}>{bt.label}</option>)}
            </select></div>
          <div className="fg"><label className="lbl">Descripción breve</label><textarea className="inp ta" value={regForm.desc} onChange={e=>setRegForm({...regForm,desc:e.target.value})} placeholder="Descripción opcional del contenido normativo..." rows={2}/></div>
          <div style={{padding:"12px 14px",background:"var(--bg3)",borderRadius:8,marginBottom:14,border:"2px dashed var(--border)",textAlign:"center",cursor:"pointer"}}>
            <I n="upload" s={24}/><p style={{fontSize:12,color:"var(--t3)",marginTop:6}}>Simulación MVP: el archivo se registrará sin upload real.</p>
            <p style={{fontSize:11,color:"var(--t3)"}}>En producción: PDF, DOCX → vectorización automática con RAG</p>
          </div>
          <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>
            <button className="btn sec" onClick={()=>setShowUpload(false)}>Cancelar</button>
            <button className="btn primary" onClick={uploadReg} disabled={!regForm.name}>Registrar Normativa</button>
          </div>
        </Modal>}
      </div>}

      {/* ── Apariencia Tab ── */}
      {tab==="appearance"&&<div>
        <div className="card" style={{padding:20}}>
          <h3 style={{fontSize:15,fontWeight:600,marginBottom:14}}>Tema de la Aplicación</h3>
          <div style={{display:"flex",gap:12}}>
            <div onClick={()=>setDarkMode(true)} style={{flex:1,padding:20,borderRadius:10,border:`2px solid ${darkMode?"var(--blue)":"var(--border)"}`,background:darkMode?"var(--blue-bg)":"var(--bg3)",cursor:"pointer",textAlign:"center",transition:"all .15s"}}>
              <div style={{width:40,height:40,borderRadius:8,background:"#0f172a",margin:"0 auto 8px",display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{color:"#f0f4f8",fontSize:12,fontWeight:700}}>SA</span></div>
              <p style={{fontSize:13,fontWeight:600}}>Dark Mode</p>
              <p style={{fontSize:11,color:"var(--t3)"}}>Tema oscuro (predeterminado)</p>
            </div>
            <div onClick={()=>setDarkMode(false)} style={{flex:1,padding:20,borderRadius:10,border:`2px solid ${!darkMode?"var(--blue)":"var(--border)"}`,background:!darkMode?"var(--blue-bg)":"var(--bg3)",cursor:"pointer",textAlign:"center",transition:"all .15s"}}>
              <div style={{width:40,height:40,borderRadius:8,background:"#f8fafc",margin:"0 auto 8px",display:"flex",alignItems:"center",justifyContent:"center",border:"1px solid #e2e8f0"}}><span style={{color:"#1e293b",fontSize:12,fontWeight:700}}>SA</span></div>
              <p style={{fontSize:13,fontWeight:600}}>Light Mode</p>
              <p style={{fontSize:11,color:"var(--t3)"}}>Tema claro (próximamente)</p>
            </div>
          </div>
          <p style={{fontSize:11,color:"var(--t3)",marginTop:12}}>ⓘ El modo light estará disponible en una próxima versión. Actualmente el tema oscuro es el único disponible.</p>
        </div>
        <div className="card" style={{padding:20,marginTop:14}}>
          <h3 style={{fontSize:15,fontWeight:600,marginBottom:10}}>Facturación</h3>
          <p style={{fontSize:13,color:"var(--t3)",lineHeight:1.5}}>La facturación se gestiona directamente con el equipo de SecureAnalytics. Para consultas sobre planes, facturación o cambios en su suscripción, contacte a su ejecutivo de cuenta.</p>
          <div style={{padding:"10px 14px",background:"var(--bg3)",borderRadius:8,marginTop:10,fontSize:12,color:"var(--t2)"}}>
            Plan actual: <b>Profesional</b> · Contacto: soporte@secureanalytics.com
          </div>
        </div>
      </div>}
    </div>
  );
}

// ── Responses History (Operator) ────────────────────────────────────
function ResponsesHistory() {
  const {user,responses,analyses,templates,nav}=useApp();
  const mine=responses.filter(r=>r.uid===user.id&&r.status==="submitted");
  return (
    <div style={{animation:"fadeUp .3s ease"}}>
      <h2 style={{fontSize:20,fontWeight:700,marginBottom:18}}>Mis Respuestas</h2>
      {mine.length===0?<div className="card"><Empty title="Sin respuestas" text="Aún no ha enviado respuestas."/></div>:
        <div className="card"><div style={{overflowX:"auto"}}><table><thead><tr><th>Análisis</th><th>Fecha</th><th>One-Pager</th></tr></thead>
          <tbody>{mine.map(r=>{
            const a=analyses.find(x=>x.id===r.aid);
            return <tr key={r.id}><td style={{fontWeight:500}}>{a?.name||"—"}</td><td style={{fontSize:12}}>{fmt(r.at)}</td>
              <td><button className="gbtn" onClick={()=>nav("one-pager",{rid:r.id})}>Ver →</button></td></tr>;
          })}</tbody></table></div></div>
      }
    </div>
  );
}

// ── Main App Shell ──────────────────────────────────────────────────
export default function App() {
  const [user,setUser]=useState(null);
  const [page,setPage]=useState("dashboard");
  const [navParams,setNavParams]=useState(null);
  const [templates,setTemplates]=useState([...SEED_TEMPLATES]);
  const [analyses,setAnalyses]=useState([]);
  const [responses,setResponses]=useState([]);
  const [users,setUsers]=useState([...USERS]);
  const [customRegs,setCustomRegs]=useState([]);
  const [darkMode,setDarkMode]=useState(true);
  const [mobOpen,setMobOpen]=useState(false);
  const [sbCol,setSbCol]=useState(false);

  const nav=(pg,params=null)=>{setPage(pg);setNavParams(params);setMobOpen(false);window.scrollTo(0,0);};

  if(!user) return <><style>{CSS}</style><Login users={users} onLogin={u=>{setUser(u);setPage("dashboard");}}/></>;

  const admin=user.role==="admin";
  const navItems=admin?[
    ["dashboard","Dashboard","dash"],
    ["templates","Plantillas","doc"],
    ["analyses","Análisis","box"],
    ["settings","Configuraciones","gear"],
  ]:[
    ["dashboard","Dashboard","dash"],
    ["analyses","Mis Análisis","box"],
    ["responses-history","Mis Respuestas","edit"],
  ];

  const pages={
    dashboard:<Dashboard/>,
    templates:<Templates/>,
    builder:<Builder/>,
    analyses:<Analyses/>,
    "create-analysis":<CreateAnalysis/>,
    "analysis-detail":<AnalysisDetail/>,
    "response-form":<ResponseForm/>,
    "one-pager":<OnePager/>,
    settings:<SettingsPage/>,
    "responses-history":<ResponsesHistory/>,
  };

  const ctx={user,users,setUsers,templates,setTemplates,analyses,setAnalyses,responses,setResponses,customRegs,setCustomRegs,darkMode,setDarkMode,nav,navParams,page};

  return (
    <AppCtx.Provider value={ctx}>
      <style>{CSS}</style>
      <div className="shell">
        {/* Sidebar */}
        <aside className={`sidebar ${mobOpen?"open":""} ${sbCol?"col":""}`}>
          <div className="sb-logo" style={{display:"flex",alignItems:"center",justifyContent:sbCol?"center":"space-between"}}>
            {sbCol?<span style={{fontSize:16,fontWeight:700,color:"var(--blue)"}}>SA</span>:(
              <div>
                <h1 style={{fontSize:15,fontWeight:700}}>Secure<span style={{color:"var(--blue)"}}>Analytics</span></h1>
                <p style={{fontSize:10,color:"var(--t3)",marginTop:1}}>Plataforma de Riesgo Corporativo</p>
              </div>
            )}
            <button className="gbtn sb-toggle" onClick={()=>setSbCol(!sbCol)} title={sbCol?"Expandir":"Colapsar"} style={{padding:4,flexShrink:0}}>
              <I n={sbCol?"play":"back"} s={14}/>
            </button>
          </div>
          <nav className="sb-nav">
            {!sbCol&&<p className="nav-gl">Principal</p>}
            {navItems.map(([pg,label,icon])=>(
              <div key={pg} className={`navitem ${page===pg?"act":""}`} onClick={()=>nav(pg)} title={sbCol?label:""} style={sbCol?{justifyContent:"center",padding:"10px 0"}:{}}>
                <I n={icon} s={17}/>{!sbCol&&<span>{label}</span>}
              </div>
            ))}
          </nav>
          <div className="sb-user" style={sbCol?{justifyContent:"center",padding:"12px 8px",flexDirection:"column",gap:6}:{}}>
            <div className="avatar" title={user.name}>{user.name.split(" ").map(w=>w[0]).join("")}</div>
            {!sbCol&&<>
              <div style={{flex:1,minWidth:0}}>
                <p style={{fontSize:12.5,fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{user.name}</p>
                <p style={{fontSize:10,color:"var(--t3)"}}>{admin?"Administrador":"Operador"}</p>
              </div>
              <button className="gbtn" onClick={()=>setUser(null)} title="Cerrar sesión"><I n="out" s={16}/></button>
            </>}
            {sbCol&&<button className="gbtn" onClick={()=>setUser(null)} title="Cerrar sesión" style={{padding:2}}><I n="out" s={14}/></button>}
          </div>
        </aside>
        {/* Main */}
        <main className={`main ${sbCol?"main-col":""}`}>
          <header className="topbar">
            <button className="hamburger" onClick={()=>setMobOpen(!mobOpen)}><I n="menu" s={20}/></button>
            <h2 style={{fontSize:14,fontWeight:600,flex:1}}>{navItems.find(([p])=>p===page)?.[1]||""}</h2>
            <Badge c="blue">MVP v1.0</Badge>
          </header>
          <div className="page">{pages[page]||<Dashboard/>}</div>
        </main>
        {mobOpen&&<div className="mob-overlay" onClick={()=>setMobOpen(false)}/>}
      </div>
    </AppCtx.Provider>
  );
}

// ── Styles ──────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400&display=swap');
:root {
  --bg1:#080c14; --bg2:#101828; --bg3:#182035; --bg4:#1e2a45;
  --border:#253354; --t1:#f0f4f8; --t2:#94a3b8; --t3:#5a6b87;
  --blue:#3b82f6; --blue-bg:rgba(59,130,246,.12);
  --green:#10b981; --green-bg:rgba(16,185,129,.12);
  --amber:#f59e0b; --amber-bg:rgba(245,158,11,.12);
  --red:#ef4444; --red-bg:rgba(239,68,68,.12);
  --cyan:#06b6d4; --cyan-bg:rgba(6,182,212,.12);
  --muted:#64748b; --muted-bg:rgba(100,116,139,.12);
}
*{margin:0;padding:0;box-sizing:border-box;}
body,#root{font-family:'Outfit',system-ui,sans-serif;background:var(--bg1);color:var(--t1);min-height:100vh;font-size:14px;}
::selection{background:var(--blue);color:#fff;}
.shell{display:flex;min-height:100vh;}
.sidebar{width:250px;background:var(--bg2);border-right:1px solid var(--border);display:flex;flex-direction:column;position:fixed;top:0;left:0;bottom:0;z-index:40;transition:width .25s ease,transform .25s ease;overflow:hidden;}
.sidebar.col{width:60px;}
.sb-logo{padding:18px 18px 14px;border-bottom:1px solid var(--border);}
.sidebar.col .sb-logo{padding:14px 8px 12px;}
.sb-nav{flex:1;padding:10px 8px;overflow-y:auto;}
.sidebar.col .sb-nav{padding:10px 4px;}
.nav-gl{font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:1.2px;color:var(--t3);padding:10px 12px 5px;}
.navitem{display:flex;align-items:center;gap:9px;padding:9px 13px;border-radius:8px;color:var(--t2);font-size:13px;font-weight:450;cursor:pointer;transition:all .12s;margin-bottom:1px;white-space:nowrap;overflow:hidden;}
.navitem:hover{background:var(--bg3);color:var(--t1);}
.navitem.act{background:var(--blue-bg);color:var(--blue);font-weight:600;}
.sb-user{padding:12px 14px;border-top:1px solid var(--border);display:flex;align-items:center;gap:9px;}
.avatar{width:32px;height:32px;border-radius:50%;background:var(--blue);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff;flex-shrink:0;}
.sb-toggle{display:none;}
@media(min-width:901px){.sb-toggle{display:block;}}
.main{flex:1;margin-left:250px;min-height:100vh;transition:margin-left .25s ease;}
.main.main-col{margin-left:60px;}
.topbar{height:52px;border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 22px;gap:10px;background:var(--bg2);position:sticky;top:0;z-index:30;}
.hamburger{display:none;background:none;border:none;color:var(--t1);cursor:pointer;padding:4px;}
.page{padding:22px;max-width:1300px;}
.card{background:var(--bg2);border:1px solid var(--border);border-radius:10px;overflow:hidden;}
.card.hover{cursor:pointer;transition:border-color .15s;}.card.hover:hover{border-color:var(--t3);}
.card-h{padding:13px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;}
.card-h h3{font-size:13px;font-weight:600;}
.btn{display:inline-flex;align-items:center;gap:6px;padding:8px 15px;border-radius:8px;font-size:12.5px;font-weight:550;border:none;cursor:pointer;transition:all .12s;font-family:inherit;white-space:nowrap;}
.btn.primary{background:var(--blue);color:#fff;}.btn.primary:hover{background:#2563eb;}
.btn.sec{background:var(--bg3);color:var(--t1);border:1px solid var(--border);}.btn.sec:hover{background:var(--bg4);}
.btn:disabled{opacity:.45;cursor:not-allowed;}
.gbtn{background:none;border:none;color:var(--t2);cursor:pointer;padding:4px 8px;border-radius:6px;font-size:12px;font-family:inherit;transition:all .12s;}
.gbtn:hover{color:var(--t1);background:var(--bg3);}
.lbl{display:block;font-size:11.5px;font-weight:600;color:var(--t2);margin-bottom:5px;}
.inp{width:100%;padding:8px 11px;border-radius:7px;border:1px solid var(--border);background:var(--bg3);color:var(--t1);font-size:13px;font-family:inherit;outline:none;transition:border-color .12s;}
.inp:focus{border-color:var(--blue);}
.inp.ta{resize:vertical;min-height:60px;}
.inp.sel{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' fill='%235a6b87' viewBox='0 0 16 16'%3E%3Cpath d='M8 11L3 6h10z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;padding-right:28px;}
.fg{margin-bottom:14px;}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;}
.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
.tabs{display:flex;border-bottom:1px solid var(--border);gap:0;}
.tab{padding:9px 16px;font-size:12.5px;font-weight:500;color:var(--t3);background:none;border:none;border-bottom:2px solid transparent;cursor:pointer;font-family:inherit;transition:all .12s;}
.tab:hover{color:var(--t1);}.tab.active{color:var(--blue);border-bottom-color:var(--blue);font-weight:600;}
table{width:100%;border-collapse:collapse;}
th{text-align:left;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:var(--t3);padding:9px 16px;border-bottom:1px solid var(--border);}
td{padding:10px 16px;font-size:12.5px;border-bottom:1px solid var(--border);}
tr:hover td{background:rgba(255,255,255,.015);}
.spin{width:22px;height:22px;border:2.5px solid var(--border);border-top-color:var(--blue);border-radius:50%;animation:sp .55s linear infinite;display:inline-block;}
@keyframes sp{to{transform:rotate(360deg);}}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}
.mob-overlay{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:35;}
@media(max-width:900px){
  .sidebar{transform:translateX(-100%);width:250px !important;}.sidebar.open{transform:translateX(0);}
  .main{margin-left:0 !important;}.hamburger{display:block;}
  .grid2,.grid3,.grid4{grid-template-columns:1fr;}
  .page{padding:14px;}
  .sb-toggle{display:none !important;}
}
@media(min-width:901px)and(max-width:1100px){.grid4{grid-template-columns:repeat(2,1fr);}.grid3{grid-template-columns:repeat(2,1fr);}}
`;
