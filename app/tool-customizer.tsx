"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, CSSProperties } from "react";
import { SlidersHorizontal, RotateCcw, Check, Eye, EyeOff, ChevronUp, ChevronDown } from "lucide-react";

type Block={id:string;label:string;hidden:boolean;order:number};
type Pref={compact:boolean;font:number;accent:string;rounded:number;hideIntro:boolean;wide:boolean;blocks:Block[]};
const defaults:Pref={compact:false,font:100,accent:"#9b8cff",rounded:16,hideIntro:false,wide:false,blocks:[]};

function labelFor(el:Element,index:number){
 const heading=el.querySelector("h1,h2,h3,h4,[aria-label]");
 const text=(heading?.textContent||el.getAttribute("aria-label")||"").replace(/\\s+/g," ").trim();
 const fallback=(el.textContent||"").replace(/\\s+/g," ").trim().slice(0,48);
 return (text||fallback||"Élément "+(index+1)).slice(0,58);
}

export default function ToolCustomizer({name,children}:{name:string;children:ReactNode}){
 const [open,setOpen]=useState(false);
 const [pref,setPref]=useState<Pref>(defaults);
 const [detected,setDetected]=useState<Block[]>([]);
 const contentRef=useRef<HTMLDivElement>(null);
 const key="noxyra-tool-pref-v2-"+name;

 useEffect(()=>{try{const current=localStorage.getItem(key);if(current){const saved=JSON.parse(current);setPref({...defaults,...saved,blocks:Array.isArray(saved.blocks)?saved.blocks:[]});return;}const legacy=JSON.parse(localStorage.getItem("noxyra-tool-pref-"+name)||"{}");const migrated={...defaults,...legacy,blocks:[]};setPref(migrated);localStorage.setItem(key,JSON.stringify(migrated));}catch{setPref(defaults);}},[key,name]);

 useEffect(()=>{
  const root=contentRef.current;if(!root)return;
  const scan=()=>{
   const nodes=Array.from(root.querySelectorAll("section,article,fieldset,.card,.item-card")).filter(el=>!el.closest(".tool-customizer-panel"));
   const unique=nodes;
   const next=unique.map((el,i)=>({id:el.getAttribute("data-noxyra-custom-key")||"block-"+i,label:labelFor(el,i),hidden:false,order:i}));
   unique.forEach((el,i)=>el.setAttribute("data-noxyra-custom-key",next[i].id));
   setDetected(next);
  };
  scan();
  const observer=new MutationObserver(()=>scan());
  observer.observe(root,{childList:true,subtree:true});
  return()=>observer.disconnect();
 },[children]);

 useEffect(()=>{
  const root=contentRef.current;if(!root)return;
  const nodes=Array.from(root.querySelectorAll("[data-noxyra-custom-key]"));
  nodes.forEach((el,i)=>{
   const id=el.getAttribute("data-noxyra-custom-key")||"";
   const saved=pref.blocks.find(b=>b.id===id);
   (el as HTMLElement).style.display=saved?.hidden?"none":"";
   (el as HTMLElement).style.order=String(saved?.order??i);
  });
 },[pref,detected]);

 const save=(blocks:Block[])=>setPref(old=>{const next={...old,blocks};localStorage.setItem(key,JSON.stringify(next));return next;});
 const update=(patch:Partial<Pref>)=>setPref(old=>{const next={...old,...patch};localStorage.setItem(key,JSON.stringify(next));return next;});
 const items=useMemo(()=>detected.map((d,i)=>({...d,...(pref.blocks.find(b=>b.id===d.id)||{}),order:pref.blocks.find(b=>b.id===d.id)?.order??i})).sort((a,b)=>a.order-b.order),[detected,pref.blocks]);
 const changeBlock=(id:string,patch:Partial<Block>)=>save(detected.map((d,i)=>{const old=pref.blocks.find(b=>b.id===d.id);return {...d,...old,...(d.id===id?patch:{}),order:old?.order??i};}));
 const move=(id:string,direction:-1|1)=>{
  const ordered=[...items];const i=ordered.findIndex(x=>x.id===id);const j=i+direction;if(i<0||j<0||j>=ordered.length)return;
  [ordered[i],ordered[j]]=[ordered[j],ordered[i]];
  save(ordered.map((b,index)=>({...b,order:index})));
 };
 const reset=()=>{setPref(defaults);localStorage.setItem(key,JSON.stringify(defaults));const root=contentRef.current;root?.querySelectorAll<HTMLElement>("[data-noxyra-custom-key]").forEach(el=>{el.style.display="";el.style.order="";});};

 return <div style={{"--tool-font":pref.font+"%","--tool-scale":String(pref.font/100),"--tool-accent":pref.accent,"--tool-radius":pref.rounded+"px"} as CSSProperties} className={"tool-personalized "+(pref.compact?"tool-compact ":"")+(pref.hideIntro?"tool-hide-intro ":"")+(pref.wide?"tool-wide":"")}>
  <div className="tool-customizer-bar"><span><SlidersHorizontal size={14}/> Personnaliser cet outil</span><button className="soft-btn" onClick={()=>setOpen(!open)}>{open?"Fermer":"Mes préférences"}</button></div>
  {open&&<div className="card tool-customizer-panel">
   <div className="section-head"><div><h3 style={{fontSize:14,margin:0}}>Votre affichage · {name}</h3><p className="muted" style={{fontSize:11,marginTop:4}}>Réglages propres à cet outil, enregistrés automatiquement sur cet appareil.</p></div><button className="tiny-btn" onClick={reset}><RotateCcw size={12}/> Tout réinitialiser</button></div>
   <div className="grid dashboard-grid"><label className="home-widget-option"><input type="checkbox" checked={pref.compact} onChange={e=>update({compact:e.target.checked})}/> Affichage compact</label><label className="home-widget-option"><input type="checkbox" checked={pref.hideIntro} onChange={e=>update({hideIntro:e.target.checked})}/> Masquer les textes de présentation</label><label className="home-widget-option"><input type="checkbox" checked={pref.wide} onChange={e=>update({wide:e.target.checked})}/> Utiliser toute la largeur</label></div>
   <div className="grid dashboard-grid" style={{marginTop:10}}><div><label className="editor-label">Taille du texte : {pref.font}%</label><input type="range" min="85" max="125" step="5" value={pref.font} onChange={e=>update({font:Number(e.target.value)})} style={{width:"100%"}}/></div><div><label className="editor-label">Arrondi des cartes : {pref.rounded}px</label><input type="range" min="4" max="28" value={pref.rounded} onChange={e=>update({rounded:Number(e.target.value)})} style={{width:"100%"}}/></div><div><label className="editor-label">Couleur d'accent</label><input type="color" className="field" value={pref.accent} onChange={e=>update({accent:e.target.value})}/></div></div>
   <div className="custom-blocks"><div className="section-head" style={{marginTop:18}}><h3 style={{fontSize:13,margin:0}}>Éléments de cet outil</h3><span className="tag">{items.length} éléments détectés</span></div>
   {items.length?items.map((item,index)=><div className="custom-block-row" key={item.id}><span className="custom-block-label">{item.label}</span><button className="tiny-btn" title="Monter" aria-label={"Monter "+item.label} disabled={index===0} onClick={()=>move(item.id,-1)}><ChevronUp size={14}/></button><button className="tiny-btn" title="Descendre" aria-label={"Descendre "+item.label} disabled={index===items.length-1} onClick={()=>move(item.id,1)}><ChevronDown size={14}/></button><button className="tiny-btn" title={item.hidden?"Afficher":"Masquer"} aria-label={(item.hidden?"Afficher ":"Masquer ")+item.label} onClick={()=>changeBlock(item.id,{hidden:!item.hidden})}>{item.hidden?<Eye size={14}/>:<EyeOff size={14}/>}</button></div>):<p className="muted" style={{fontSize:11}}>Aucun bloc indépendant détecté dans cet outil pour le moment.</p>}
   </div>
   <div className="notice" style={{marginTop:12,fontSize:11}}><Check size={13} style={{display:"inline"}}/> Les réglages s'appliquent immédiatement et restent enregistrés pour cet outil.</div>
  </div>}
  <div className="tool-customizer-content" ref={contentRef}>{children}</div>
  <style jsx>{`.tool-personalized{font-size:var(--tool-font)}.tool-personalized :global(.card){border-radius:var(--tool-radius)}.tool-personalized :global(.primary){background:linear-gradient(135deg,var(--tool-accent),#6e5be7)}.tool-compact :global(.card){padding:12px}.tool-compact :global(.grid){gap:9px}.tool-hide-intro :global(.module-sub){display:none}.tool-wide{max-width:none}.tool-customizer-bar{display:flex;align-items:center;justify-content:space-between;margin:0 0 14px;color:var(--muted);font-size:11px}.tool-customizer-bar span{display:flex;align-items:center;gap:7px}.tool-customizer-panel{margin-bottom:16px}.tool-customizer-content{min-width:0;zoom:var(--tool-scale)}.custom-block-row{display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid var(--line)}.custom-block-label{flex:1;min-width:0;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.custom-block-row button:disabled{opacity:.3;cursor:not-allowed}`}</style>
 </div>;
}
