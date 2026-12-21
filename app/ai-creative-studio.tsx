"use client";

import { useState } from "react";
import { Download, FileText, Image as ImageIcon, LoaderCircle, Sparkles } from "lucide-react";

type Mode = "write" | "presentation" | "image";
export default function AICreativeStudio({ mode }: { mode: Mode }) {
  const [prompt,setPrompt]=useState("");
  const [title,setTitle]=useState("");
  const [result,setResult]=useState("");
  const [image,setImage]=useState("");
  const [aspect,setAspect]=useState("16:9");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const labels={write:"Rédaction avec Noxyra AI",presentation:"Création de présentations",image:"Génération d’images IA"};
  const placeholders={write:"Ex. Rédige un texte clair pour présenter mon projet…",presentation:"Ex. Prépare une présentation de 8 diapositives sur le système solaire…",image:"Ex. Une illustration réaliste d’une fusée au-dessus de Mars, lumière cinématographique…"};
  const generate=async()=>{
    if(!prompt.trim())return;
    setBusy(true);setError("");setResult("");setImage("");
    try{
      if(mode==="image"){
        const response=await fetch("/api/image",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,aspectRatio:aspect})});
        const data=await response.json();if(!response.ok)throw new Error(data.error||"La génération a échoué.");setImage(data.image);
      }else{
        const instruction=mode==="presentation"
          ?"Agis comme un concepteur pédagogique et professionnel de présentations. Crée un plan de présentation complet, prêt à transformer en diapositives. Donne un titre, un objectif, puis pour chaque diapositive : titre, 3 à 5 points courts, idée de visuel et notes orales. Termine par une conclusion et les sources à vérifier. N’invente pas de références. Sujet : "
          :"Agis comme un assistant de rédaction. Rédige le contenu demandé avec un ton adapté, une structure claire, des titres utiles et une orthographe irréprochable. Si des informations manquent, signale les hypothèses. Demande : ";
        const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:[{role:"user",text:instruction+prompt}]})});
        const data=await response.json();if(!response.ok)throw new Error(data.error||"La génération a échoué.");setResult(data.text||"Aucun texte reçu.");
      }
    }catch(e){setError(e instanceof Error?e.message:"Une erreur est survenue.");}
    finally{setBusy(false);}
  };
  const downloadText=()=>{const blob=new Blob([result],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(title.trim()|| (mode==="presentation"?"presentation-noxyra":"document-noxyra"))+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const downloadImage=()=>{if(!image)return;const a=document.createElement("a");a.href=image;a.download="noxyra-image-"+Date.now()+".png";a.click();};
  return <>
    <div className="section-head"><div><div className="eyebrow">CRÉATION ASSISTÉE PAR IA</div><h1 className="module-title">{labels[mode]}</h1><p className="module-sub">Décrivez votre idée : Noxyra AI prépare un contenu que vous pourrez modifier et exporter.</p></div>{mode==="image"?<ImageIcon size={28}/>:<Sparkles size={28}/>}</div>
    <div className="card" style={{maxWidth:1000}}>
      <label className="editor-label">Titre ou nom du projet (facultatif)</label><input className="field" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Mon projet"/>
      {mode==="image"&&<label className="editor-label" style={{marginTop:14}}>Format de l’image<select className="field" value={aspect} onChange={e=>setAspect(e.target.value)}><option value="1:1">Carré · 1:1</option><option value="16:9">Paysage · 16:9</option><option value="9:16">Portrait · 9:16</option><option value="4:3">Classique · 4:3</option><option value="3:4">Affiche · 3:4</option></select></label>}
      <label className="editor-label" style={{marginTop:14}}>{mode==="image"?"Description précise de l’image":mode==="presentation"?"Sujet et public de la présentation":"Consigne de rédaction"}</label>
      <textarea className="field" rows={6} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder={placeholders[mode]} style={{resize:"vertical",lineHeight:1.7}}/>
      <button className="primary" style={{marginTop:14}} onClick={()=>void generate()} disabled={busy||!prompt.trim()}>{busy?<><LoaderCircle size={15}/> Création en cours…</>:mode==="image"?"Générer l’image":mode==="presentation"?"Créer ma présentation":"Rédiger avec l’IA"}</button>
      {error&&<div className="notice" role="alert" style={{marginTop:14}}>{error}</div>}
      {result&&<div className="item-card" style={{marginTop:18}}><div className="section-head"><strong>{title||"Contenu généré"}</strong><button className="soft-btn" onClick={downloadText}><Download size={14}/> Exporter en TXT</button></div><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontFamily:"inherit",fontSize:13,lineHeight:1.75,margin:0}}>{result}</pre></div>}
      {image&&<div className="item-card" style={{marginTop:18}}><div className="section-head"><strong>{title||"Image générée"}</strong><button className="soft-btn" onClick={downloadImage}><Download size={14}/> Télécharger l’image</button></div><img src={image} alt={title||"Image créée avec Noxyra AI"} style={{width:"100%",maxHeight:680,objectFit:"contain",borderRadius:12,background:"#08090e"}}/></div>}
      <p className="muted" style={{fontSize:10,marginTop:14}}>Les créations sont générées à la demande par Gemini. Les quotas, la disponibilité du modèle et les éventuels frais dépendent de votre compte Google AI.</p>
    </div>
  </>;
}
