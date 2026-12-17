"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Plus, Search, Trash2, Pencil, X, Download } from "lucide-react";

type CalendarEvent = { id:number; title:string; date:string; time:string; description?:string; location?:string; category?:string; repeat?:string; reminder?:string };
type View = "month" | "week" | "day" | "year";
const pad=(n:number)=>String(n).padStart(2,"0");
const keyOf=(d:Date)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fromKey=(s:string)=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d,12);};
const monthLabel=(d:Date)=>d.toLocaleDateString("fr-FR",{month:"long",year:"numeric"});
const sameDay=(a:string,b:string)=>a===b;
const categories=["Personnel","Travail","Études","Rendez-vous","Anniversaire","Vacances","Autre"];
const colors:Record<string,string>={Personnel:"#8b7cff",Travail:"#59c8c2",Études:"#e5b45d","Rendez-vous":"#e58bb7",Anniversaire:"#ef9276",Vacances:"#79b6ed",Autre:"#9aa2b4"};

export default function CalendarModule({events,setEvents}:{events:CalendarEvent[];setEvents:(v:CalendarEvent[])=>void}) {
  const [cursor,setCursor]=useState(()=>new Date());
  const [view,setView]=useState<View>("month");
  const [selected,setSelected]=useState(()=>keyOf(new Date()));
  const [search,setSearch]=useState("");
  const [showForm,setShowForm]=useState(false);
  const [editing,setEditing]=useState<number|null>(null);
  const [title,setTitle]=useState(""); const [date,setDate]=useState(keyOf(new Date()));
  const [time,setTime]=useState("09:00"); const [description,setDescription]=useState("");
  const [location,setLocation]=useState(""); const [category,setCategory]=useState("Personnel");
  const [repeat,setRepeat]=useState("Aucune"); const [reminder,setReminder]=useState("15 minutes avant");
  const [message,setMessage]=useState(""); const [notificationsEnabled,setNotificationsEnabled]=useState(false);

  const occurrences=useMemo(()=>{
    const start=view==="year"?new Date(cursor.getFullYear(),0,1,12):new Date(cursor.getFullYear(),cursor.getMonth()-1,1,12);
    const end=view==="year"?new Date(cursor.getFullYear(),11,31,12):new Date(cursor.getFullYear(),cursor.getMonth()+2,0,12);
    const rows: (CalendarEvent & {occurrenceDate:string})[]=[];
    for(const ev of events){
      const base=fromKey(ev.date);
      for(let d=new Date(base);d<=end;d.setDate(d.getDate()+1)){
        if(d<start)continue;
        const delta=Math.round((d.getTime()-base.getTime())/86400000);
        const match=delta===0 || (ev.repeat==="Chaque jour") || (ev.repeat==="Chaque semaine"&&delta%7===0) || (ev.repeat==="Chaque mois"&&d.getDate()===base.getDate()) || (ev.repeat==="Chaque année"&&d.getMonth()===base.getMonth()&&d.getDate()===base.getDate());
        if(match) rows.push({...ev,occurrenceDate:keyOf(d)});
        if(ev.repeat==="Aucune")break;
      }
    }
    return rows.sort((a,b)=>(a.occurrenceDate+a.time).localeCompare(b.occurrenceDate+b.time));
  },[events,cursor,view]);
  useEffect(()=>{if(!notificationsEnabled||!("Notification" in window)||Notification.permission!=="granted")return;const timers:number[]=[];const now=Date.now();for(const ev of occurrences){if(!ev.reminder||ev.reminder==="Aucun")continue;const offsets:Record<string,number>={"À l'heure":0,"5 minutes avant":5,"15 minutes avant":15,"30 minutes avant":30,"1 heure avant":60,"1 jour avant":1440};const start=new Date(ev.occurrenceDate+"T"+(ev.time||"09:00")+":00").getTime();const fireAt=start-(offsets[ev.reminder]||0)*60000;const delay=fireAt-now;if(delay>0&&delay<2147480000){const id=window.setTimeout(()=>{new Notification("Noxiyra · "+ev.title,{body:"Prévu à "+ev.time+(ev.location?" · "+ev.location:"")});},delay);timers.push(id);}}return()=>timers.forEach(id=>window.clearTimeout(id));},[occurrences,notificationsEnabled]);
  const enableNotifications=async()=>{if(!("Notification" in window)){setMessage("Les notifications ne sont pas prises en charge par ce navigateur.");return;}const permission=await Notification.requestPermission();if(permission==="granted"){setNotificationsEnabled(true);setMessage("Rappels activés. Ils fonctionnent lorsque Noxiyra reste ouvert dans ce navigateur.");}else setMessage("Autorisation de notification refusée dans le navigateur.");};
  const filtered=occurrences.filter(e=>(e.title+" "+(e.description||"")+" "+(e.location||"")).toLowerCase().includes(search.toLowerCase()));
  const selectedEvents=filtered.filter(e=>sameDay(e.occurrenceDate,selected));
  const openNew=(day=selected)=>{setEditing(null);setTitle("");setDate(day);setTime("09:00");setDescription("");setLocation("");setCategory("Personnel");setRepeat("Aucune");setReminder("15 minutes avant");setShowForm(true);};
  const openEdit=(ev:CalendarEvent)=>{setEditing(ev.id);setTitle(ev.title);setDate(ev.date);setTime(ev.time);setDescription(ev.description||"");setLocation(ev.location||"");setCategory(ev.category||"Personnel");setRepeat(ev.repeat||"Aucune");setReminder(ev.reminder||"15 minutes avant");setShowForm(true);};
  const save=()=>{if(!title.trim()||!date){setMessage("Ajoutez au moins un titre et une date.");return;}const item={id:editing??Date.now(),title:title.trim(),date,time,description,location,category,repeat,reminder};setEvents(editing===null?[...events,item]:events.map(e=>e.id===editing?item:e).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)));setShowForm(false);setSelected(date);setCursor(fromKey(date));setMessage(editing===null?"Événement ajouté à votre calendrier.":"Événement modifié.");};
  const shift=(amount:number)=>{const d=new Date(cursor);if(view==="year")d.setFullYear(d.getFullYear()+amount);else if(view==="month")d.setMonth(d.getMonth()+amount);else d.setDate(d.getDate()+amount*(view==="week"?7:1));setCursor(d);setSelected(keyOf(d));};
  const download=()=>{const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Noxiyra//Calendar//FR"];events.forEach(e=>{const stamp=e.date.replaceAll("-","")+"T"+e.time.replace(":","")+"00";lines.push("BEGIN:VEVENT","UID:"+e.id+"@noxiyra","DTSTART:"+stamp,"SUMMARY:"+e.title.replace(/[\n,;]/g," "),...(e.description?["DESCRIPTION:"+e.description.replace(/[\n,;]/g," ")]:[]),"END:VEVENT");});lines.push("END:VCALENDAR");const url=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar"}));const a=document.createElement("a");a.href=url;a.download="noxiyra-calendrier.ics";a.click();URL.revokeObjectURL(url);};
  const monthCells=()=>{const first=new Date(cursor.getFullYear(),cursor.getMonth(),1,12);const offset=(first.getDay()+6)%7;const count=new Date(cursor.getFullYear(),cursor.getMonth()+1,0).getDate();const total=Math.ceil((offset+count)/7)*7;return Array.from({length:total},(_,i)=>{const d=new Date(cursor.getFullYear(),cursor.getMonth(),i-offset+1,12);return d;});};
  const weekDays=()=>{const d=fromKey(selected);d.setDate(d.getDate()-((d.getDay()+6)%7));return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return x;});};
  const dayList=(day:string)=>filtered.filter(e=>e.occurrenceDate===day);
  const eventPill=(ev:CalendarEvent & {occurrenceDate?:string},compact=false)=><button key={ev.id+"-"+(ev.occurrenceDate||ev.date)} className={"cal-event "+(compact?"compact":"")} style={{borderLeftColor:colors[ev.category||"Personnel"]}} onClick={()=>openEdit(ev)} title={ev.title}><span>{ev.time} · {ev.title}</span></button>;

  return <section className="calendar-module">
    <div className="calendar-toolbar card">
      <div><div className="eyebrow">ORGANISEZ VOTRE TEMPS</div><h2 className="calendar-heading">{view==="year"?cursor.getFullYear():monthLabel(cursor)}</h2><p className="muted" style={{fontSize:12,margin:"4px 0 0"}}>{events.length} événement(s) enregistré(s)</p></div>
      <div className="calendar-actions"><button className="soft-btn" onClick={()=>{const now=new Date();setCursor(now);setSelected(keyOf(now));}}>Aujourd'hui</button><button className="icon-btn" onClick={()=>shift(-1)} aria-label="Précédent"><ChevronLeft size={17}/></button><button className="icon-btn" onClick={()=>shift(1)} aria-label="Suivant"><ChevronRight size={17}/></button><button className="soft-btn" onClick={enableNotifications}>Activer les rappels</button><button className="primary" onClick={()=>openNew()}><Plus size={15}/> Nouvel événement</button></div>
      <div className="calendar-bottom"><div className="calendar-tabs">{(["month","week","day","year"] as View[]).map(v=><button key={v} className={view===v?"selected":""} onClick={()=>setView(v)}>{({month:"Mois",week:"Semaine",day:"Jour",year:"Année"})[v]}</button>)}</div><label className="calendar-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un événement"/></label></div>
    </div>

    {view==="month"&&<div className="card calendar-grid-card"><div className="month-grid">{["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(x=><div className="weekday" key={x}>{x}</div>)}{monthCells().map((d,i)=>{const key=keyOf(d);const dayEvents=dayList(key);return <button key={i} className={"month-cell "+(d.getMonth()!==cursor.getMonth()?"outside ":"")+(key===selected?"chosen ":"")+(key===keyOf(new Date())?"today":"")} onClick={()=>setSelected(key)}><span className="day-number">{d.getDate()}</span><span className="cell-events">{dayEvents.slice(0,3).map(e=><span key={e.id+"-"+e.occurrenceDate} className="cell-event" style={{background:colors[e.category||"Personnel"]}}>{e.title}</span>)}{dayEvents.length>3&&<small>+{dayEvents.length-3} autres</small>}</span></button>;})}</div></div>}
    {view==="week"&&<div className="card week-card"><div className="week-grid">{weekDays().map(d=>{const key=keyOf(d);return <button key={key} className={"week-day "+(key===selected?"chosen":"")} onClick={()=>setSelected(key)}><span>{d.toLocaleDateString("fr-FR",{weekday:"short"})}</span><strong>{d.getDate()}</strong><div>{dayList(key).map(e=><small key={e.id+"-"+e.occurrenceDate} style={{borderLeftColor:colors[e.category||"Personnel"]}}>{e.time} {e.title}</small>)}</div></button>;})}</div></div>}
    {view==="day"&&<div className="card day-card"><h3>{fromKey(selected).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h3>{Array.from({length:15},(_,i)=>i+7).map(hour=><div className="hour-row" key={hour}><span>{pad(hour)}:00</span><div>{dayList(selected).filter(e=>Number(e.time.split(":")[0])===hour).map(e=>eventPill(e))}</div></div>)}</div>}
    {view==="year"&&<div className="card year-grid">{Array.from({length:12},(_,m)=>{const d=new Date(cursor.getFullYear(),m,1,12);const count=occurrences.filter(e=>Number(e.occurrenceDate.slice(5,7))===m+1&&e.occurrenceDate.startsWith(String(cursor.getFullYear()))).length;return <button key={m} className="year-month" onClick={()=>{setCursor(d);setView("month");setSelected(keyOf(d));}}><strong>{d.toLocaleDateString("fr-FR",{month:"long"})}</strong><span>{count} événement(s)</span></button>;})}</div>}

    <div className="card agenda-card"><div className="section-head"><div><h3 style={{margin:0,fontSize:15}}>Programme du {fromKey(selected).toLocaleDateString("fr-FR",{day:"numeric",month:"long"})}</h3><p className="muted" style={{fontSize:11,margin:"5px 0 0"}}>{selectedEvents.length} rendez-vous</p></div><button className="soft-btn" onClick={()=>openNew(selected)}><Plus size={14}/> Ajouter ici</button></div>{selectedEvents.length?selectedEvents.map(e=><div className="agenda-event" key={e.id+"-"+e.occurrenceDate}><span className="agenda-dot" style={{background:colors[e.category||"Personnel"]}}/><div className="agenda-event-info"><strong>{e.title}</strong><span>{e.time} · {e.category||"Personnel"}{e.location?" · "+e.location:""}</span>{e.description&&<small>{e.description}</small>}{e.repeat&&e.repeat!=="Aucune"&&<small>Répétition : {e.repeat.toLowerCase()}</small>}</div><button className="tiny-btn" onClick={()=>openEdit(e)}>Modifier</button><button className="tiny-btn" onClick={()=>setEvents(events.filter(x=>x.id!==e.id))} aria-label="Supprimer"><Trash2 size={13}/></button></div>):<div className="empty">Rien de prévu ce jour. Profitez-en ou ajoutez un rendez-vous.</div>}</div>
    <div className="calendar-footer"><span className="muted">Vos événements sont sauvegardés dans ce navigateur.</span><button className="soft-btn" onClick={download}><Download size={14}/> Exporter le calendrier (.ics)</button></div>

    {message&&<div className="notice" role="status">{message}<button className="tiny-btn" onClick={()=>setMessage("")}>Fermer</button></div>}
    {showForm&&<div className="calendar-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false);}}><form className="calendar-modal card" onSubmit={e=>{e.preventDefault();save();}}><div className="section-head"><div><div className="eyebrow">{editing===null?"NOUVEAU RENDEZ-VOUS":"MODIFIER LE RENDEZ-VOUS"}</div><h3 style={{margin:"6px 0 0"}}>{editing===null?"Ajouter un événement":"Modifier l'événement"}</h3></div><button type="button" className="icon-btn" onClick={()=>setShowForm(false)}><X size={16}/></button></div><label className="editor-label">Titre *</label><input className="field" autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. Rendez-vous, cours, anniversaire..." required/><div className="calendar-form-grid"><div><label className="editor-label">Date *</label><input className="field" type="date" value={date} onChange={e=>setDate(e.target.value)} required/></div><div><label className="editor-label">Heure</label><input className="field" type="time" value={time} onChange={e=>setTime(e.target.value)}/></div><div><label className="editor-label">Catégorie</label><select className="field" value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></div><div><label className="editor-label">Répétition</label><select className="field" value={repeat} onChange={e=>setRepeat(e.target.value)}>{["Aucune","Chaque jour","Chaque semaine","Chaque mois","Chaque année"].map(x=><option key={x}>{x}</option>)}</select></div></div><label className="editor-label" style={{marginTop:12}}>Lieu (facultatif)</label><input className="field" value={location} onChange={e=>setLocation(e.target.value)} placeholder="Adresse ou lieu"/><label className="editor-label" style={{marginTop:12}}>Description</label><textarea className="field" rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Détails, préparation, notes..."/><label className="editor-label" style={{marginTop:12}}>Rappel</label><select className="field" value={reminder} onChange={e=>setReminder(e.target.value)}>{["Aucun","À l'heure","5 minutes avant","15 minutes avant","30 minutes avant","1 heure avant","1 jour avant"].map(x=><option key={x}>{x}</option>)}</select><div className="form-row"><button type="button" className="soft-btn" onClick={()=>setShowForm(false)}>Annuler</button><button type="submit" className="primary">{editing===null?"Enregistrer":"Mettre à jour"}</button></div></form></div>}
  </section>;
}
