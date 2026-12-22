"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, ExternalLink, HeartPulse, Mic, Music2, Newspaper, Plus, RotateCcw, Search, Timer, Trash2 } from "lucide-react";

type PracticalToolName = "Boussole" | "Dictaphone" | "Reconnaissance musicale" | "Mesureur de décibels" | "Compteur de points";

export function PracticalTools({ name }: { name: PracticalToolName }) {
  if (name === "Boussole") return <CompassTool/>;
  if (name === "Dictaphone") return <VoiceRecorder/>;
  if (name === "Mesureur de décibels") return <DecibelMeter/>;
  if (name === "Compteur de points") return <TeamCounter/>;
  return <MusicFinder/>;
}

function CompassTool() {
  const [heading,setHeading]=useState<number|null>(null);
  const [message,setMessage]=useState("Appuyez sur Activer la boussole et autorisez le capteur si votre appareil le demande.");
  const [active,setActive]=useState(false);
  const enable=async()=>{
    try {
      const Orientation = DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
      if (typeof Orientation.requestPermission === "function") {
        const permission=await Orientation.requestPermission();
        if (permission!=="granted") { setMessage("L’accès au capteur d’orientation a été refusé."); return; }
      }
      if (!("DeviceOrientationEvent" in window)) { setMessage("Ce navigateur ne prend pas en charge la boussole."); return; }
      setActive(true);
      setMessage("Capteur actif. Tournez doucement votre appareil.");
    } catch { setMessage("Le capteur n’est pas disponible. Vérifiez les autorisations et utilisez une connexion sécurisée HTTPS."); }
  };
  useEffect(()=>{
    if(!active)return;
    const onOrientation=(event:DeviceOrientationEvent)=>{
      const extended=event as DeviceOrientationEvent & { webkitCompassHeading?:number };
      const value=typeof extended.webkitCompassHeading==="number"?extended.webkitCompassHeading:event.alpha===null?null:(360-event.alpha)%360;
      if(value!==null&&Number.isFinite(value))setHeading(Math.round(value));
    };
    window.addEventListener("deviceorientation",onOrientation,true);
    return()=>window.removeEventListener("deviceorientation",onOrientation,true);
  },[active]);
  const cardinal=heading===null?"—":(["N","NE","E","SE","S","SO","O","NO"][Math.round(heading/45)%8]);
  return <>
    <h1 className="module-title">Boussole</h1><p className="module-sub">Indiquez le nord à l’aide du capteur d’orientation de votre appareil.</p>
    <div className="card" style={{maxWidth:520,textAlign:"center"}}>
      <div style={{width:240,height:240,maxWidth:"80vw",margin:"8px auto 18px",borderRadius:"50%",border:"2px solid var(--line)",position:"relative",display:"grid",placeItems:"center",background:"radial-gradient(circle,var(--panel),rgba(120,105,210,.08))"}}>
        <div style={{position:"absolute",top:13,fontWeight:800,color:"var(--muted)"}}>N</div>
        <div style={{position:"absolute",bottom:13,fontWeight:800,color:"var(--muted)"}}>S</div>
        <div style={{position:"absolute",left:15,fontWeight:800,color:"var(--muted)"}}>O</div>
        <div style={{position:"absolute",right:15,fontWeight:800,color:"var(--muted)"}}>E</div>
        <div style={{width:6,height:92,position:"relative",transform:"rotate("+(heading??0)+"deg)",transition:"transform .15s"}}>
          <div style={{position:"absolute",top:0,left:-7,borderLeft:"10px solid transparent",borderRight:"10px solid transparent",borderBottom:"48px solid #ef6c80"}}/>
          <div style={{position:"absolute",top:46,left:-7,borderLeft:"10px solid transparent",borderRight:"10px solid transparent",borderTop:"46px solid #8b8da5"}}/>
        </div>
      </div>
      <div className="stat-value" style={{fontSize:34}}>{heading===null?"—":heading+"°"} <span className="muted" style={{fontSize:15}}>{cardinal}</span></div>
      <button className="primary" style={{marginTop:14}} onClick={enable}>{active?"Réactiver le capteur":"Activer la boussole"}</button>
      <p className="muted" role="status" style={{fontSize:11,marginTop:12}}>{message}</p>
      <p className="muted" style={{fontSize:10}}>La précision dépend du capteur matériel. Un téléphone posé à plat ou sans capteur magnétique peut ne pas fournir de cap.</p>
    </div>
  </>;
}

function VoiceRecorder() {
  const [recording,setRecording]=useState(false);
  const [audioUrl,setAudioUrl]=useState("");
  const [error,setError]=useState("");
  const recorderRef=useRef<MediaRecorder|null>(null);
  const streamRef=useRef<MediaStream|null>(null);
  const chunksRef=useRef<BlobPart[]>([]);
  useEffect(()=>()=>{streamRef.current?.getTracks().forEach(track=>track.stop());if(audioUrl)URL.revokeObjectURL(audioUrl);},[audioUrl]);
  const start=async()=>{
    setError("");setAudioUrl("");
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      streamRef.current=stream;
      const mime=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":"";
      const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
      chunksRef.current=[];
      recorder.ondataavailable=event=>{if(event.data.size>0)chunksRef.current.push(event.data);};
      recorder.onstop=()=>{
        const blob=new Blob(chunksRef.current,{type:recorder.mimeType||"audio/webm"});
        const url=URL.createObjectURL(blob);setAudioUrl(url);
        stream.getTracks().forEach(track=>track.stop());
        streamRef.current=null;
      };
      recorderRef.current=recorder;recorder.start();setRecording(true);
    } catch {setError("Impossible d’accéder au microphone. Vérifiez l’autorisation du navigateur et la connexion HTTPS.");}
  };
  const stop=()=>{if(recorderRef.current&&recorderRef.current.state!=="inactive"){recorderRef.current.stop();setRecording(false);}};
  return <>
    <h1 className="module-title">Dictaphone</h1><p className="module-sub">Enregistrez une note vocale, écoutez-la et téléchargez le fichier audio.</p>
    <div className="card" style={{maxWidth:720}}>
      <div className="form-row"><button className="primary" onClick={recording?stop:start}><Mic size={15}/>{recording?"Arrêter l’enregistrement":"Commencer l’enregistrement"}</button>{recording&&<span className="tag orange">Enregistrement en cours</span>}</div>
      {error&&<p role="alert" style={{color:"#ef7777",fontSize:12}}>{error}</p>}
      {audioUrl&&<div className="item-card" style={{marginTop:14}}><strong>Dernier enregistrement</strong><audio controls src={audioUrl} style={{width:"100%",marginTop:10}}/><a className="soft-btn" href={audioUrl} download={"noxyra-dictaphone-"+Date.now()+".webm"} style={{marginTop:10}}><Download size={14}/> Télécharger l’audio</a></div>}
      <p className="muted" style={{fontSize:11,marginTop:12}}>L’enregistrement est traité dans votre navigateur. Téléchargez-le avant de fermer la page : il n’est pas encore synchronisé dans un cloud.</p>
    </div>
  </>;
}

function DecibelMeter() {
  const [measuring,setMeasuring]=useState(false);
  const [level,setLevel]=useState<number|null>(null);
  const [unit,setUnit]=useState<"db">("db");
  const [frequency,setFrequency]=useState<number|null>(null);
  const [history,setHistory]=useState<number[]>([]); const [curveSeconds,setCurveSeconds]=useState(30);const [customCurve,setCustomCurve]=useState("30");
  const [error,setError]=useState("");
  const streamRef=useRef<MediaStream|null>(null);
  const contextRef=useRef<AudioContext|null>(null);
  const timerRef=useRef<number|null>(null);
  const stop=()=>{
    if(timerRef.current!==null)window.clearInterval(timerRef.current);
    timerRef.current=null;
    streamRef.current?.getTracks().forEach(track=>track.stop());streamRef.current=null;
    if(contextRef.current){void contextRef.current.close();contextRef.current=null;}
    setMeasuring(false);
  };
  useEffect(()=>()=>stop(),[]);
  const start=async()=>{
    setError("");
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const context=new AudioContext();const source=context.createMediaStreamSource(stream);const analyser=context.createAnalyser();
      analyser.fftSize=2048;source.connect(analyser);
      const samples=new Float32Array(analyser.fftSize);const spectrum=new Float32Array(analyser.frequencyBinCount);
      streamRef.current=stream;contextRef.current=context;setMeasuring(true);
      timerRef.current=window.setInterval(()=>{
        analyser.getFloatTimeDomainData(samples);
        let sum=0;for(let i=0;i<samples.length;i++)sum+=samples[i]*samples[i];
        const rms=Math.sqrt(sum/samples.length);
        const db=20*Math.log10(Math.max(rms,0.000001));setLevel(db);setHistory(old=>[...old.slice(-1999),Math.max(30,Math.min(100,30+(db+60)*(70/60)))]);analyser.getFloatFrequencyData(spectrum);let peak=0;for(let i=1;i<spectrum.length;i++)if(spectrum[i]>spectrum[peak])peak=i;setFrequency(Math.round(peak*context.sampleRate/analyser.fftSize));
      },150);
    } catch {setError("Impossible d’accéder au microphone. Vérifiez l’autorisation du navigateur.");}
  };
  return <>
    <h1 className="module-title">Mesureur de son</h1><p className="module-sub">Suivez le niveau sonore capté par le microphone.</p>
    <div className="card" style={{maxWidth:700,textAlign:"center"}}>
      <div className="eyebrow">MESURE DU NIVEAU SONORE</div>
      <label className="editor-label" style={{maxWidth:300,margin:"12px auto 0",textAlign:"left"}}>Unité de mesure<select className="field" value={unit} onChange={event=>setUnit(event.target.value as "db")}><option value="db">Décibels (dB) · estimation</option></select></label>
      <div className="stat-value" style={{fontSize:42,margin:"15px 0"}}>{level===null?"—":Math.max(30,Math.min(100,30+(level+60)*(70/60))).toFixed(0)+" dB (estimés)"}</div>
      <div className="progress" style={{height:12}}><span style={{width:level===null?"0%":Math.max(0,Math.min(100,(level-30)/70*100))+"%"}}/></div><div className="grid stats" style={{gridTemplateColumns:"repeat(2,minmax(0,1fr))",marginTop:16}}><div className="item-card"><div className="stat-top">Fréquence dominante</div><div className="stat-value" style={{fontSize:24}}>{frequency===null?"—":frequency.toLocaleString("fr-FR")+" Hz"}</div></div><div className="item-card"><div className="stat-top">Repère indicatif</div><div style={{fontSize:13,marginTop:10}}>{level===null?"En attente":level>-18?"Signal fort · bruit soutenu":level>-35?"Signal moyen · conversation possible":"Signal faible · ambiance calme"}</div></div></div><div className="item-card" style={{marginTop:14,textAlign:"left"}}><div className="section-head"><strong>Courbe du niveau capté</strong><button className="tiny-btn" onClick={()=>setHistory([])}><RotateCcw size={12}/> Réinitialiser</button></div><label className="editor-label">Durée visible de la courbe<div className="form-row"><select className="field" value={["15","30","60","120","300"].includes(String(curveSeconds))?String(curveSeconds):"custom"} onChange={e=>{if(e.target.value!=="custom")setCurveSeconds(Number(e.target.value));}}><option value="15">15 secondes</option><option value="30">30 secondes</option><option value="60">1 minute</option><option value="120">2 minutes</option><option value="300">5 minutes</option><option value="custom">Personnalisé</option></select><input className="field" type="number" min="1" max="3600" value={customCurve} onChange={e=>{setCustomCurve(e.target.value);const n=Number(e.target.value);if(Number.isFinite(n)&&n>=1&&n<=3600)setCurveSeconds(n);}} placeholder="Secondes personnalisées"/></div></label><svg viewBox="0 0 600 130" role="img" aria-label="Courbe récente du niveau sonore" style={{width:"100%",height:130,background:"#0b0d13",borderRadius:9}}><polyline fill="none" stroke="#9b8cff" strokeWidth="2.5" points={history.slice(-Math.max(2,Math.round(curveSeconds/0.15))).map((v,i,arr)=>`${i*(600/Math.max(1,arr.length-1))},${120-Math.max(0,Math.min(100,(v-30)/70*100))}`).join(" ")}/></svg><p className="muted" style={{fontSize:10}}>Affichage des {curveSeconds} dernières secondes · actualisation toutes les 150 ms.</p></div>
      <button className="primary" style={{marginTop:16}} onClick={measuring?stop:start}><Mic size={15}/>{measuring?"Arrêter la mesure":"Démarrer la mesure"}</button>
      {error&&<p role="alert" style={{color:"#ef7777",fontSize:12}}>{error}</p>}
      <div className="item-card" style={{marginTop:14,textAlign:"left"}}><strong style={{fontSize:12}}>Repères de bruits de la vie courante (dB SPL approximatifs)</strong><div className="list-row"><span style={{flex:1,fontSize:11}}>Chuchotement</span><strong style={{fontSize:11}}>30 dB</strong></div><div className="list-row"><span style={{flex:1,fontSize:11}}>Conversation normale</span><strong style={{fontSize:11}}>60 dB</strong></div><div className="list-row"><span style={{flex:1,fontSize:11}}>Aspirateur</span><strong style={{fontSize:11}}>70 dB</strong></div><div className="list-row"><span style={{flex:1,fontSize:11}}>Circulation routière</span><strong style={{fontSize:11}}>80 dB</strong></div><div className="list-row"><span style={{flex:1,fontSize:11}}>Concert amplifié</span><strong style={{fontSize:11}}>100 dB</strong></div></div><p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Le décibel (dB) mesure un niveau sonore, tandis que le hertz (Hz) mesure la fréquence, c’est-à-dire la hauteur du son : les deux informations sont affichées séparément. Le niveau du microphone est numérique (dBFS), pas un dB SPL calibré ; les repères ci-dessus sont donc des comparaisons indicatives, pas une conversion exacte. Un sonomètre calibré est nécessaire pour mesurer le niveau acoustique réel.</p>
    </div>
  </>;
}

function MusicFinder() {
  return <>
    <h1 className="module-title">Reconnaissance musicale</h1><p className="module-sub">Identifiez une musique entendue autour de vous.</p>
    <div className="card" style={{maxWidth:720}}>
      <div className="quick-icon"><Music2 size={23}/></div>
      <h2 style={{fontSize:17}}>Recherche de musique avec Shazam</h2>
      <p className="muted" style={{fontSize:12,lineHeight:1.7}}>La reconnaissance d’une chanson nécessite une base d’empreintes audio et un service spécialisé. Le navigateur Noxyra ne possède pas encore de connexion à ce service. Ouvrez Shazam pour identifier la musique immédiatement.</p>
      <a className="primary" href="https://www.shazam.com/" target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> Ouvrir Shazam</a>
      <p className="muted" style={{fontSize:11,marginTop:12}}>Une intégration directe dans Noxyra nécessitera un fournisseur de reconnaissance audio et une clé d’API ou une application mobile compatible ShazamKit.</p>
    </div>
  </>;
}

type Team={id:number;name:string;score:number};
function TeamCounter() {
  const [teams,setTeams]=useState<Team[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [teamName,setTeamName]=useState("");
  useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem("noxyra-team-counter")||"[]");if(Array.isArray(saved))setTeams(saved.filter((x):x is Team=>x&&typeof x.id==="number"&&typeof x.name==="string"&&typeof x.score==="number"));}catch{}setLoaded(true);},[]);
  useEffect(()=>{if(loaded)localStorage.setItem("noxyra-team-counter",JSON.stringify(teams));},[teams,loaded]);
  const add=()=>{const name=teamName.trim();if(!name)return;setTeams(old=>[...old,{id:Date.now(),name,score:0}]);setTeamName("");};
  return <>
    <h1 className="module-title">Compteur de points</h1><p className="module-sub">Créez autant d’équipes que nécessaire et comptez les points en appuyant sur les boutons.</p>
    <div className="card" style={{maxWidth:900}}>
      <div className="form-row"><input className="field" value={teamName} onChange={event=>setTeamName(event.target.value)} onKeyDown={event=>event.key==="Enter"&&add()} placeholder="Nom de l’équipe…"/><button className="primary" onClick={add} disabled={!teamName.trim()}><Plus size={14}/> Ajouter une équipe</button></div>
      <div className="grid quick-grid" style={{marginTop:14}}>
        {teams.map(team=><div className="item-card" key={team.id}>
          <div className="section-head"><strong>{team.name}</strong><button className="tiny-btn" aria-label={"Supprimer "+team.name} onClick={()=>setTeams(old=>old.filter(x=>x.id!==team.id))}><Trash2 size={13}/></button></div>
          <div className="stat-value" style={{fontSize:38,textAlign:"center",margin:"12px 0"}}>{team.score}</div>
          <div className="form-row" style={{justifyContent:"center"}}><button className="soft-btn" onClick={()=>setTeams(old=>old.map(x=>x.id===team.id?{...x,score:x.score-1}:x))}>−1</button><button className="primary" onClick={()=>setTeams(old=>old.map(x=>x.id===team.id?{...x,score:x.score+1}:x))}>+1</button><button className="tiny-btn" onClick={()=>setTeams(old=>old.map(x=>x.id===team.id?{...x,score:0}:x))}><RotateCcw size={13}/> Remise à zéro</button></div>
        </div>)}
      </div>
      {!teams.length&&<div className="empty" style={{marginTop:14}}>Créez votre première équipe pour commencer à compter.</div>}
      {teams.length>0&&<button className="tiny-btn" style={{marginTop:14}} onClick={()=>{if(confirm("Remettre tous les scores à zéro ?"))setTeams(old=>old.map(team=>({...team,score:0})));}}>Réinitialiser tous les scores</button>}
    </div>
  </>;
}

type NewsArticle={title:string;link:string;pubDate?:string;description?:string;author?:string;thumbnail?:string};
const newsFeeds:Record<string,{title:string;url:string}> = {
  "France":{title:"À la une en France",url:"https://news.google.com/rss?hl=fr&gl=FR&ceid=FR:fr"},
  "Monde":{title:"Actualités internationales",url:"https://news.google.com/rss/headlines/section/world?hl=fr&gl=FR&ceid=FR:fr"},
  "Sport":{title:"Actualités sportives",url:"https://news.google.com/rss/search?q=sport&hl=fr&gl=FR&ceid=FR:fr"},
  "Technologie":{title:"Technologie & numérique",url:"https://news.google.com/rss/search?q=technologie%20OR%20intelligence%20artificielle&hl=fr&gl=FR&ceid=FR:fr"},
  "Sciences":{title:"Sciences",url:"https://news.google.com/rss/search?q=sciences%20OR%20recherche&hl=fr&gl=FR&ceid=FR:fr"},
  "Économie":{title:"Économie",url:"https://news.google.com/rss/search?q=%C3%A9conomie%20OR%20entreprises&hl=fr&gl=FR&ceid=FR:fr"},
  "Politique":{title:"Politique",url:"https://news.google.com/rss/search?q=politique%20France%20OR%20Europe&hl=fr&gl=FR&ceid=FR:fr"},
  "Culture":{title:"Culture",url:"https://news.google.com/rss/search?q=culture%20OR%20cin%C3%A9ma%20OR%20musique&hl=fr&gl=FR&ceid=FR:fr"},
  "Environnement":{title:"Environnement & climat",url:"https://news.google.com/rss/search?q=environnement%20OR%20climat&hl=fr&gl=FR&ceid=FR:fr"},
  "Santé":{title:"Santé",url:"https://news.google.com/rss/search?q=sant%C3%A9%20OR%20m%C3%A9decine&hl=fr&gl=FR&ceid=FR:fr"},
  "Éducation":{title:"Éducation",url:"https://news.google.com/rss/search?q=%C3%A9ducation%20OR%20enseignement%20OR%20%C3%A9cole&hl=fr&gl=FR&ceid=FR:fr"},
  "Justice":{title:"Justice",url:"https://news.google.com/rss/search?q=justice%20OR%20tribunal%20OR%20droit&hl=fr&gl=FR&ceid=FR:fr"}
};
export function NewsModule({section}:{section:"France"|"Monde"|"Sport"|"Technologie"|"Sciences"|"Économie"|"Politique"|"Culture"|"Environnement"|"Santé"|"Éducation"|"Justice"}) {
  const [items,setItems]=useState<NewsArticle[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [reloadKey,setReloadKey]=useState(0);
  const feed=newsFeeds[section];
  useEffect(()=>{
    let cancelled=false;
    const load=async()=>{
      setLoading(true);setError("");
      try {
        const response=await fetch("/api/news?section="+encodeURIComponent(section),{cache:"no-store"});
        if(!response.ok)throw new Error("Le service d’actualités ne répond pas.");
        const data=await response.json();
        if(!Array.isArray(data.items))throw new Error(data.error||"Le flux d’actualités est indisponible.");
        if(!cancelled)setItems(data.items.slice(0,20).map((item:NewsArticle)=>({...item,title:String(item.title||""),link:String(item.link||"")})));
      } catch(error) {
        if(!cancelled)setError(error instanceof Error?error.message:"Impossible de charger les actualités.");
      } finally {if(!cancelled)setLoading(false);}
    };
    void load();
    return()=>{cancelled=true;};
  },[feed.url,reloadKey]);
  return <>
    <div className="section-head"><div><div className="eyebrow">LE FIL D’INFORMATION NOXYRA</div><h1 className="module-title" style={{marginBottom:4}}>Actualités · {section}</h1><p className="module-sub">Les dernières informations de la rubrique, actualisées depuis des flux de presse.</p></div><Newspaper size={30}/></div>
    <div className="card news-panel" style={{maxWidth:1100}}>
      <div className="section-head"><span className="tag">● En direct · Flux RSS</span><button className="soft-btn" onClick={()=>setReloadKey(value=>value+1)}><RotateCcw size={13}/> Actualiser</button></div>
      {loading&&<p className="muted">Chargement des articles…</p>}
      {error&&<div className="notice" role="alert">{error}<p className="muted" style={{fontSize:11}}>Réessayez plus tard ou ouvrez le site d’actualités dans votre navigateur.</p></div>}
      <div style={{display:"grid",gap:10,marginTop:12}}>
        {items.map((item,index)=><article className="news-article" key={item.link||index}>
          <a className="news-image-link" href={item.link} target="_blank" rel="noopener noreferrer" aria-label={"Lire : "+item.title} style={{display:"block",backgroundImage:"linear-gradient(180deg,rgba(8,10,18,.05),rgba(8,10,18,.55)),url("+({France:"https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1000&auto=format&fit=crop&q=85",Monde:"https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=1000&auto=format&fit=crop&q=85",Sport:"https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1000&auto=format&fit=crop&q=85",Technologie:"https://images.unsplash.com/photo-1518770660439-4636190af475?w=1000&auto=format&fit=crop&q=85",Sciences:"https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1000&auto=format&fit=crop&q=85",Économie:"https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1000&auto=format&fit=crop&q=85",Politique:"https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=1000&auto=format&fit=crop&q=85",Culture:"https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1000&auto=format&fit=crop&q=85",Environnement:"https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1000&auto=format&fit=crop&q=85",Santé:"https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=1000&auto=format&fit=crop&q=85",Éducation:"https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1000&auto=format&fit=crop&q=85",Justice:"https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=1000&auto=format&fit=crop&q=85"} as Record<string,string>)[section]+")",backgroundPosition:"center",backgroundSize:"cover",color:"white",fontSize:42,textDecoration:"none"}} aria-hidden="true"></a>
          <div className="news-article-body">
            <span className="tag">{section}</span>
            <a href={item.link} target="_blank" rel="noopener noreferrer" className="news-title">{item.title}</a>
            {item.pubDate&&<p className="muted" style={{fontSize:10,margin:"4px 0"}}>{new Date(item.pubDate).toLocaleString("fr-FR")}{item.author?" · "+item.author:""}</p>}
            {item.description&&<p className="muted news-description">{item.description.replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").slice(0,360)}</p>}
            <a href={item.link} target="_blank" rel="noopener noreferrer" className="news-read">Lire l’article <ExternalLink size={12}/></a>
          </div>
        </article>)}
      </div>
      {!loading&&!error&&!items.length&&<div className="empty">Aucun article reçu pour le moment.</div>}
      <p className="muted" style={{fontSize:10,marginTop:12}}>Les articles restent la propriété de leurs médias. Noxyra affiche les titres et liens et redirige vers les sources d’origine.</p>
    </div>
  </>;
}

export function PriceComparisonModule() {
  const [query,setQuery]=useState("");
  const [stores,setStores]=useState<string[]>(["idealo","google","ledenicheur"]);
  const targets=[
    {id:"idealo",name:"idealo",url:(q:string)=>"https://www.idealo.fr/prechcat.html?q="+encodeURIComponent(q),desc:"Comparaison de marchands et offres"},
    {id:"google",name:"Google Shopping",url:(q:string)=>"https://www.google.com/search?tbm=shop&q="+encodeURIComponent(q),desc:"Recherche de produits et prix"},
    {id:"ledenicheur",name:"LeDénicheur",url:(q:string)=>"https://www.ledenicheur.fr/search?search="+encodeURIComponent(q),desc:"Comparaison de prix et historiques"}
  ];
  return <>
    <h1 className="module-title">Comparateur de prix</h1><p className="module-sub">Recherchez un produit sur plusieurs comparateurs pour vérifier les offres avant d’acheter.</p>
    <div className="card" style={{maxWidth:850}}>
      <label className="editor-label">Produit recherché</label>
      <div className="form-row"><input className="field" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>event.key==="Enter"&&query.trim()&&window.open(targets.find(x=>stores.includes(x.id))?.url(query.trim()),"_blank","noopener,noreferrer")} placeholder="Ex. casque Bluetooth, ordinateur portable…"/><button className="primary" disabled={!query.trim()} onClick={()=>targets.filter(x=>stores.includes(x.id)).forEach(x=>window.open(x.url(query.trim()),"_blank","noopener,noreferrer"))}><Search size={14}/> Comparer les offres</button></div>
      <div className="section-head" style={{marginTop:16}}><strong style={{fontSize:13}}>Sites à consulter</strong><span className="muted" style={{fontSize:10}}>Choisissez ceux à ouvrir</span></div>
      {targets.map(target=><label className="list-row" key={target.id} style={{gap:10,cursor:"pointer"}}><input type="checkbox" checked={stores.includes(target.id)} onChange={event=>setStores(old=>event.target.checked?[...old,target.id]:old.filter(id=>id!==target.id))}/><span style={{flex:1}}><strong>{target.name}</strong><div className="muted" style={{fontSize:11}}>{target.desc}</div></span></label>)}
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:12}}>Les comparateurs sont ouverts en parallèle, mais les prix ne sont pas encore récupérés ni classés dans Noxyra. Une comparaison automatique intégrée nécessite des flux marchands ou une API partenaire autorisée ; idealo demande notamment un compte professionnel pour ses interfaces d’intégration.</p>
    </div>
  </>;
}

export function MiniGamesModule() {
  const values=["🍎","🚀","🎾","🌟","🎧","🚲","🍎","🚀","🎾","🌟","🎧","🚲"];
  const [cards,setCards]=useState(values);const [open,setOpen]=useState<number[]>([]);const [matched,setMatched]=useState<number[]>([]);const [moves,setMoves]=useState(0);
  const [reactionPhase,setReactionPhase]=useState<"idle"|"waiting"|"ready"|"done">("idle");const [reaction,setReaction]=useState<number|null>(null);const reactionTimer=useRef<number|null>(null);const startTime=useRef(0);
  const [rps,setRps]=useState("");const [rpsWins,setRpsWins]=useState(0);const [rpsLosses,setRpsLosses]=useState(0);const [rpsDraws,setRpsDraws]=useState(0);const [guess,setGuess]=useState("");const [guessTarget,setGuessTarget]=useState(()=>Math.floor(Math.random()*51)+1);const [guessHint,setGuessHint]=useState("Trouvez un nombre entre 1 et 50 en un minimum d’essais.");const [guessCount,setGuessCount]=useState(0);
  const [mathAnswer,setMathAnswer]=useState("");const [mathA,setMathA]=useState(7);const [mathB,setMathB]=useState(4);const [mathScore,setMathScore]=useState(0);const [mathOperation,setMathOperation]=useState<"+"|"-"|"×"|"÷"|"aléatoire">("aléatoire");const [mathCurrentOperation,setMathCurrentOperation]=useState<"+"|"-"|"×"|"÷">("+");const [mathLevel,setMathLevel]=useState(2);const [mathStreak,setMathStreak]=useState(0);const [mathFeedback,setMathFeedback]=useState("");const [quizDifficulty,setQuizDifficulty]=useState<"facile"|"moyen"|"difficile">("facile");const [quizIndex,setQuizIndex]=useState(0);const [quizScore,setQuizScore]=useState(0);const [quizChoice,setQuizChoice]=useState<number|null>(null);const [quizDone,setQuizDone]=useState(false);
  const [guessDifficulty,setGuessDifficulty]=useState<"facile"|"moyen"|"difficile">("moyen");
  const [mathDifficulty,setMathDifficulty]=useState<"facile"|"moyen"|"difficile">("moyen");
  const guessLimit=guessDifficulty==="facile"?10:guessDifficulty==="moyen"?50:100;
  const mathLimit=mathDifficulty==="facile"?10:mathDifficulty==="moyen"?50:100;
  const [tic,setTic]=useState<(string|null)[]>(Array(9).fill(null));const [ticTurn,setTicTurn]=useState("X");const [ticResult,setTicResult]=useState("");const [ticDifficulty,setTicDifficulty]=useState<"facile"|"moyen"|"difficile">("moyen");
  const [board,setBoard]=useState<number[]>([0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2]);const [score,setScore]=useState(0);const [best,setBest]=useState(0);const [won2048,setWon2048]=useState(false);const [keepPlaying,setKeepPlaying]=useState(false);const [touchStart,setTouchStart]=useState<{x:number;y:number}|null>(null);
  const shuffle=()=>{setCards([...values].sort(()=>Math.random()-.5));setOpen([]);setMatched([]);setMoves(0);};
  const quizBanks={facile:[{q:"Quelle planète est surnommée la planète rouge ?",a:["Mars","Vénus","Jupiter"],c:0},{q:"Combien font 7 × 8 ?",a:["54","56","64"],c:1},{q:"Quelle est la capitale de l’Italie ?",a:["Madrid","Rome","Athènes"],c:1},{q:"Quel animal est un mammifère marin ?",a:["Dauphin","Requin","Pieuvre"],c:0},{q:"Combien y a-t-il de côtés dans un hexagone ?",a:["5","6","8"],c:1}],moyen:[{q:"Quel est le symbole chimique de l’oxygène ?",a:["Ox","O","Og"],c:1},{q:"En quelle unité mesure-t-on une force ?",a:["Watt","Newton","Pascal"],c:1},{q:"Quel océan borde la côte ouest de la France ?",a:["Atlantique","Indien","Pacifique"],c:0},{q:"Quelle est la racine carrée de 144 ?",a:["11","12","14"],c:1},{q:"Quel gaz les plantes absorbent-elles principalement ?",a:["Oxygène","Azote","Dioxyde de carbone"],c:2}],difficile:[{q:"Quelle est la vitesse approximative de la lumière dans le vide ?",a:["300 000 km/s","30 000 km/s","3 000 km/s"],c:0},{q:"Quel scientifique a formulé les lois du mouvement planétaire ?",a:["Galilée","Kepler","Faraday"],c:1},{q:"Quel est le plus grand satellite naturel de Saturne ?",a:["Titan","Europe","Phobos"],c:0},{q:"Quel nombre est premier ?",a:["91","97","99"],c:1},{q:"Quel élément possède le numéro atomique 26 ?",a:["Cuivre","Fer","Nickel"],c:1}]};
  const quizQuestions=quizBanks[quizDifficulty];
  const answerQuiz=(choice:number)=>{if(quizChoice!==null||quizDone)return;setQuizChoice(choice);if(choice===quizQuestions[quizIndex].c)setQuizScore(v=>v+1);};
  const nextQuiz=()=>{if(quizIndex+1>=quizQuestions.length){setQuizDone(true);return;}setQuizIndex(v=>v+1);setQuizChoice(null);};
  const flip=(index:number)=>{if(open.length>=2||open.includes(index)||matched.includes(index))return;const next=[...open,index];setOpen(next);if(next.length===2){setMoves(old=>old+1);if(cards[next[0]]===cards[next[1]]){setMatched(old=>[...old,...next]);setOpen([]);}else window.setTimeout(()=>setOpen([]),750);}};
  useEffect(()=>()=>{if(reactionTimer.current!==null)window.clearTimeout(reactionTimer.current);},[]);
  const startReaction=()=>{if(reactionTimer.current!==null)window.clearTimeout(reactionTimer.current);setReaction(null);setReactionPhase("waiting");reactionTimer.current=window.setTimeout(()=>setReactionPhase("ready"),1200+Math.random()*2800);};
  const tapReaction=()=>{if(reactionPhase==="waiting"){if(reactionTimer.current!==null)window.clearTimeout(reactionTimer.current);setReactionPhase("done");setReaction(-1);}else if(reactionPhase==="ready"){setReaction(Math.round(performance.now()-startTime.current));setReactionPhase("done");}};
  useEffect(()=>{if(reactionPhase==="ready")startTime.current=performance.now();},[reactionPhase]);
  const checkGuess=()=>{const n=Number(guess);if(!Number.isInteger(n)||n<1||n>guessLimit){setGuessHint("Entrez un entier entre 1 et "+guessLimit+".");return;}setGuessCount(v=>v+1);setGuessHint(n===guessTarget?"Bravo, trouvé en "+(guessCount+1)+" essai(s) !":n<guessTarget?"Plus grand !":"Plus petit !");};
  const nextMathQuestion=(operation=mathOperation,level=mathLevel)=>{const max=[10,20,50,100,500][level-1]||50;const op=operation==="aléatoire"?(["+","-","×","÷"][Math.floor(Math.random()*4)] as "+"|"-"|"×"|"÷"):operation;let a=Math.floor(Math.random()*max)+1;let b=Math.floor(Math.random()*max)+1;if(op==="-"&&b>a)[a,b]=[b,a];if(op==="÷"){b=Math.floor(Math.random()*Math.min(12,max))+1;a=b*(Math.floor(Math.random()*Math.min(12,max))+1);}setMathA(a);setMathB(b);setMathCurrentOperation(op);setMathAnswer("");};
  const checkMath=()=>{if(mathAnswer.trim()==="")return;const expected=mathCurrentOperation==="+"?mathA+mathB:mathCurrentOperation==="-"?mathA-mathB:mathCurrentOperation==="×"?mathA*mathB:mathA/mathB;if(Number(mathAnswer)===expected){setMathScore(v=>v+1);setMathStreak(v=>v+1);setMathFeedback("Bonne réponse !");nextMathQuestion();}else{setMathStreak(0);setMathFeedback("Pas tout à fait. Réessayez !");setMathAnswer("");}};
  const ticWinner=(b:(string|null)[])=>{const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];for(const line of lines){const [a,b1,d]=line;if(b[a]&&b[a]===b[b1]&&b[a]===b[d])return b[a];}return b.every(Boolean)?"Égalité":"";};
  const playTic=(index:number)=>{if(ticTurn!=="X"||tic[index]||ticResult)return;const next=[...tic];next[index]=ticTurn;const result=ticWinner(next);setTic(next);if(result)setTicResult(result);else setTicTurn("O");};
  const resetTic=()=>{setTic(Array(9).fill(null));setTicTurn("X");setTicResult("");};
  useEffect(()=>{if(ticTurn!=="O"||ticResult)return;const timer=window.setTimeout(()=>{const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];const choose=(mark:string)=>{for(const line of lines){const empty=line.find(i=>tic[i]===null);if(empty!==undefined&&line.filter(i=>tic[i]===mark).length===2)return empty;}return -1;};const free=tic.map((v,i)=>v===null?i:-1).filter(i=>i>=0);let move=-1;if(ticDifficulty==="facile"){move=free[Math.floor(Math.random()*free.length)]??-1;}else{move=choose("O");if(move<0)move=choose("X");if(move<0&&ticDifficulty==="difficile"&&free.includes(4))move=4;if(move<0&&ticDifficulty==="difficile"){const corners=[0,2,6,8].filter(i=>free.includes(i));move=corners[Math.floor(Math.random()*corners.length)]??-1;}if(move<0)move=free[Math.floor(Math.random()*free.length)]??-1;}if(move===undefined)return;const next=[...tic];next[move]="O";const result=ticWinner(next);setTic(next);if(result)setTicResult(result);else setTicTurn("X");},420);return()=>window.clearTimeout(timer);},[tic,ticTurn,ticResult,ticDifficulty]);
  const spawn2048=(cells:number[])=>{const empty=cells.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(!empty.length)return cells;const pos=empty[Math.floor(Math.random()*empty.length)];const next=[...cells];next[pos]=Math.random()<.9?2:4;return next;};
  const hasMoves2048=(cells:number[])=>cells.some(v=>v===0)||cells.some((v,i)=>i%4<3&&v===cells[i+1])||cells.some((v,i)=>i<12&&v===cells[i+4]);
  const move2048=(direction:"left"|"right"|"up"|"down")=>{if(won2048&&!keepPlaying)return;const next=[...board];let changed=false;let gained=0;for(let line=0;line<4;line++){const ids=Array.from({length:4},(_,i)=>direction==="left"?line*4+i:direction==="right"?line*4+3-i:direction==="up"?i*4+line:(3-i)*4+line);const vals=ids.map(i=>next[i]).filter(Boolean);const merged:number[]=[];for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){const value=vals[i]*2;merged.push(value);gained+=value;i++;}else merged.push(vals[i]);}while(merged.length<4)merged.push(0);ids.forEach((id,i)=>{if(next[id]!==merged[i])changed=true;next[id]=merged[i];});}if(!changed)return;const spawned=spawn2048(next);setBoard(spawned);setScore(old=>old+gained);setBest(old=>Math.max(old,score+gained));if(spawned.some(v=>v===2048))setWon2048(true);};
  const reset2048=()=>{setBoard(spawn2048(spawn2048(Array(16).fill(0))));setScore(0);setWon2048(false);setKeepPlaying(false);};
  useEffect(()=>{try{setBest(Number(localStorage.getItem("noxyra-2048-best")||0));}catch{}},[]);
  useEffect(()=>{try{localStorage.setItem("noxyra-2048-best",String(best));}catch{}},[best]);
  useEffect(()=>{const onKey=(event:KeyboardEvent)=>{const map:Record<string,"left"|"right"|"up"|"down">={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",a:"left",d:"right",w:"up",s:"down"};const direction=map[event.key];if(direction){event.preventDefault();move2048(direction);}};window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);},[board,score,won2048,keepPlaying]);
  return <>
    <h1 className="module-title">Mini-jeux</h1><p className="module-sub">Des jeux de mémoire, de réflexion, de logique et de stratégie. Les meilleurs scores sont affichés pendant la partie.</p>    <div className="grid dashboard-grid">
      <section className="card"><div className="section-head"><div><h2 style={{fontSize:16,margin:0}}>Jeu de mémoire</h2><p className="muted" style={{fontSize:11}}>Retrouvez les 6 paires.</p></div><span className="tag">{matched.length/2}/6 paires</span></div><div className="grid" style={{gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8}}>{cards.map((emoji,index)=><button type="button" key={index} onClick={()=>flip(index)} className={matched.includes(index)?"primary":"soft-btn"} style={{minHeight:62,fontSize:25,justifyContent:"center"}}>{open.includes(index)||matched.includes(index)?emoji:"?"}</button>)}</div><div className="form-row" style={{marginTop:12}}><span className="muted" style={{fontSize:11}}>Coups : {moves}</span><button className="soft-btn" onClick={shuffle}><RotateCcw size={13}/> Recommencer</button></div>{matched.length===12&&<span className="tag green">Bravo, toutes les paires sont trouvées !</span>}</section>
      <section className="card"><div className="section-head"><div><h2 style={{fontSize:16,margin:0}}>Test de réflexes</h2><p className="muted" style={{fontSize:11}}>Appuyez dès que la zone devient verte.</p></div><Timer size={20}/></div><button type="button" onClick={tapReaction} disabled={reactionPhase==="idle"} style={{width:"100%",minHeight:130,borderRadius:14,border:"1px solid var(--line)",background:reactionPhase==="ready"?"#167c59":reactionPhase==="waiting"?"#8a3543":"var(--surface-2, #202333)",color:"white",fontSize:17,fontWeight:800}}>{reactionPhase==="waiting"?"Pas encore…":reactionPhase==="ready"?"MAINTENANT !":reaction===-1?"Trop tôt !":reaction!==null?reaction+" ms":"Appuyez sur Démarrer"}</button><button className="primary" style={{marginTop:12}} onClick={startReaction}>Démarrer le test</button></section>
    </div>
    <div className="grid dashboard-grid" style={{marginTop:16}}>
      <section className="card"><h2 style={{fontSize:15}}>⭕ Morpion</h2><label className="editor-label">Difficulté<select className="field" value={ticDifficulty} onChange={e=>{setTicDifficulty(e.target.value as "facile"|"moyen"|"difficile");resetTic();}}><option value="facile">Facile</option><option value="moyen">Moyen</option><option value="difficile">Difficile</option></select></label><p className="muted" style={{fontSize:11}}>Vous jouez contre Noxyra AI · {ticTurn==="X"?"Votre tour":"Tour de Noxyra AI"}</p><div className="grid" style={{gridTemplateColumns:"repeat(3,1fr)",gap:6,maxWidth:260}}>{tic.map((v,i)=><button key={i} className="soft-btn" onClick={()=>playTic(i)} style={{height:70,fontSize:26,justifyContent:"center"}}>{v||" "}</button>)}</div><p className="muted" style={{fontSize:12}}>{ticResult?ticResult==="Égalité"?"Match nul !":ticResult==="X"?"Vous avez gagné !":"Noxyra AI a gagné !":ticTurn==="O"?"Noxyra AI réfléchit…":"À vous de jouer."}</p><button className="tiny-btn" onClick={resetTic}>Nouvelle partie</button></section>
      <section className="card"><div className="section-head"><div><h2 style={{fontSize:15}}>🔢 2048</h2><p className="muted" style={{fontSize:11}}>Glissez sur le plateau ou utilisez les flèches du clavier.</p></div><span className="tag">Record : {best}</span></div><div className="form-row" style={{justifyContent:"space-between",marginBottom:10}}><span className="tag">Score : {score}</span><button className="tiny-btn" onClick={reset2048}>Nouvelle partie</button></div><div onTouchStart={e=>setTouchStart({x:e.touches[0].clientX,y:e.touches[0].clientY})} onTouchEnd={e=>{if(!touchStart)return;const dx=e.changedTouches[0].clientX-touchStart.x;const dy=e.changedTouches[0].clientY-touchStart.y;if(Math.max(Math.abs(dx),Math.abs(dy))>24)move2048(Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up");setTouchStart(null);}} role="group" aria-label="Plateau du jeu 2048" className="grid" style={{gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6,maxWidth:340,padding:8,borderRadius:12,background:"#171923",touchAction:"none"}}>{board.map((v,i)=><div key={i} style={{aspectRatio:"1",display:"grid",placeItems:"center",borderRadius:8,background:v?"#51428a":"#292b38",border:"1px solid #ffffff10",fontWeight:800,fontSize:v>=1024?17:v>=128?20:23,color:"white"}}>{v||""}</div>)}</div><div className="grid" style={{gridTemplateColumns:"repeat(3,1fr)",gap:6,maxWidth:340,marginTop:10}}><button className="tiny-btn" onClick={()=>move2048("left")}>← Gauche</button><button className="tiny-btn" onClick={()=>move2048("up")}>↑ Haut</button><button className="tiny-btn" onClick={()=>move2048("right")}>Droite →</button><button className="tiny-btn" style={{gridColumn:"2"}} onClick={()=>move2048("down")}>↓ Bas</button></div><p className="muted" style={{fontSize:11,marginTop:8}}>Deux tuiles identiques fusionnent en une seule. Chaque fusion augmente votre score.</p>{won2048&&<p className="tag green">2048 atteint ! Bravo. Vous pouvez continuer ou recommencer.</p>}{!hasMoves2048(board)&&<p className="tag">Plus de mouvements possibles. Lancez une nouvelle partie.</p>}{won2048&&<button className="soft-btn" style={{marginTop:8}} onClick={()=>setKeepPlaying(true)}>Continuer la partie</button>}</section>
      <section className="card"><div className="section-head"><h2 style={{fontSize:15,margin:0}}>✊ Pierre, feuille, ciseaux</h2><button className="tiny-btn" onClick={()=>{setRpsWins(0);setRpsLosses(0);setRpsDraws(0);setRps("");}}>Réinitialiser les scores</button></div><div className="grid stats" style={{gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,margin:"10px 0 14px"}}><div className="item-card" style={{textAlign:"center",margin:0,padding:10}}><div className="muted" style={{fontSize:10}}>Vous</div><div className="stat-value" style={{fontSize:25,color:"#70d7cf"}}>{rpsWins}</div><div className="muted" style={{fontSize:10}}>Victoires</div></div><div className="item-card" style={{textAlign:"center",margin:0,padding:10}}><div className="muted" style={{fontSize:10}}>Noxyra</div><div className="stat-value" style={{fontSize:25,color:"#f5b96f"}}>{rpsLosses}</div><div className="muted" style={{fontSize:10}}>Victoires IA</div></div><div className="item-card" style={{textAlign:"center",margin:0,padding:10}}><div className="muted" style={{fontSize:10}}>Égalités</div><div className="stat-value" style={{fontSize:25}}>{rpsDraws}</div><div className="muted" style={{fontSize:10}}>Manches nulles</div></div></div><div className="muted" style={{fontSize:12,minHeight:28,marginTop:8}}>{rps||"Faites votre choix."}</div><div className="form-row">{["Pierre","Feuille","Ciseaux"].map(choice=><button className="soft-btn" key={choice} onClick={()=>{const cpu=["Pierre","Feuille","Ciseaux"][Math.floor(Math.random()*3)];const won=(choice==="Pierre"&&cpu==="Ciseaux")||(choice==="Feuille"&&cpu==="Pierre")||(choice==="Ciseaux"&&cpu==="Feuille");const draw=choice===cpu;if(won)setRpsWins(v=>v+1);else if(draw)setRpsDraws(v=>v+1);else setRpsLosses(v=>v+1);setRps("Vous : "+choice+" · Noxyra : "+cpu+" — "+(draw?"Égalité":won?"Manche gagnée !":"Manche perdue."));}}>{choice}</button>)}</div></section>
      <section className="card"><h2 style={{fontSize:15}}>Nombre mystère</h2><label className="editor-label">Difficulté<select className="field" value={guessDifficulty} onChange={e=>{const level=e.target.value as "facile"|"moyen"|"difficile";const limit=level==="facile"?10:level==="moyen"?50:100;setGuessDifficulty(level);setGuessTarget(Math.floor(Math.random()*limit)+1);setGuess("");setGuessCount(0);setGuessHint("Trouvez un nombre entre 1 et "+limit+".");}}><option value="facile">Facile · 1 à 10</option><option value="moyen">Moyen · 1 à 50</option><option value="difficile">Difficile · 1 à 100</option></select></label><p className="muted" style={{fontSize:11}}>Trouvez un nombre entre 1 et {guessLimit}.</p><input className="field" type="number" min="1" max={guessLimit} value={guess} onChange={e=>setGuess(e.target.value)} placeholder="Votre proposition"/><p className="muted" style={{fontSize:11}}>{guessHint}</p><div className="form-row"><button className="primary" onClick={checkGuess}>Vérifier</button><button className="soft-btn" onClick={()=>{setGuessTarget(Math.floor(Math.random()*guessLimit)+1);setGuess("");setGuessCount(0);setGuessHint("Nouvelle partie : trouvez un nombre entre 1 et "+guessLimit+".");}}>Rejouer</button></div></section>
      <section className="card"><h2 style={{fontSize:15}}>🧠 Calculs</h2><label className="editor-label">Opération<select className="field" value={mathOperation} onChange={e=>{const value=e.target.value as typeof mathOperation;setMathOperation(value);setMathFeedback("");nextMathQuestion(value,mathLevel);}}><option value="aléatoire">Toutes les opérations</option><option value="+">Addition</option><option value="-">Soustraction</option><option value="×">Multiplication</option><option value="÷">Division (résultats entiers)</option></select></label><label className="editor-label">Niveau<select className="field" value={mathLevel} onChange={e=>{const value=Number(e.target.value);setMathLevel(value);setMathFeedback("");nextMathQuestion(mathOperation,value);}}><option value={1}>Niveau 1</option><option value={2}>Niveau 2</option><option value={3}>Niveau 3</option><option value={4}>Niveau 4</option><option value={5}>Niveau 5</option></select></label><div className="stat-value" style={{fontSize:25}}>{mathA} {mathCurrentOperation} {mathB} = ?</div><form onSubmit={e=>{e.preventDefault();checkMath();}}><input className="field" type="number" value={mathAnswer} onChange={e=>setMathAnswer(e.target.value)} placeholder="Votre réponse"/><button className="primary" type="submit" style={{marginTop:8}}>Valider</button></form><p className="muted" style={{fontSize:11}}>Bonnes réponses : {mathScore} · Série : {mathStreak}</p>{mathFeedback&&<p className="tag">{mathFeedback}</p>}</section>
      <section className="card"><div className="section-head"><div><h2 style={{fontSize:15}}>🎓 Quiz de culture générale</h2><p className="muted" style={{fontSize:11}}>5 questions par partie, avec trois niveaux.</p></div><span className="tag">Score : {quizScore}/{quizIndex+(quizChoice!==null?1:0)}</span></div><label className="editor-label">Difficulté<select className="field" value={quizDifficulty} onChange={e=>{setQuizDifficulty(e.target.value as typeof quizDifficulty);setQuizIndex(0);setQuizScore(0);setQuizChoice(null);setQuizDone(false);}}><option value="facile">Facile</option><option value="moyen">Moyen</option><option value="difficile">Difficile</option></select></label>{quizDone?<><p className="stat-value">Résultat : {quizScore} / {quizQuestions.length}</p><p className="muted">{quizScore===quizQuestions.length?"Parfait, sans faute !":quizScore>=3?"Bien joué !":"Continuez à vous entraîner."}</p><button className="primary" onClick={()=>{setQuizIndex(0);setQuizScore(0);setQuizChoice(null);setQuizDone(false);}}>Recommencer</button></>:<><p className="muted" style={{fontSize:11}}>Question {quizIndex+1} sur {quizQuestions.length}</p><h3 style={{fontSize:16,lineHeight:1.5}}>{quizQuestions[quizIndex].q}</h3><div style={{display:"grid",gap:8}}>{quizQuestions[quizIndex].a.map((answer,index)=><button key={answer} className={quizChoice===index?"primary":"soft-btn"} disabled={quizChoice!==null} onClick={()=>answerQuiz(index)} style={{justifyContent:"flex-start",textAlign:"left"}}>{answer}{quizChoice!==null&&index===quizQuestions[quizIndex].c?" ✓":""}</button>)}</div>{quizChoice!==null&&<div className="form-row" style={{marginTop:10}}><span className="tag">{quizChoice===quizQuestions[quizIndex].c?"Bonne réponse !":"La bonne réponse était : "+quizQuestions[quizIndex].a[quizQuestions[quizIndex].c]}</span><button className="primary" onClick={nextQuiz}>{quizIndex+1===quizQuestions.length?"Voir le résultat":"Question suivante"}</button></div>}</>}</section>
    </div>
  </>;
}

type HealthEntry={id:number;date:string;category:string;value:string;detail:string};
const healthCategories=["Activité","Pas","Sommeil","Hydratation","Fréquence cardiaque","Humeur","Distance","Respiration"];

const recipes=[
  {name:"Bol de yaourt, avoine et fruits",time:"5 min",items:"Yaourt nature, flocons d’avoine, banane ou fruits rouges, quelques noix.",how:"Mélangez le yaourt et l’avoine, ajoutez les fruits coupés et les noix."},
  {name:"Omelette aux légumes",time:"12 min",items:"Œufs, épinards, tomate, champignons, pain complet.",how:"Faites revenir les légumes, ajoutez les œufs battus et accompagnez de pain."},
  {name:"Bowl de lentilles",time:"20 min",items:"Lentilles cuites, carotte, concombre, tomate, feta ou tofu, huile d’olive.",how:"Assemblez les ingrédients et assaisonnez avec citron et huile d’olive."},
  {name:"Wrap poulet et crudités",time:"15 min",items:"Galette complète, poulet ou pois chiches, salade, concombre, yaourt citronné.",how:"Garnissez la galette, ajoutez la sauce au yaourt et roulez."},
  {name:"Saumon, riz et légumes",time:"25 min",items:"Saumon ou tofu, riz, brocoli, citron, herbes.",how:"Cuisez le riz, faites cuire le saumon et servez avec les légumes."}
];

const exercises=[
  {name:"Squat au poids du corps",muscles:["Quadriceps","Fessiers","Ischio-jambiers"],how:"Pieds à largeur d’épaules, descendez en poussant les hanches vers l’arrière, puis remontez sans précipitation.",level:"Débutant"},
  {name:"Pompes adaptées",muscles:["Pectoraux","Triceps","Épaules","Gainage"],how:"Placez les mains un peu plus larges que les épaules. Gardez le corps aligné ; commencez contre un mur ou sur les genoux si besoin.",level:"Débutant à intermédiaire"},
  {name:"Planche",muscles:["Abdominaux","Dos","Épaules"],how:"Appuyez-vous sur les avant-bras et les pointes de pieds, gardez le bassin stable et respirez normalement.",level:"Débutant"},
  {name:"Fentes arrière",muscles:["Quadriceps","Fessiers","Mollets"],how:"Faites un pas vers l’arrière, fléchissez doucement les deux genoux, puis revenez en position debout. Alternez les jambes.",level:"Intermédiaire"},
  {name:"Pont fessier",muscles:["Fessiers","Ischio-jambiers","Tronc"],how:"Allongé sur le dos, pieds au sol, soulevez le bassin en contractant les fessiers puis redescendez lentement.",level:"Débutant"},
  {name:"Bird-dog",muscles:["Dos","Abdominaux","Fessiers"],how:"À quatre pattes, tendez le bras et la jambe opposés sans faire tourner le bassin, puis changez de côté.",level:"Débutant"}
];

export function HealthActivityModule() {
  const [entries,setEntries]=useState<HealthEntry[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [category,setCategory]=useState("Activité");
  const [value,setValue]=useState("");
  const [detail,setDetail]=useState("");
  const [date,setDate]=useState(new Date().toISOString().slice(0,10));
  const [tab]=useState<"journal">("journal");
  const [notice,setNotice]=useState("");
  useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem("noxyra-health-log-v1")||"[]");if(Array.isArray(saved))setEntries(saved.filter((x):x is HealthEntry=>x&&typeof x.id==="number"&&typeof x.date==="string"&&typeof x.category==="string"&&typeof x.value==="string"&&typeof x.detail==="string"));}catch{}setLoaded(true);},[]);
  useEffect(()=>{if(loaded)localStorage.setItem("noxyra-health-log-v1",JSON.stringify(entries));},[entries,loaded]);
  const addEntry=()=>{if(!value.trim())return;setEntries(old=>[{id:Date.now(),date,category,value:value.trim(),detail:detail.trim()},...old].slice(0,1000));setValue("");setDetail("");setNotice("Donnée enregistrée sur cet appareil.");};
  const todayEntries=entries.filter(item=>item.date===new Date().toISOString().slice(0,10));
  const metric=(type:string)=>todayEntries.filter(item=>item.category===type).length;
  const exportLog=()=>{
    const blob=new Blob([JSON.stringify(entries,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="noxyra-sante-activite.json";anchor.click();URL.revokeObjectURL(url);
  };
  const importLog=(file?:File)=>{
    if(!file)return;const reader=new FileReader();
    reader.onload=()=>{try{const parsed=JSON.parse(String(reader.result||""));if(!Array.isArray(parsed))throw new Error();const valid=parsed.filter((x):x is HealthEntry=>x&&typeof x.date==="string"&&typeof x.category==="string"&&typeof x.value==="string").map((x,index)=>({...x,id:typeof x.id==="number"?x.id:Date.now()+index,detail:typeof x.detail==="string"?x.detail:""}));setEntries(old=>[...valid,...old].slice(0,1000));setNotice(valid.length+" donnée(s) importée(s).");}catch{setNotice("Fichier JSON non reconnu. Utilisez une sauvegarde Noxyra compatible.");}};
    reader.readAsText(file);
  };
  return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Santé & activité</h1><p className="module-sub">Suivez vos activités, votre sommeil, votre hydratation et vos habitudes de bien-être.</p></div><HeartPulse size={28}/></div>
    <div className="notice" style={{maxWidth:900}}>Votre journal personnel pour suivre vos activités, votre sommeil, votre hydratation et vos habitudes.</div>
    {tab==="journal"&&<>
      <div className="grid stats"><div className="card"><div className="stat-top">Données aujourd’hui</div><div className="stat-value">{todayEntries.length}</div></div><div className="card"><div className="stat-top">Activités</div><div className="stat-value">{metric("Activité")}</div></div><div className="card"><div className="stat-top">Sommeil noté</div><div className="stat-value">{metric("Sommeil")}</div></div><div className="card"><div className="stat-top">Hydratation notée</div><div className="stat-value">{metric("Hydratation")}</div></div></div>
      <div className="card" style={{maxWidth:900,marginTop:14}}>
        <h2 style={{fontSize:16,marginTop:0}}>Ajouter une donnée</h2>
        <div className="grid dashboard-grid"><div><label className="editor-label">Type de donnée</label><select className="field" value={category} onChange={event=>setCategory(event.target.value)}>{healthCategories.map(item=><option key={item}>{item}</option>)}</select></div><div><label className="editor-label">Valeur</label><input className="field" value={value} onChange={event=>setValue(event.target.value)} placeholder={category==="Activité"?"Ex. Vélo · 45 minutes":category==="Sommeil"?"Ex. 8 h 15":category==="Hydratation"?"Ex. 5 verres":"Saisissez une valeur"}/></div><div><label className="editor-label">Date</label><input className="field" type="date" value={date} onChange={event=>setDate(event.target.value)}/></div></div>
        <label className="editor-label" style={{marginTop:10}}>Détails complémentaires</label><textarea className="field" rows={2} value={detail} onChange={event=>setDetail(event.target.value)} placeholder="Durée, distance, ressenti, intensité, notes…"/>
        <div className="form-row" style={{marginTop:12}}><button className="primary" onClick={addEntry} disabled={!value.trim()}><Plus size={14}/> Enregistrer</button><button className="soft-btn" onClick={exportLog}><Download size={14}/> Exporter mes données</button><label className="soft-btn" style={{cursor:"pointer"}}>Importer une sauvegarde<input hidden type="file" accept=".json,application/json" onChange={event=>importLog(event.target.files?.[0])}/></label></div>
        {notice&&<p className="muted" style={{fontSize:11}}>{notice}</p>}
      </div>
      <div className="card" style={{maxWidth:900,marginTop:14}}><div className="section-head"><h2 style={{fontSize:16,margin:0}}>Historique personnel</h2><span className="tag">{entries.length} donnée(s)</span></div>
        {entries.length?entries.map(item=><div className="list-row" key={item.id}><div style={{flex:1}}><strong style={{fontSize:12}}>{item.category} · {item.value}</strong><div className="muted" style={{fontSize:10}}>{new Date(item.date+"T12:00:00").toLocaleDateString("fr-FR")}{item.detail?" · "+item.detail:""}</div></div><button className="tiny-btn" aria-label="Supprimer cette donnée" onClick={()=>setEntries(old=>old.filter(x=>x.id!==item.id))}><Trash2 size={13}/></button></div>):<div className="empty">Ajoutez vos premières données pour commencer votre journal.</div>}
      </div>
    </>}
    <div className="item-card" style={{marginTop:14,maxWidth:900}}><strong style={{fontSize:12}}>Bien-être avant tout</strong><p className="muted" style={{fontSize:11,lineHeight:1.7,marginBottom:0}}>Ces outils servent au suivi personnel et à l’information générale, pas au diagnostic. Privilégiez des repas réguliers et variés, de l’eau, du sommeil et une activité qui vous plaît. Noxyra ne propose pas de régime restrictif ni d’objectif de perte de poids automatique ; toute question de poids ou de santé mérite un échange avec un professionnel de santé.</p></div>
  </>;
}


const worldClockOptions=[["Paris","Europe/Paris"],["Londres","Europe/London"],["New York","America/New_York"],["Los Angeles","America/Los_Angeles"],["Montréal","America/Toronto"],["São Paulo","America/Sao_Paulo"],["Reykjavik","Atlantic/Reykjavik"],["Dubaï","Asia/Dubai"],["Mumbai","Asia/Kolkata"],["Bangkok","Asia/Bangkok"],["Singapour","Asia/Singapore"],["Tokyo","Asia/Tokyo"],["Séoul","Asia/Seoul"],["Pékin","Asia/Shanghai"],["Sydney","Australia/Sydney"],["Auckland","Pacific/Auckland"]] as const;
export function WorldClockModule(){
 const [selected,setSelected]=useState("Asia/Tokyo");const [customCity,setCustomCity]=useState("");const [cities,setCities]=useState<string[]>(["Europe/Paris","Europe/London","America/New_York","Asia/Tokyo","Australia/Sydney"]);const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000);return()=>window.clearInterval(timer);},[]);
 const add=()=>{if(!cities.includes(selected))setCities(old=>[...old,selected]);};
 const addCustomCity=async()=>{if(!customCity.trim())return;try{const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(customCity)+"&count=1&language=fr&format=json");const d=await r.json();const p=d.results?.[0];if(!p?.timezone)throw new Error("Ville introuvable.");const entry=String(p.name)+"|"+String(p.timezone);setCities(old=>old.includes(entry)?old:[...old,entry]);setCustomCity("");}catch{alert("Ville introuvable. Essayez avec un nom plus précis.");}};
 return <><h1 className="module-title">Horloge mondiale</h1><p className="module-sub">Affichez l’heure locale de plusieurs villes partout dans le monde, en temps réel.</p><div className="card" style={{maxWidth:1050}}><div className="form-row"><select className="field" value={selected} onChange={e=>setSelected(e.target.value)}>{worldClockOptions.map(([city,zone])=><option key={zone} value={zone}>{city} · {zone}</option>)}</select><button className="primary" onClick={add} disabled={cities.includes(selected)}>Ajouter cette ville</button></div><div className="form-row"><input className="field" value={customCity} onChange={e=>setCustomCity(e.target.value)} onKeyDown={e=>e.key==="Enter"&&void addCustomCity()} placeholder="Ou recherchez n’importe quelle ville du monde…"/><button className="soft-btn" onClick={()=>void addCustomCity()} disabled={!customCity.trim()}>Rechercher et ajouter</button></div><div className="grid" style={{gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:12,marginTop:16}}>{cities.map(zone=>{const [customName,customZone]=zone.includes("|")?zone.split("|"):[worldClockOptions.find(x=>x[1]===zone)?.[0]||zone,zone];const city=customName;const time=new Intl.DateTimeFormat("fr-FR",{timeZone:customZone,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(now);const date=new Intl.DateTimeFormat("fr-FR",{timeZone:customZone,weekday:"long",day:"numeric",month:"long"}).format(now);const offset=new Intl.DateTimeFormat("fr-FR",{timeZone:customZone,timeZoneName:"short"}).formatToParts(now).find(x=>x.type==="timeZoneName")?.value||"";return <div className="item-card" key={zone} style={{padding:17}}><div className="section-head"><strong>{city}</strong><button className="tiny-btn" onClick={()=>setCities(old=>old.filter(x=>x!==zone))} aria-label={"Retirer "+city}>×</button></div><div className="stat-value" style={{fontSize:31,letterSpacing:1}}>{time}</div><div className="muted" style={{fontSize:11,textTransform:"capitalize"}}>{date}</div><span className="tag" style={{display:"inline-block",marginTop:10}}>{offset} · {zone}</span></div>;})}</div><p className="muted" style={{fontSize:10,marginTop:12}}>Les fuseaux horaires et changements d’heure sont calculés par le navigateur à partir de la base IANA.</p></div></>;
}
