"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Peer } from "peerjs";
import type { DataConnection, MediaConnection } from "peerjs";
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Copy, MessageCircle, UserPlus, Wifi, WifiOff } from "lucide-react";

type Contact={id:number;name:string;peerId:string};
type ChatMessage={id:string;text:string;from:"me"|"them";date:string;peer:string};

export default function CommunicationsModule({name}:{name:string}){
  const [peer,setPeer]=useState<Peer|null>(null);
  const [myPeerId,setMyPeerId]=useState("");
  const [targetId,setTargetId]=useState("");
  const [contactName,setContactName]=useState("");
  const [contacts,setContacts]=useState<Contact[]>([]);
  const [connection,setConnection]=useState<DataConnection|null>(null);
  const [status,setStatus]=useState("Connexion au service de mise en relation…");
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const [draft,setDraft]=useState("");
  const [incomingCall,setIncomingCall]=useState<MediaConnection|null>(null);
  const [activeCall,setActiveCall]=useState<MediaConnection|null>(null);
  const [localStream,setLocalStream]=useState<MediaStream|null>(null);
  const [remoteStream,setRemoteStream]=useState<MediaStream|null>(null);
  const [callMode,setCallMode]=useState<"audio"|"video">("video");
  const [callStatus,setCallStatus]=useState("");
  const [muted,setMuted]=useState(false);
  const [cameraOff,setCameraOff]=useState(false);
  const remoteVideo=useRef<HTMLVideoElement>(null);
  const localVideo=useRef<HTMLVideoElement>(null);
  const localStreamRef=useRef<MediaStream|null>(null);

  useEffect(()=>{
    try{setContacts(JSON.parse(localStorage.getItem("noxyra-p2p-contacts")||"[]"));setMessages(JSON.parse(localStorage.getItem("noxyra-p2p-messages")||"[]"));}catch{}
  },[]);
  useEffect(()=>{localStorage.setItem("noxyra-p2p-contacts",JSON.stringify(contacts));},[contacts]);
  useEffect(()=>{localStorage.setItem("noxyra-p2p-messages",JSON.stringify(messages.slice(-300)));},[messages]);
  useEffect(()=>{if(remoteVideo.current)remoteVideo.current.srcObject=remoteStream;},[remoteStream]);
  useEffect(()=>{if(localVideo.current)localVideo.current.srcObject=localStream;},[localStream]);

  const bindConnection=useCallback((conn:DataConnection)=>{
    setConnection(conn);
    conn.on("open",()=>setStatus("Connecté à "+conn.peer));
    conn.on("data",(raw)=>{
      const data=raw as {type?:string;text?:string;id?:string;date?:string};
      const receivedText=typeof data?.text==="string"?data.text:null;
      if(!data||data.type!=="chat"||receivedText===null)return;
      setMessages(old=>[...old,{id:data.id||String(Date.now()),text:receivedText,from:"them",date:data.date||new Date().toLocaleTimeString("fr-FR"),peer:conn.peer}]);
    });
    conn.on("close",()=>{setConnection(null);setStatus("Conversation déconnectée.");});
    conn.on("error",()=>setStatus("La connexion de messagerie a rencontré une erreur."));
  },[]);

  useEffect(()=>{
    if(name!=="Amis & appels"&&name!=="Messagerie"&&name!=="Communication")return;
    const instance=new Peer();
    setPeer(instance);
    instance.on("open",id=>{setMyPeerId(id);setStatus("Prêt : votre identifiant est actif.");});
    instance.on("connection",conn=>{bindConnection(conn);});
    instance.on("call",call=>{setIncomingCall(call);setCallStatus("Appel entrant de "+call.peer);});
    instance.on("error",err=>setStatus("Connexion indisponible : "+err.message));
    instance.on("disconnected",()=>setStatus("Connexion au service interrompue. Reconnexion…"));
    return ()=>{
      instance.destroy();
      setPeer(null);
      setConnection(null);
      localStreamRef.current?.getTracks().forEach(track=>track.stop());
    };
  },[name,bindConnection]);

  const connectFriend=()=>{
    const id=targetId.trim();
    if(!id||!peer||peer.destroyed){setStatus("Votre identifiant n’est pas encore prêt.");return;}
    if(id===myPeerId){setStatus("Vous ne pouvez pas vous connecter à votre propre identifiant.");return;}
    const conn=peer.connect(id,{reliable:true});
    bindConnection(conn);
    setStatus("Connexion à "+id+"…");
  };
  const addContact=()=>{
    const id=targetId.trim();const label=contactName.trim()||id.slice(0,14);
    if(!id)return;
    if(contacts.some(c=>c.peerId===id)){setStatus("Cet identifiant est déjà dans vos contacts.");return;}
    setContacts(old=>[{id:Date.now(),name:label,peerId:id},...old]);
    setContactName("");
  };
  const sendMessage=()=>{
    const value=draft.trim();
    if(!value||!connection?.open)return;
    const date=new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
    const id=String(Date.now());
    connection.send({type:"chat",id,text:value,date});
    setMessages(old=>[...old,{id,text:value,from:"me",date,peer:connection.peer}]);
    setDraft("");
  };
  const startCall=async(mode:"audio"|"video")=>{
    if(!peer||!targetId.trim()){setStatus("Saisissez l’identifiant de votre contact avant l’appel.");return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==="video"});
      localStreamRef.current=stream;setLocalStream(stream);setCallMode(mode);setMuted(false);setCameraOff(false);
      const call=peer.call(targetId.trim(),stream);
      setActiveCall(call);setCallStatus(mode==="video"?"Appel vidéo en cours…":"Appel vocal en cours…");
      call.on("stream",remote=>{setRemoteStream(remote);setCallStatus("Appel connecté.");});
      call.on("close",()=>{setCallStatus("Appel terminé.");setRemoteStream(null);setActiveCall(null);});
      call.on("error",()=>setCallStatus("Impossible d’établir l’appel."));
    }catch{setStatus("Autorisez le microphone"+(mode==="video"?" et la caméra":"")+" dans votre navigateur pour appeler.");}
  };
  const answerCall=async(mode:"audio"|"video")=>{
    if(!incomingCall)return;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==="video"});
      localStreamRef.current=stream;setLocalStream(stream);setCallMode(mode);incomingCall.answer(stream);setActiveCall(incomingCall);setIncomingCall(null);
      incomingCall.on("stream",remote=>{setRemoteStream(remote);setCallStatus("Appel connecté.");});
      incomingCall.on("close",()=>{setCallStatus("Appel terminé.");setRemoteStream(null);setActiveCall(null);});
      incomingCall.on("error",()=>setCallStatus("L’appel a rencontré une erreur."));
    }catch{setStatus("Autorisez le microphone"+(mode==="video"?" et la caméra":"")+" pour répondre.");}
  };
  const hangup=()=>{
    activeCall?.close();incomingCall?.close();localStream?.getTracks().forEach(track=>track.stop());
    setActiveCall(null);setIncomingCall(null);localStreamRef.current=null;setLocalStream(null);setRemoteStream(null);setCallStatus("Appel terminé.");
  };
  const toggleMic=()=>{const next=!muted;localStream?.getAudioTracks().forEach(track=>track.enabled=!next);setMuted(next);};
  const toggleCamera=()=>{const next=!cameraOff;localStream?.getVideoTracks().forEach(track=>track.enabled=!next);setCameraOff(next);};
  const copyId=async()=>{try{await navigator.clipboard.writeText(myPeerId);setStatus("Identifiant copié.");}catch{setStatus("Impossible de copier l’identifiant.");}};

  return <>{<><h1 className="module-title">{name}</h1><p className="module-sub">Ajoutez vos contacts avec leur identifiant, échangez en direct et lancez des appels audio ou vidéo.</p></>}
    <div className="notice" style={{marginBottom:14,display:"flex",alignItems:"center",gap:8}}><Wifi size={15}/><span>{status}</span></div>
    <div className="grid dashboard-grid" style={{gridTemplateColumns:"minmax(250px,320px) minmax(0,1fr)",alignItems:"start"}}>
      <section className="card">
        <div className="section-head"><h2 style={{fontSize:15}}>Mon identifiant Noxyra</h2><span className="tag green">En ligne</span></div>
        <div className="item-card"><div className="muted" style={{fontSize:10}}>PARTAGEZ CET IDENTIFIANT AVEC VOTRE CONTACT</div><div style={{fontWeight:800,fontSize:15,overflowWrap:"anywhere",margin:"8px 0"}}>{myPeerId||"Connexion…"}</div><button className="soft-btn" onClick={copyId} disabled={!myPeerId}><Copy size={13}/> Copier mon identifiant</button></div>
        <h2 style={{fontSize:14,marginTop:20}}>Ajouter / rejoindre un contact</h2>
        <input className="field" placeholder="Nom du contact (facultatif)" value={contactName} onChange={e=>setContactName(e.target.value)} style={{marginBottom:8}}/>
        <input className="field" placeholder="Identifiant Noxyra de votre ami" value={targetId} onChange={e=>setTargetId(e.target.value)}/>
        <div className="form-row" style={{marginTop:9}}><button className="primary" onClick={addContact}><UserPlus size={14}/> Enregistrer</button><button className="soft-btn" onClick={connectFriend}>Se connecter</button></div>
        <div className="section-head" style={{marginTop:22}}><h2 style={{fontSize:14}}>Mes contacts</h2><span className="tag">{contacts.length}</span></div>
        {contacts.map(contact=><div className="list-row" key={contact.id}><button onClick={()=>{setTargetId(contact.peerId);setContactName(contact.name);}} style={{flex:1,textAlign:"left",background:"none",border:0,color:"inherit",padding:4}}><strong style={{display:"block",fontSize:12}}>{contact.name}</strong><span className="muted" style={{fontSize:10}}>{contact.peerId}</span></button><button className="tiny-btn" onClick={()=>{const next=window.prompt("Nouveau nom pour ce contact :",contact.name);if(next?.trim())setContacts(old=>old.map(c=>c.id===contact.id?{...c,name:next.trim()}:c));}}>Renommer</button><button className="tiny-btn" onClick={()=>setContacts(old=>old.filter(c=>c.id!==contact.id))}>Retirer</button></div>)}
        {!contacts.length&&<p className="empty">Enregistrez l’identifiant d’un ami pour le retrouver plus facilement.</p>}
      </section>
      <section className="card">
        <div className="section-head"><div><div className="eyebrow">MESSAGERIE PRIVÉE</div><h2 style={{fontSize:16,marginTop:5}}>{connection?.open?"Conversation connectée":targetId?"Prêt à contacter "+targetId:"Aucune conversation"}</h2></div><span className={connection?.open?"tag green":"tag orange"}>{connection?.open?"En direct":"Hors connexion"}</span></div>
        <div style={{height:260,overflowY:"auto",display:"flex",flexDirection:"column",gap:8,padding:"8px 0"}}>
          {messages.filter(msg=>msg.peer===targetId.trim()).map(msg=><div key={msg.id} style={{alignSelf:msg.from==="me"?"flex-end":"flex-start",maxWidth:"85%",background:msg.from==="me"?"#40376f":"#202331",borderRadius:13,padding:"9px 12px"}}><p style={{margin:0,fontSize:13,whiteSpace:"pre-wrap"}}>{msg.text}</p><div style={{fontSize:9,color:"#b6b4c8",marginTop:5,textAlign:"right"}}>{msg.date}</div></div>)}
          {!messages.some(msg=>msg.peer===targetId.trim())&&<div className="empty">Connectez-vous à un ami pour commencer à discuter.</div>}
        </div>
        <div className="form-row"><input className="field" placeholder="Écrire un message…" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendMessage()} disabled={!connection?.open}/><button className="primary" onClick={sendMessage} disabled={!connection?.open||!draft.trim()}>Envoyer</button></div>
        <div className="section-head" style={{marginTop:22}}><h2 style={{fontSize:14}}>Appels</h2><span className="muted" style={{fontSize:11}}>Audio et vidéo</span></div>
        {incomingCall&&<div className="notice" style={{marginBottom:12}}><strong>Appel entrant de {incomingCall.peer}</strong><div className="form-row" style={{marginTop:9}}><button className="primary" onClick={()=>answerCall("audio")}><Phone size={14}/> Répondre en audio</button><button className="primary" onClick={()=>answerCall("video")}><Video size={14}/> Répondre en vidéo</button><button className="soft-btn" onClick={()=>{incomingCall.close();setIncomingCall(null);setCallStatus("Appel refusé.");}}>Refuser</button></div></div>}
        <div className="form-row"><button className="primary" onClick={()=>startCall("audio")} disabled={!targetId.trim()||!peer}><Phone size={14}/> Appel vocal</button><button className="primary" onClick={()=>startCall("video")} disabled={!targetId.trim()||!peer}><Video size={14}/> Appel vidéo</button>{activeCall&&<button className="soft-btn" onClick={hangup}><PhoneOff size={14}/> Raccrocher</button>}</div>
        {callStatus&&<p className="muted" style={{fontSize:11,marginTop:8}}>{callStatus}</p>}
        {(activeCall||remoteStream||localStream)&&<div className="grid" style={{gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",marginTop:12}}><div className="item-card"><div className="muted" style={{fontSize:10,marginBottom:6}}>VOTRE CAMÉRA</div><video ref={localVideo} autoPlay muted playsInline style={{width:"100%",minHeight:120,background:"#08090d",borderRadius:10}}/><div className="form-row" style={{marginTop:8}}><button className="soft-btn" onClick={toggleMic}>{muted?<MicOff size={13}/>:<Mic size={13}/>} {muted?"Micro coupé":"Couper le micro"}</button>{callMode==="video"&&<button className="soft-btn" onClick={toggleCamera}>{cameraOff?<VideoOff size={13}/>:<Video size={13}/>} {cameraOff?"Activer caméra":"Couper caméra"}</button>}</div></div><div className="item-card"><div className="muted" style={{fontSize:10,marginBottom:6}}>VOTRE CONTACT</div><video ref={remoteVideo} autoPlay playsInline style={{width:"100%",minHeight:120,background:"#08090d",borderRadius:10}}/></div></div>}
        <p className="muted" style={{fontSize:10,marginTop:12}}>Les deux personnes doivent être connectées à Noxyra en même temps et échanger leurs identifiants. Le navigateur demandera l’accès au micro et à la caméra.</p>
      </section>
    </div>
    <div className="notice" style={{marginTop:14,fontSize:11}}><WifiOff size={13} style={{display:"inline",verticalAlign:"middle"}}/> Connexion directe chiffrée via WebRTC. Le service PeerJS Cloud sert uniquement à mettre les appareils en relation ; il ne fournit pas de comptes Noxyra ni d’historique synchronisé. Certains réseaux peuvent nécessiter un serveur TURN supplémentaire.</div>
  </>;
}
