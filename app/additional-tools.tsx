"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, ExternalLink, HeartPulse, Mic, Music2, Newspaper, Plus, RotateCcw, Search, Timer, Trash2, Tv } from "lucide-react";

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
  const [unit,setUnit]=useState<"dbfs"|"percent"|"index">("dbfs");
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
      const samples=new Float32Array(analyser.fftSize);
      streamRef.current=stream;contextRef.current=context;setMeasuring(true);
      timerRef.current=window.setInterval(()=>{
        analyser.getFloatTimeDomainData(samples);
        let sum=0;for(let i=0;i<samples.length;i++)sum+=samples[i]*samples[i];
        const rms=Math.sqrt(sum/samples.length);
        setLevel(20*Math.log10(Math.max(rms,0.000001)));
      },150);
    } catch {setError("Impossible d’accéder au microphone. Vérifiez l’autorisation du navigateur.");}
  };
  return <>
    <h1 className="module-title">Mesureur de son</h1><p className="module-sub">Suivez le niveau sonore capté par le microphone.</p>
    <div className="card" style={{maxWidth:700,textAlign:"center"}}>
      <div className="eyebrow">MESURE DU NIVEAU SONORE</div>
      <label className="editor-label" style={{maxWidth:300,margin:"12px auto 0",textAlign:"left"}}>Unité de mesure<select className="field" value={unit} onChange={event=>setUnit(event.target.value as "dbfs"|"percent"|"index")}><option value="dbfs">Décibels numériques (dBFS)</option><option value="percent">Amplitude du signal (%)</option><option value="index">Indice sonore (0 à 100)</option></select></label>
      <div className="stat-value" style={{fontSize:42,margin:"15px 0"}}>{level===null?"—":unit==="dbfs"?level.toFixed(1)+" dBFS":unit==="percent"?(Math.pow(10,level/20)*100).toFixed(1)+" %":Math.max(0,Math.min(100,(level+60)/60*100)).toFixed(0)+" / 100"}</div>
      <div className="progress" style={{height:12}}><span style={{width:level===null?"0%":Math.max(0,Math.min(100,(level+60)/60*100))+"%"}}/></div>
      <button className="primary" style={{marginTop:16}} onClick={measuring?stop:start}><Mic size={15}/>{measuring?"Arrêter la mesure":"Démarrer la mesure"}</button>
      {error&&<p role="alert" style={{color:"#ef7777",fontSize:12}}>{error}</p>}
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Le dBFS mesure le niveau numérique du microphone. Les modes pourcentage et indice sont des conversions relatives du signal, pas des décibels acoustiques dB SPL calibrés. La précision dépend du microphone ; cet outil ne remplace pas un sonomètre certifié.</p>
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
  "Espace":{title:"Espace & astronomie",url:"https://news.google.com/rss/search?q=espace%20OR%20astronomie%20OR%20NASA&hl=fr&gl=FR&ceid=FR:fr"}
};
export function NewsModule({section}:{section:"France"|"Monde"|"Sport"|"Technologie"|"Sciences"|"Économie"|"Politique"|"Culture"|"Environnement"|"Santé"|"Espace"}) {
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
        const response=await fetch("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent(feed.url));
        if(!response.ok)throw new Error("Le service d’actualités ne répond pas.");
        const data=await response.json();
        if(data.status!=="ok"||!Array.isArray(data.items))throw new Error("Le flux d’actualités est indisponible.");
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
          <a className="news-image-link" href={item.link} target="_blank" rel="noopener noreferrer" aria-label={"Lire : "+item.title}>
            <img className="news-image" src={item.thumbnail||"https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=900&q=80"} alt="" loading="lazy" onError={event=>{event.currentTarget.style.visibility="hidden";}}/>
          </a>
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

export function TVGuideModule() {
  const [channel,setChannel]=useState("Toutes les chaînes");
  const channels=["Toutes les chaînes","TF1","France 2","France 3","France 5","M6","Arte","C8","W9","TMC","TFX","NRJ12","BFMTV","CNews","LCP","Gulli","Canal+"];
  const query=channel==="Toutes les chaînes"?"programme TV ce soir": "programme TV "+channel;
  const teleloisirs="https://www.programme-tv.net/recherche/?q="+encodeURIComponent(query);
  return <>
    <h1 className="module-title">Programme TV</h1><p className="module-sub">Retrouvez les programmes et les horaires des chaînes françaises.</p>
    <div className="card" style={{maxWidth:850}}>
      <label className="editor-label">Chaîne</label><select className="field" value={channel} onChange={event=>setChannel(event.target.value)}>{channels.map(item=><option key={item}>{item}</option>)}</select>
      <div className="grid quick-grid" style={{marginTop:14}}>
        <a className="quick-card" href={teleloisirs} target="_blank" rel="noopener noreferrer"><Tv size={21}/><strong>Télé-Loisirs</strong><span className="muted" style={{fontSize:11}}>Programmes et horaires par chaîne</span><span className="tag">Rechercher</span></a>
        <a className="quick-card" href="https://www.programme-tv.net/" target="_blank" rel="noopener noreferrer"><Tv size={21}/><strong>Programme TV</strong><span className="muted" style={{fontSize:11}}>Guide TV complet</span><span className="tag">Ouvrir</span></a>
      </div>
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Les horaires sont consultés auprès des guides externes. Un vrai guide TV entièrement intégré nécessite un fournisseur EPG autorisant l’utilisation et la redistribution de ses données ; Noxyra n’affiche pas de faux horaires.</p>
    </div>
  </>;
}

export function MiniGamesModule() {
  const values=["🍎","🚀","🎾","🌟","🎧","🚲","🍎","🚀","🎾","🌟","🎧","🚲"];
  const [cards,setCards]=useState(values);
  const [open,setOpen]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [moves,setMoves]=useState(0);
  const [reactionPhase,setReactionPhase]=useState<"idle"|"waiting"|"ready"|"done">("idle");
  const [reaction,setReaction]=useState<number|null>(null);
  const reactionTimer=useRef<number|null>(null);
  const shuffle=()=>{setCards([...values].sort(()=>Math.random()-.5));setOpen([]);setMatched([]);setMoves(0);};
  const flip=(index:number)=>{
    if(open.length>=2||open.includes(index)||matched.includes(index))return;
    const next=[...open,index];setOpen(next);
    if(next.length===2){
      setMoves(old=>old+1);
      if(cards[next[0]]===cards[next[1]]){setMatched(old=>[...old,...next]);setOpen([]);}
      else window.setTimeout(()=>setOpen([]),750);
    }
  };
  useEffect(()=>()=>{if(reactionTimer.current!==null)window.clearTimeout(reactionTimer.current);},[]);
  const startReaction=()=>{
    if(reactionTimer.current!==null)window.clearTimeout(reactionTimer.current);
    setReaction(null);setReactionPhase("waiting");
    reactionTimer.current=window.setTimeout(()=>setReactionPhase("ready"),1200+Math.random()*2800);
  };
  const tapReaction=()=>{
    if(reactionPhase==="waiting"){if(reactionTimer.current!==null)window.clearTimeout(reactionTimer.current);setReactionPhase("done");setReaction(-1);}
    else if(reactionPhase==="ready"){setReaction(Math.round(performance.now()-startTime.current));setReactionPhase("done");}
  };
  const startTime=useRef(0);
  const [dice,setDice]=useState<number|null>(null);
  const [coin,setCoin]=useState("");
  const [rps,setRps]=useState("");
  const [guess,setGuess]=useState("");
  const [guessTarget,setGuessTarget]=useState(()=>Math.floor(Math.random()*10)+1);
  const [guessHint,setGuessHint]=useState("Trouvez un nombre entre 1 et 10.");
  const [clickScore,setClickScore]=useState(0);
  const [mathAnswer,setMathAnswer]=useState("");
  const [mathA,setMathA]=useState(7);
  const [mathB,setMathB]=useState(4);
  const [mathScore,setMathScore]=useState(0);
  const [colorTarget,setColorTarget]=useState("Violet");
  const [colorMessage,setColorMessage]=useState("Choisissez la couleur mystère.");
  const [sequence,setSequence]=useState(0);
  const [wordAnswer,setWordAnswer]=useState("");
  const [wordMessage,setWordMessage]=useState("Remettez les lettres dans l’ordre : TOCKER");
  useEffect(()=>{if(reactionPhase==="ready")startTime.current=performance.now();},[reactionPhase]);
  const checkGuess=()=>{const n=Number(guess);if(!Number.isInteger(n)||n<1||n>10){setGuessHint("Entrez un nombre entier de 1 à 10.");return;}setGuessHint(n===guessTarget?"Bravo, trouvé !":n<guessTarget?"Plus grand !":"Plus petit !");};
  const checkMath=()=>{if(Number(mathAnswer)===mathA+mathB){setMathScore(v=>v+1);setMathA(Math.floor(Math.random()*20)+1);setMathB(Math.floor(Math.random()*20)+1);setMathAnswer("");}else setMathAnswer("");};
  const checkColor=(color:string)=>setColorMessage(color===colorTarget?"Bien joué, bonne couleur !":"Raté, essayez encore.");
  return <>
    <h1 className="module-title">Mini-jeux</h1><p className="module-sub">Quelques jeux rapides pour faire une pause.</p>
    <div className="grid dashboard-grid">
      <section className="card"><div className="section-head"><div><h2 style={{fontSize:16,margin:0}}>Jeu de mémoire</h2><p className="muted" style={{fontSize:11}}>Retrouvez les 6 paires.</p></div><span className="tag">{matched.length/2}/6 paires</span></div>
        <div className="grid" style={{gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8}}>{cards.map((emoji,index)=><button type="button" key={index} onClick={()=>flip(index)} className={matched.includes(index)?"primary":"soft-btn"} style={{minHeight:62,fontSize:25,justifyContent:"center"}}>{open.includes(index)||matched.includes(index)?emoji:"?"}</button>)}</div>
        <div className="form-row" style={{marginTop:12}}><span className="muted" style={{fontSize:11}}>Coups : {moves}</span><button className="soft-btn" onClick={shuffle}><RotateCcw size={13}/> Recommencer</button></div>
        {matched.length===12&&<span className="tag green">Bravo, toutes les paires sont trouvées !</span>}
      </section>
      <section className="card"><div className="section-head"><div><h2 style={{fontSize:16,margin:0}}>Test de réflexes</h2><p className="muted" style={{fontSize:11}}>Appuyez dès que la zone devient verte.</p></div><Timer size={20}/></div>
        <button type="button" onClick={tapReaction} disabled={reactionPhase==="idle"} style={{width:"100%",minHeight:150,borderRadius:14,border:"1px solid var(--line)",background:reactionPhase==="ready"?"#167c59":reactionPhase==="waiting"?"#8a3543":"var(--surface-2, #202333)",color:"white",fontSize:17,fontWeight:800,cursor:reactionPhase==="idle"?"default":"pointer"}}>
          {reactionPhase==="waiting"?"Pas encore…":reactionPhase==="ready"?"MAINTENANT !":reaction===-1?"Trop tôt !":reaction!==null?reaction+" ms":"Appuyez sur Démarrer"}
        </button>
        <button className="primary" style={{marginTop:12}} onClick={startReaction}>Démarrer le test</button>
      </section>
    </div>
    <div className="grid dashboard-grid" style={{marginTop:16}}>
      <section className="card"><h2 style={{fontSize:15}}>🎲 Lancer de dé</h2><div className="stat-value">{dice??"—"}</div><button className="primary" onClick={()=>setDice(Math.floor(Math.random()*6)+1)}>Lancer le dé</button></section>
      <section className="card"><h2 style={{fontSize:15}}>🪙 Pile ou face</h2><div className="stat-value">{coin||"—"}</div><button className="primary" onClick={()=>setCoin(Math.random()<.5?"Pile":"Face")}>Lancer la pièce</button></section>
      <section className="card"><h2 style={{fontSize:15}}>✊ Pierre, feuille, ciseaux</h2><div className="muted" style={{fontSize:12,minHeight:24}}>{rps||"Faites votre choix."}</div><div className="form-row">{["Pierre","Feuille","Ciseaux"].map(choice=><button className="soft-btn" key={choice} onClick={()=>{const cpu=["Pierre","Feuille","Ciseaux"][Math.floor(Math.random()*3)];setRps("Vous : "+choice+" · Noxyra : "+cpu+" — "+(choice===cpu?"Égalité":(choice==="Pierre"&&cpu==="Ciseaux")||(choice==="Feuille"&&cpu==="Pierre")||(choice==="Ciseaux"&&cpu==="Feuille")?"Gagné !":"Perdu !"));}}>{choice}</button>)}</div></section>
      <section className="card"><h2 style={{fontSize:15}}>🔢 Nombre mystère</h2><input className="field" type="number" min="1" max="10" value={guess} onChange={e=>setGuess(e.target.value)} placeholder="1 à 10"/><p className="muted" style={{fontSize:11}}>{guessHint}</p><div className="form-row"><button className="primary" onClick={checkGuess}>Vérifier</button><button className="soft-btn" onClick={()=>{setGuessTarget(Math.floor(Math.random()*10)+1);setGuess("");setGuessHint("Nouvelle partie : trouvez le nombre.");}}>Rejouer</button></div></section>
      <section className="card"><h2 style={{fontSize:15}}>👆 Compteur de clics</h2><div className="stat-value">{clickScore}</div><div className="form-row"><button className="primary" onClick={()=>setClickScore(v=>v+1)}>+1 clic</button><button className="soft-btn" onClick={()=>setClickScore(0)}>Remise à zéro</button></div></section>
      <section className="card"><h2 style={{fontSize:15}}>🧠 Calcul mental</h2><div className="stat-value" style={{fontSize:25}}>{mathA} + {mathB} = ?</div><input className="field" type="number" value={mathAnswer} onChange={e=>setMathAnswer(e.target.value)} placeholder="Votre réponse"/><p className="muted" style={{fontSize:11}}>Bonnes réponses : {mathScore}</p><button className="primary" style={{marginTop:8}} onClick={checkMath}>Valider</button></section>
      <section className="card"><h2 style={{fontSize:15}}>🎨 Couleur mystère</h2><p className="muted" style={{fontSize:12}}>{colorMessage}</p><div className="form-row">{["Violet","Bleu","Vert"].map(color=><button className="soft-btn" key={color} onClick={()=>{checkColor(color);if(color===colorTarget)setColorTarget(["Violet","Bleu","Vert"][Math.floor(Math.random()*3)]);}}>{color}</button>)}</div></section>
      <section className="card"><h2 style={{fontSize:15}}>🔁 Suite logique</h2><div className="stat-value" style={{fontSize:25}}>2 · 4 · 6 · 8 · ?</div><div className="form-row"><button className="primary" onClick={()=>setSequence(v=>v+1)}>10</button><button className="soft-btn" onClick={()=>setSequence(0)}>Recommencer</button></div><p className="muted" style={{fontSize:11}}>{sequence?"Bravo, la suite continue de 2 en 2 !":"Trouvez le prochain nombre."}</p></section>
      <section className="card"><h2 style={{fontSize:15}}>🔤 Mot mélangé</h2><div className="stat-value" style={{fontSize:25}}>T O C K E R</div><input className="field" value={wordAnswer} onChange={e=>setWordAnswer(e.target.value)} placeholder="Quel est le mot ?"/><p className="muted" style={{fontSize:11}}>{wordMessage}</p><button className="primary" style={{marginTop:8}} onClick={()=>setWordMessage(wordAnswer.trim().toUpperCase()==="ROCKET"?"Bravo, c’était ROCKET !":"Indice : un engin qui va dans l’espace.")}>Vérifier</button></section>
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
  const [tab,setTab]=useState<"journal"|"recettes"|"exercices">("journal");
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
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Santé & activité</h1><p className="module-sub">Suivez vos activités et habitudes de bien-être, puis retrouvez recettes équilibrées et exercices.</p></div><HeartPulse size={28}/></div>
    <div className="form-row" style={{flexWrap:"wrap",marginBottom:14}}>
      {([["journal","Mon suivi"],["recettes","Recettes équilibrées"],["exercices","Exercices musculaires"]] as const).map(([id,label])=><button key={id} className={tab===id?"primary":"soft-btn"} onClick={()=>setTab(id)}>{label}</button>)}
    </div>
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
    {tab==="recettes"&&<div className="grid dashboard-grid">{recipes.map((recipe,index)=><article className="card" key={recipe.name}><div className="eyebrow">RECETTE {index+1} · {recipe.time}</div><h2 style={{fontSize:16}}>{recipe.name}</h2><p className="muted" style={{fontSize:12}}><strong>Ingrédients :</strong> {recipe.items}</p><p style={{fontSize:12,lineHeight:1.7}}><strong>Préparation :</strong> {recipe.how}</p><span className="tag green">Repas varié</span></article>)}</div>}
    {tab==="exercices"&&<div className="grid dashboard-grid">{exercises.map((exercise,index)=><article className="card" key={exercise.name}>
      <div className="section-head"><span className="tag">{exercise.level}</span><span className="muted" style={{fontSize:10}}>FICHE {index+1}</span></div><h2 style={{fontSize:16}}>{exercise.name}</h2>
      <div className="item-card" style={{display:"flex",alignItems:"center",gap:14}}>
        <svg viewBox="0 0 90 140" width="72" height="112" role="img" aria-label={"Illustration simplifiée des muscles sollicités : "+exercise.muscles.join(", ")}>
          <circle cx="45" cy="15" r="10" fill="#aeb4c6"/><path d="M31 31 Q45 24 59 31 L64 75 Q45 82 26 75 Z" fill="#596176"/><path d="M31 34 L17 72 L24 76 L37 48 M59 34 L73 72 L66 76 L53 48" fill="none" stroke="#9299ad" strokeWidth="8" strokeLinecap="round"/><path d="M34 75 L30 120 M56 75 L60 120" stroke="#9299ad" strokeWidth="10" strokeLinecap="round"/><path d="M33 42 L57 42" stroke="#ef9a65" strokeWidth="8" strokeLinecap="round"/><path d="M35 64 L55 64" stroke="#ef9a65" strokeWidth="7" strokeLinecap="round"/><path d="M30 90 L36 108 M60 90 L54 108" stroke="#ef9a65" strokeWidth="7" strokeLinecap="round"/>
        </svg>
        <div style={{flex:1}}><strong style={{fontSize:12}}>Muscles travaillés</strong><div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:8}}>{exercise.muscles.map(muscle=><span className="tag green" key={muscle}>{muscle}</span>)}</div></div>
      </div>
      <p className="muted" style={{fontSize:12,lineHeight:1.65}}>{exercise.how}</p>
    </article>)}</div>}
    <div className="item-card" style={{marginTop:14,maxWidth:900}}><strong style={{fontSize:12}}>Bien-être avant tout</strong><p className="muted" style={{fontSize:11,lineHeight:1.7,marginBottom:0}}>Ces outils servent au suivi personnel et à l’information générale, pas au diagnostic. Privilégiez des repas réguliers et variés, de l’eau, du sommeil et une activité qui vous plaît. Noxyra ne propose pas de régime restrictif ni d’objectif de perte de poids automatique ; toute question de poids ou de santé mérite un échange avec un professionnel de santé.</p></div>
  </>;
}
