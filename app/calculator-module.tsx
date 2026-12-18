"use client";

import { useMemo, useState } from "react";
import { Calculator, Copy, History, RotateCcw } from "lucide-react";

type Mode = "simple" | "scientific" | "programmer";
type AngleMode = "deg" | "rad";

const factorial = (value:number) => {
  if (!Number.isInteger(value) || value < 0 || value > 170) throw new Error("Factorielle impossible");
  let result = 1;
  for (let i=2;i<=value;i++) result *= i;
  return result;
};

function evaluate(expression:string, angleMode:AngleMode):number {
  const source = expression.replace(/×/g,"*").replace(/÷/g,"/").replace(/\^/g,"**");
  const allowed = new Set(["sin","cos","tan","asin","acos","atan","sqrt","ln","log","abs","floor","ceil","round","fact","pi","e"]);
  const names = source.match(/[A-Za-z]+/g) || [];
  if (names.some(name=>!allowed.has(name))) throw new Error("Expression invalide");
  if (!/^[0-9A-Za-z+*/().%\s-]+$/.test(source)) throw new Error("Expression invalide");
  const angle = (n:number)=>angleMode==="deg"?n*Math.PI/180:n;
  const unangle = (n:number)=>angleMode==="deg"?n*180/Math.PI:n;
  const fn = Function("sin","cos","tan","asin","acos","atan","sqrt","ln","log","abs","floor","ceil","round","fact","pi","e",
    '"use strict"; return ('+source+');'
  );
  const result = fn(
    (n:number)=>Math.sin(angle(n)),(n:number)=>Math.cos(angle(n)),(n:number)=>Math.tan(angle(n)),
    (n:number)=>unangle(Math.asin(n)),(n:number)=>unangle(Math.acos(n)),(n:number)=>unangle(Math.atan(n)),
    Math.sqrt,Math.log,Math.log10,Math.abs,Math.floor,Math.ceil,Math.round,factorial,Math.PI,Math.E
  );
  if (typeof result!=="number" || !Number.isFinite(result)) throw new Error("Résultat non défini");
  return Number(result.toPrecision(12));
}

const simpleKeys = ["AC","(",")","DEL","7","8","9","÷","4","5","6","×","1","2","3","-","0",".","%","+","±","="];
const scientificKeys = ["sin","cos","tan","√","x²","x!","1/x","ln","log","xʸ","π","e","(",")","AC","DEL","7","8","9","÷","4","5","6","×","1","2","3","-","0",".","%","+","±","="];

export default function CalculatorModule() {
  const [mode,setMode]=useState<Mode>("simple");
  const [angleMode,setAngleMode]=useState<AngleMode>("deg");
  const [expression,setExpression]=useState("0");
  const [fresh,setFresh]=useState(true);
  const [history,setHistory]=useState<{expression:string;result:string}[]>([]);
  const result = useMemo(()=>{try{return String(evaluate(expression,angleMode));}catch{return "—";}},[expression,angleMode]);
  const append=(key:string)=>{
    if(key==="AC"){setExpression("0");setFresh(true);return;}
    if(key==="DEL"){setExpression(v=>v.length>1?v.slice(0,-1):"0");return;}
    if(key==="="){try{const value=String(evaluate(expression,angleMode));setHistory(old=>[{expression,result:value},...old].slice(0,20));setExpression(value);setFresh(true);}catch{setExpression("Erreur");setFresh(true);}return;}
    if(key==="±"){setExpression(v=>v.startsWith("-")?v.slice(1):"-("+v+")");setFresh(false);return;}
    const insert:Record<string,string>={"√":"sqrt(","x²":"^2","x!":"fact(","1/x":"1/(","xʸ":"^","π":"pi","e":"e"};
    const value=insert[key]||key;
    setExpression(old=>{
      if(old==="Erreur" || (fresh && (/[0-9.pi]/.test(key)||["sin","cos","tan","√","ln","log","π","e","1/x"].includes(key)))) return value;
      if(old==="0" && /[0-9]/.test(key)) return value;
      return old+value;
    });
    setFresh(false);
  };
  const scientific = mode==="scientific";
  const keys = scientific?scientificKeys:simpleKeys;
  const numberValue=Number(result);
  const integer=Number.isFinite(numberValue)&&Number.isInteger(numberValue);
  const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);}catch{}};
  return <div>
    <div className="section-head" style={{marginBottom:14,flexWrap:"wrap"}}>
      <div><h2 style={{fontSize:15,margin:0}}>Calculatrice</h2><p className="muted" style={{fontSize:11,margin:"5px 0 0"}}>Choisissez l’affichage adapté à votre façon de calculer.</p></div>
      <div className="form-row" style={{gap:6}}>
        {([["simple","Simple"],["scientific","Scientifique"],["programmer","Programmeur"]] as [Mode,string][]).map(([value,label])=><button key={value} className={mode===value?"primary":"soft-btn"} onClick={()=>setMode(value)} style={{padding:"8px 11px",fontSize:11}}>{label}</button>)}
      </div>
    </div>
    <div className="grid dashboard-grid" style={{gridTemplateColumns:"minmax(0,480px) minmax(230px,1fr)",alignItems:"start"}}>
      <section className="card calc" style={{maxWidth:520,width:"100%"}}>
        <div className="section-head"><span className="tag">{mode==="simple"?"Calcul standard":mode==="scientific"?"Mode scientifique":"Mode programmeur"}</span>{scientific&&<button className="tiny-btn" onClick={()=>setAngleMode(v=>v==="deg"?"rad":"deg")}>{angleMode==="deg"?"DEG":"RAD"}</button>}</div>
        <div className="calc-display" aria-live="polite" style={{minHeight:82,overflowX:"auto",fontSize:32,wordBreak:"break-all"}}>{expression}</div>
        {scientific&&<div className="muted" style={{textAlign:"right",fontSize:11,marginBottom:8}}>Aperçu : {result}</div>}
        <div className="calc-grid" style={{gridTemplateColumns:scientific?"repeat(5,minmax(0,1fr))":"repeat(4,minmax(0,1fr))"}}>
          {keys.map((key,i)=><button key={key+"-"+i} className={["AC","DEL","÷","×","-","+","%","(",")","sin","cos","tan","√","x²","xʸ","ln","log","π","e"].includes(key)?"op":key==="="? "equal":""} style={key==="="?{gridColumn:scientific?"span 5":"span 4"}:{}} onClick={()=>append(key)}>{key}</button>)}
        </div>
        <div className="form-row" style={{marginTop:10}}>
          <button className="soft-btn" onClick={()=>{setExpression("0");setFresh(true);}}><RotateCcw size={14}/> Effacer</button>
          <button className="soft-btn" onClick={()=>copy(result)} disabled={result==="—"}><Copy size={14}/> Copier le résultat</button>
        </div>
      </section>
      <section className="card">
        {mode==="programmer"?<><div className="section-head"><h3 style={{fontSize:14}}>Conversions de bases</h3><Calculator size={17}/></div><p className="muted" style={{fontSize:12}}>Saisissez un calcul entier dans le pavé, puis lisez sa valeur dans les différentes bases.</p>{integer&&result!=="—"?<div style={{display:"grid",gap:10}}>{[["Décimal",numberValue.toString(10)],["Hexadécimal",numberValue.toString(16).toUpperCase()],["Octal",numberValue.toString(8)],["Binaire",numberValue.toString(2)]].map(([label,value])=><div className="item-card" key={label}><div className="stat-top">{label}</div><div style={{fontSize:15,fontWeight:700,overflowWrap:"anywhere",marginTop:5}}>{value}</div><button className="tiny-btn" style={{marginTop:7}} onClick={()=>copy(value)}><Copy size={12}/> Copier</button></div>)}</div>:<p className="empty">Un résultat entier s’affichera ici.</p>}</>:<><div className="section-head"><h3 style={{fontSize:14}}>Historique récent</h3><History size={17}/></div>{history.length?history.map((item,i)=><div className="list-row" key={i}><button onClick={()=>{setExpression(item.expression);setFresh(false);}} style={{flex:1,textAlign:"left",background:"none",border:0,color:"inherit",padding:0}}><div className="muted" style={{fontSize:10}}>{item.expression}</div><strong>{item.result}</strong></button><button className="tiny-btn" onClick={()=>setExpression(item.result)}>Réutiliser</button></div>):<p className="empty">Vos derniers calculs apparaîtront ici.</p>}</>}
        <button className="soft-btn" style={{marginTop:12}} onClick={()=>setHistory([])} disabled={!history.length}>Vider l’historique</button>
        <div className="notice" style={{marginTop:16,fontSize:11}}>Les calculs sont effectués directement dans votre navigateur. Le mode scientifique permet les fonctions trigonométriques, racines, puissances et logarithmes.</div>
      </section>
    </div>
  </div>;
}
