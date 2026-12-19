"use client";

import { useMemo, useState } from "react";
import { Bike, Bus, Car, ExternalLink, Footprints, MapPin, Route } from "lucide-react";

type ToolKind = "navigation" | "traffic";
type TravelMode = "driving" | "bicycling" | "walking" | "transit";

export default function NavigationTools({ kind }: { kind: ToolKind }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [travelMode, setTravelMode] = useState<TravelMode>("driving");
  const [trafficArea, setTrafficArea] = useState("");

  const directions = useMemo(() => {
    if (!destination.trim()) return "";
    const params = new URLSearchParams({ api: "1", destination: destination.trim(), travelmode: travelMode });
    if (origin.trim()) params.set("origin", origin.trim());
    return "https://www.google.com/maps/dir/?" + params.toString();
  }, [origin, destination, travelMode]);
  const wazeDirections = useMemo(() => destination.trim()
    ? "https://www.waze.com/ul?ll=&navigate=yes&q=" + encodeURIComponent(destination.trim())
    : "", [destination]);
  const trafficSearch = useMemo(() => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(trafficArea.trim() || "circulation routière"), [trafficArea]);

  if (kind === "navigation") return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Navigation</h1><p className="module-sub">Préparez un itinéraire et ouvrez-le dans un service de navigation.</p></div><MapPin size={28}/></div>
    <div className="card" style={{maxWidth:820}}>
      <label className="editor-label">Point de départ</label>
      <input className="field" value={origin} onChange={event=>setOrigin(event.target.value)} placeholder="Adresse ou ville (laisser vide pour la position actuelle)"/>
      <label className="editor-label" style={{marginTop:14}}>Destination</label>
      <input className="field" value={destination} onChange={event=>setDestination(event.target.value)} placeholder="Où souhaitez-vous aller ?"/>
      <label className="editor-label" style={{marginTop:14}}>Mode de déplacement</label>
      <div className="grid quick-grid" style={{marginTop:8}}>
        {([["driving","Voiture",Car],["bicycling","Vélo",Bike],["walking","À pied",Footprints],["transit","Transports",Bus]] as const).map(([value,label,Icon])=>
          <button type="button" key={value} className={travelMode===value?"primary":"soft-btn"} onClick={()=>setTravelMode(value)} style={{justifyContent:"center"}}><Icon size={16}/> {label}</button>
        )}
      </div>
      <div className="form-row" style={{marginTop:18,flexWrap:"wrap"}}>
        <a className="primary" href={directions||undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!directions} onClick={event=>{if(!directions)event.preventDefault();}} style={{opacity:directions?1:.5,pointerEvents:directions?"auto":"none"}}><Route size={15}/> Calculer l’itinéraire</a>
        <a className="soft-btn" href={wazeDirections||undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!wazeDirections} onClick={event=>{if(!wazeDirections)event.preventDefault();}} style={{opacity:wazeDirections?1:.5,pointerEvents:wazeDirections?"auto":"none"}}><ExternalLink size={14}/> Ouvrir dans Waze</a>
      </div>
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Google Maps permet de choisir le départ, l’arrivée et le mode de déplacement. Waze ouvre la destination en voiture. Noxyra prépare le lien : le calcul GPS et le guidage sont assurés par le service choisi.</p>
    </div>
  </>;

  return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Circulation</h1><p className="module-sub">Consultez les cartes de circulation et les conditions routières auprès de services spécialisés.</p></div><Route size={28}/></div>
    <div className="card" style={{maxWidth:820}}>
      <label className="editor-label">Ville, route ou secteur à consulter</label>
      <input className="field" value={trafficArea} onChange={event=>setTrafficArea(event.target.value)} placeholder="Ex. Rouen, A13, Paris…"/>
      <div className="form-row" style={{marginTop:14,flexWrap:"wrap"}}>
        <a className="primary" href="https://www.google.com/maps/@?api=1&map_action=map&layer=traffic" target="_blank" rel="noopener noreferrer"><MapPin size={15}/> Carte du trafic Google Maps</a>
        <a className="soft-btn" href="https://www.waze.com/live-map/" target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> Carte Waze en direct</a>
        <a className="soft-btn" href="https://www.bison-fute.gouv.fr/" target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> Bison Futé</a>
      </div>
      <div className="item-card" style={{marginTop:16}}><strong>Rechercher un secteur</strong><p className="muted" style={{fontSize:12,margin:"6px 0 12px"}}>Ouvrez une recherche cartographique autour du lieu saisi.</p><a className="soft-btn" href={trafficSearch} target="_blank" rel="noopener noreferrer"><MapPin size={14}/> Rechercher {trafficArea.trim()?"« "+trafficArea.trim()+" »":"un secteur"}</a></div>
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Les informations de trafic en direct proviennent de Google Maps, Waze et Bison Futé. Noxyra ne possède pas encore son propre flux de circulation temps réel ; aucun suivi de votre position n’est lancé automatiquement.</p>
    </div>
  </>;
}
