"use client";

import { useMemo, useState } from "react";
import { Copy, FileText, RotateCcw } from "lucide-react";

const wordPattern=/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;

export default function TextCounterModule(){
  const [text,setText]=useState("");
  const metrics=useMemo(()=>{
    const words=text.match(wordPattern)||[];
    const normalized=words.map(w=>w.toLocaleLowerCase("fr"));
    const frequencies=new Map<string,number>();
    normalized.forEach(w=>frequencies.set(w,(frequencies.get(w)||0)+1));
    const repeated=[...frequencies.entries()].filter(([,count])=>count>1).sort((a,b)=>b[1]-a[1]).slice(0,8);
    const sentences=text.trim()?((text.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g)||[]).filter(s=>s.trim()).length):0;
    const paragraphs=text.trim()?text.trim().split(/\n\s*\n/).filter(p=>p.trim()).length:0;
    const lines=text.length?text.split(/\r\n|\r|\n/).length:0;
    const letters=(text.match(/\p{L}/gu)||[]).length;
    const digits=(text.match(/\p{N}/gu)||[]).length;
    const punctuation=(text.match(/\p{P}/gu)||[]).length;
    const emojis=(text.match(/\p{Extended_Pictographic}/gu)||[]).length;
    const characters=Array.from(text).length;
    const longest=words.reduce((best,w)=>w.length>best.length?w:best,"");
    const average=words.length?words.reduce((sum,w)=>sum+Array.from(w).length,0)/words.length:0;
    return {words:words.length,characters,letters,digits,punctuation,emojis,sentences,paragraphs,lines,unique:frequencies.size,longest,average,repeated};
  },[text]);
  const reading=metrics.words?Math.max(1,Math.ceil(metrics.words/200)):0;
  const speaking=metrics.words?Math.max(1,Math.ceil(metrics.words/130)):0;
  const copyStats=async()=>{const value=[`Mots : ${metrics.words}`,`Caractères : ${metrics.characters}`,`Lettres : ${metrics.letters}`,`Chiffres : ${metrics.digits}`,`Ponctuation : ${metrics.punctuation}`,`Émojis : ${metrics.emojis}`,`Phrases : ${metrics.sentences}`,`Paragraphes : ${metrics.paragraphs}`,`Lignes : ${metrics.lines}`,`Mots uniques : ${metrics.unique}`,`Temps de lecture : ${reading} min`,`Temps de parole : ${speaking} min`].join("\n");try{await navigator.clipboard.writeText(value);}catch{}};
  const cards=[["Mots",metrics.words],["Caractères",metrics.characters],["Lettres",metrics.letters],["Phrases",metrics.sentences],["Paragraphes",metrics.paragraphs],["Lignes",metrics.lines],["Mots uniques",metrics.unique],["Chiffres",metrics.digits],["Signes de ponctuation",metrics.punctuation],["Émojis",metrics.emojis]];
  return <>{<><h1 className="module-title">Compteur de texte</h1><p className="module-sub">Analysez précisément votre texte : longueur, structure, vocabulaire et temps de lecture.</p></>}
    <div className="card">
      <div className="section-head" style={{flexWrap:"wrap"}}><div><h2 style={{fontSize:15,margin:0}}>Votre texte</h2><p className="muted" style={{fontSize:11,margin:"5px 0 0"}}>Les statistiques se mettent à jour pendant la saisie.</p></div><div className="form-row" style={{gap:7}}><button className="soft-btn" onClick={copyStats}><Copy size={13}/> Copier les statistiques</button><button className="soft-btn" onClick={()=>setText("")} disabled={!text}><RotateCcw size={13}/> Effacer</button></div></div>
      <textarea className="field" rows={12} placeholder="Saisissez ou collez votre texte ici…" value={text} onChange={e=>setText(e.target.value)} style={{resize:"vertical",lineHeight:1.7}}/>
      <div className="muted" style={{display:"flex",justifyContent:"space-between",fontSize:11,marginTop:7}}><span>{metrics.words} mots</span><span>{metrics.characters} caractères</span></div>
    </div>
    <div className="grid stats" style={{marginTop:16,gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))"}}>{cards.map(([label,value])=><div className="card" key={label}><div className="stat-top">{label}</div><div className="stat-value">{value}</div></div>)}</div>
    <div className="grid dashboard-grid" style={{marginTop:16}}>
      <div className="card"><div className="section-head"><h2 style={{fontSize:14}}>Temps estimés</h2><FileText size={17}/></div><div className="list-row"><span style={{flex:1}}>Lecture silencieuse</span><strong>{reading} min</strong></div><div className="list-row"><span style={{flex:1}}>Lecture à voix haute</span><strong>{speaking} min</strong></div><p className="muted" style={{fontSize:11}}>Estimations calculées sur 200 mots/min en lecture et 130 mots/min à l’oral.</p></div>
      <div className="card"><h2 style={{fontSize:14}}>Détails du vocabulaire</h2><div className="list-row"><span style={{flex:1}}>Longueur moyenne d’un mot</span><strong>{metrics.average.toFixed(1)} caractères</strong></div><div className="list-row"><span style={{flex:1}}>Mot le plus long</span><strong style={{maxWidth:"55%",overflowWrap:"anywhere"}}>{metrics.longest||"—"}</strong></div><div className="list-row"><span style={{flex:1}}>Vocabulaire distinct</span><strong>{metrics.unique} mots</strong></div></div>
    </div>
    <div className="card" style={{marginTop:16}}><h2 style={{fontSize:14}}>Mots les plus répétés</h2>{metrics.repeated.length?metrics.repeated.map(([word,count])=><div className="list-row" key={word}><span style={{flex:1}}>{word}</span><strong>{count} fois</strong><span className="tag">{metrics.words?Math.round(count/metrics.words*100):0}%</span></div>):<p className="empty">Les répétitions apparaîtront lorsque votre texte contiendra des mots récurrents.</p>}</div>
  </>;
}
