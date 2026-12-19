"use client";

import { useEffect, useState } from "react";
import { Bell, Clock3, Plus, Trash2, Zap } from "lucide-react";

export type AutomationRule = {
  id:number; title:string; frequency:"once"|"daily"; date:string; time:string;
  action:"notification"|"task"; taskTitle:string; enabled:boolean; lastRun?:string;
};

function localDateValue(){
  const now=new Date();
  return [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
}

export default function AutomationModule(){
  const [rules,setRules]=useState<AutomationRule[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [title,setTitle]=useState("");
  const [frequency,setFrequency]=useState<"once"|"daily">("once");
  const [date,setDate]=useState(localDateValue());
  const [time,setTime]=useState("09:00");
  const [action,setAction]=useState<"notification"|"task">("notification");
  const [taskTitle,setTaskTitle]=useState("");
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem("noxyra-automations")||"[]");
      if(Array.isArray(saved))setRules(saved.filter((item):item is AutomationRule=>item&&typeof item.id==="number"&&typeof item.title==="string"&&(item.frequency==="once"||item.frequency==="daily")&&(item.action==="notification"||item.action==="task")&&typeof item.time==="string"));
    }catch{setRules([]);}finally{setLoaded(true);}
  },[]);
  useEffect(()=>{if(loaded)localStorage.setItem("noxyra-automations",JSON.stringify(rules));},[rules,loaded]);

  const allowNotifications=async()=>{
    if(!("Notification" in window)){setNotice("Ce navigateur ne prend pas en charge les notifications.");return;}
    const permission=await Notification.requestPermission();
    setNotice(permission==="granted"?"Notifications autorisées.":"Autorisation refusée. Les automatisations de type tâche restent utilisables.");
  };
  const addRule=()=>{
    if(!title.trim()||!time||(frequency==="once"&&!date)||(action==="task"&&!taskTitle.trim())){setNotice("Complétez le nom, l’heure et les champs obligatoires.");return;}
    const rule:AutomationRule={id:Date.now(),title:title.trim(),frequency,date:frequency==="once"?date:"",time,action,taskTitle:action==="task"?taskTitle.trim():"",enabled:true};
    setRules(old=>[rule,...old]);setTitle("");setTaskTitle("");setNotice("Automatisation enregistrée sur cet appareil.");
  };

  return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Automatisations</h1><p className="module-sub">Programmez une action simple qui se déclenche automatiquement à une date ou à une heure choisie.</p></div><Zap size={28}/></div>
    <div className="card" style={{maxWidth:860}}>
      <div className="section-head"><div><h2 style={{fontSize:16,margin:0}}>Créer une automatisation</h2><p className="muted" style={{fontSize:11,marginTop:5}}>Choisissez le moment, puis ce que Noxyra doit faire.</p></div><button className="soft-btn" type="button" onClick={allowNotifications}><Bell size={14}/> Autoriser les notifications</button></div>
      <label className="editor-label">Nom de la règle</label>
      <input className="field" value={title} onChange={event=>setTitle(event.target.value)} placeholder="Ex. Réviser les maths"/>
      <div className="grid dashboard-grid" style={{marginTop:12}}>
        <div><label className="editor-label">Fréquence</label><select className="field" value={frequency} onChange={event=>setFrequency(event.target.value as "once"|"daily")}><option value="once">Une seule fois</option><option value="daily">Tous les jours</option></select></div>
        {frequency==="once"&&<div><label className="editor-label">Date</label><input className="field" type="date" min={localDateValue()} value={date} onChange={event=>setDate(event.target.value)}/></div>}
        <div><label className="editor-label">Heure</label><input className="field" type="time" value={time} onChange={event=>setTime(event.target.value)}/></div>
        <div><label className="editor-label">Action à effectuer</label><select className="field" value={action} onChange={event=>setAction(event.target.value as "notification"|"task")}><option value="notification">Afficher une notification</option><option value="task">Ajouter une tâche</option></select></div>
      </div>
      {action==="task"&&<><label className="editor-label" style={{marginTop:12}}>Texte de la tâche à créer</label><input className="field" value={taskTitle} onChange={event=>setTaskTitle(event.target.value)} placeholder="Ex. Faire 20 minutes de révision"/></>}
      <button className="primary" style={{marginTop:16}} onClick={addRule}><Plus size={14}/> Enregistrer l’automatisation</button>
      {notice&&<p className="muted" role="status" style={{fontSize:12,marginTop:10}}>{notice}</p>}
    </div>
    <div className="card" style={{maxWidth:860,marginTop:14}}>
      <div className="section-head"><h2 style={{fontSize:16,margin:0}}>Mes règles</h2><span className="tag">{rules.length} règle(s)</span></div>
      {rules.length?rules.map(rule=><div className="list-row" key={rule.id} style={{gap:10,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:180}}><strong style={{fontSize:13}}>{rule.title}</strong><div className="muted" style={{fontSize:11,marginTop:4}}>{rule.frequency==="daily"?"Tous les jours":new Date(rule.date+"T12:00:00").toLocaleDateString("fr-FR")} · {rule.time} · {rule.action==="task"?"Créer une tâche":"Notification"}</div>{rule.lastRun&&<div className="muted" style={{fontSize:10,marginTop:3}}>Dernière exécution : {new Date(rule.lastRun).toLocaleString("fr-FR")}</div>}</div>
        <button className={rule.enabled?"soft-btn":"tiny-btn"} onClick={()=>setRules(old=>old.map(item=>item.id===rule.id?{...item,enabled:!item.enabled,lastRun:item.enabled?item.lastRun:(item.frequency==="once"?undefined:item.lastRun)}:item))}>{rule.enabled?"Désactiver":"Réactiver"}</button>
        <span className={rule.enabled?"tag green":"tag"}>{rule.enabled?"Active":"Inactive"}</span>
        <button className="tiny-btn" aria-label={"Supprimer "+rule.title} onClick={()=>setRules(old=>old.filter(item=>item.id!==rule.id))}><Trash2 size={13}/></button>
      </div>):<div className="empty">Aucune automatisation. Créez votre première règle ci-dessus.</div>}
    </div>
    <div className="item-card" style={{maxWidth:860,marginTop:14}}><div style={{display:"flex",gap:9,alignItems:"center"}}><Clock3 size={16}/><strong style={{fontSize:12}}>À savoir</strong></div><p className="muted" style={{fontSize:11,lineHeight:1.7,marginBottom:0}}>Les règles sont enregistrées dans ce navigateur et s’exécutent tant que Noxyra reste ouvert. Une règle peut afficher une notification (avec l’autorisation du navigateur) ou ajouter automatiquement une tâche dans « Tâches & projets ». Il ne s’agit pas encore d’un service cloud qui fonctionne lorsque l’application est fermée.</p></div>
  </>;
}
