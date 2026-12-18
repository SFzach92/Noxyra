"use client";

import { useEffect, useState } from "react";
import type { ReactNode, CSSProperties } from "react";
import { SlidersHorizontal, RotateCcw, Check } from "lucide-react";
type Pref={compact:boolean;font:number;accent:string;rounded:number;hideIntro:boolean;wide:boolean};
const defaults:Pref={compact:false,font:100,accent:"#9b8cff",rounded:16,hideIntro:false,wide:false};
const css='.tool-personalized{font-size:var(--tool-font)}.tool-personalized :global(.card){border-radius:var(--tool-radius)}.tool-personalized :global(.primary){background:linear-gradient(135deg,var(--tool-accent),#6e5be7)}.tool-compact :global(.card){padding:12px}.tool-compact :global(.grid){gap:9px}.tool-hide-intro :global(.module-sub){display:none}.tool-wide{max-width:none}.tool-customizer-bar{display:flex;align-items:center;justify-content:space-between;margin:0 0 14px;color:var(--muted);font-size:11px}.tool-customizer-bar span{display:flex;align-items:center;gap:7px}.tool-customizer-panel{margin-bottom:16px}.tool-customizer-content{min-width:0}';
export default function ToolCustomizer({name,children}:{name:string;children:ReactNode}){
 const [open,setOpen]=useState(false);const [pref,setPref]=useState<Pref>(defaults);const key="noxyra-tool-pref-"+name;
 useEffect(()=>{try{setPref({...defaults,...JSON.parse(localStorage.getItem(key)||"{}")});}catch{}},[key]);
 const update=(patch:Partial<Pref>)=>setPref(old=>{const next={...old,...patch};localStorage.setItem(key,JSON.stringify(next));return next;});
 return <div style={{"--tool-font":pref.font+"%","--tool-accent":pref.accent,"--tool-radius":pref.rounded+"px"} as CSSProperties} className={"tool-personalized "+(pref.compact?"tool-compact ":"")+(pref.hideIntro?"tool-hide-intro ":"")+(pref.wide?"tool-wide":"")}>
 <div className="tool-customizer-bar"><span><SlidersHorizontal size={14}/> Personnaliser cet outil</span><button className="soft-btn" onClick={()=>setOpen(!open)}>{open?"Fermer":"Mes préférences"}</button></div>
 {open&&<div className="card tool-customizer-panel"><div className="section-head"><div><h3 style={{fontSize:14,margin:0}}>Votre affichage · {name}</h3><p className="muted" style={{fontSize:11,marginTop:4}}>Réglages enregistrés séparément pour cet outil sur cet appareil.</p></div><button className="tiny-btn" onClick={()=>update(defaults)}><RotateCcw size={12}/> Réinitialiser</button></div>
 <div className="grid dashboard-grid"><label className="home-widget-option"><input type="checkbox" checked={pref.compact} onChange={e=>update({compact:e.target.checked})}/> Affichage compact</label><label className="home-widget-option"><input type="checkbox" checked={pref.hideIntro} onChange={e=>update({hideIntro:e.target.checked})}/> Masquer les textes de présentation</label><label className="home-widget-option"><input type="checkbox" checked={pref.wide} onChange={e=>update({wide:e.target.checked})}/> Utiliser toute la largeur</label></div>
 <div className="grid dashboard-grid" style={{marginTop:10}}><div><label className="editor-label">Taille du texte : {pref.font}%</label><input type="range" min="85" max="125" step="5" value={pref.font} onChange={e=>update({font:Number(e.target.value)})} style={{width:"100%"}}/></div><div><label className="editor-label">Arrondi des cartes : {pref.rounded}px</label><input type="range" min="4" max="28" value={pref.rounded} onChange={e=>update({rounded:Number(e.target.value)})} style={{width:"100%"}}/></div><div><label className="editor-label">Couleur d'accent</label><input type="color" className="field" value={pref.accent} onChange={e=>update({accent:e.target.value})}/></div></div>
 <div className="notice" style={{marginTop:12,fontSize:11}}><Check size={13} style={{display:"inline"}}/> Vos préférences sont appliquées immédiatement.</div></div>}
 <div className="tool-customizer-content">{children}</div><style jsx>{css}</style></div>;
}
