"use client";

import { useMemo, useState } from "react";
import { Bike, Bus, Car, ExternalLink, Footprints, Globe2, MapPin, Route, Wind } from "lucide-react";

type NavigationKind = "routes" | "earth" | "traffic" | "wind";
type TravelMode = "driving" | "bicycling" | "walking" | "transit";

export default function NavigationTools({ kind }: { kind: NavigationKind }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [travelMode, setTravelMode] = useState<TravelMode>("driving");
  const [windCity, setWindCity] = useState("");
  const [windLoading, setWindLoading] = useState(false);
  const [wind, setWind] = useState<{ city: string; speed: number; direction: number; gust: number; lat: number; lon: number } | null>(null);
  const [message, setMessage] = useState("");

  const googleDirections = useMemo(() => {
    if (!destination.trim()) return "";
    const params = new URLSearchParams({ api: "1", destination: destination.trim(), travelmode: travelMode });
    if (origin.trim()) params.set("origin", origin.trim());
    return "https://www.google.com/maps/dir/?" + params.toString();
  }, [origin, destination, travelMode]);

  const mappyDirections = useMemo(() => {
    if (!destination.trim()) return "";
    const route = origin.trim()
      ? "#/recherche/" + encodeURIComponent(origin.trim()) + "/" + encodeURIComponent(destination.trim()) + "/"
      : "#/vers/" + encodeURIComponent(destination.trim()) + "/";
    return "https://fr.mappy.com/itineraire" + route;
  }, [origin, destination]);

  const openWindy = wind
    ? "https://www.windy.com/?" + wind.lat.toFixed(4) + "," + wind.lon.toFixed(4) + ",6"
    : "https://www.windy.com/";

  const loadWind = async () => {
    const city = windCity.trim();
    if (!city) return;
    setWindLoading(true);
    setMessage("");
    try {
      const geocode = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1&language=fr&format=json");
      if (!geocode.ok) throw new Error("Recherche de ville impossible.");
      const geoData = await geocode.json();
      const place = geoData.results?.[0];
      if (!place) throw new Error("Ville introuvable.");
      const forecast = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude + "&longitude=" + place.longitude + "&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kmh&timezone=auto");
      if (!forecast.ok) throw new Error("Données de vent indisponibles.");
      const data = await forecast.json();
      setWind({
        city: place.name + (place.country ? ", " + place.country : ""),
        speed: Number(data.current.wind_speed_10m),
        direction: Number(data.current.wind_direction_10m),
        gust: Number(data.current.wind_gusts_10m),
        lat: Number(place.latitude),
        lon: Number(place.longitude)
      });
    } catch (error) {
      setWind(null);
      setMessage(error instanceof Error ? error.message : "Impossible de charger le vent.");
    } finally {
      setWindLoading(false);
    }
  };

  if (kind === "routes") return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Itinéraires & distances</h1><p className="module-sub">Préparez vos déplacements à pied, à vélo, en voiture ou en transports.</p></div><Route size={28}/></div>
    <div className="card" style={{maxWidth:850}}>
      <label className="editor-label">Départ</label>
      <input className="field" value={origin} onChange={event=>setOrigin(event.target.value)} placeholder="Adresse ou ville de départ (facultatif)"/>
      <label className="editor-label" style={{marginTop:12}}>Arrivée</label>
      <input className="field" value={destination} onChange={event=>setDestination(event.target.value)} placeholder="Où souhaitez-vous aller ?"/>
      <label className="editor-label" style={{marginTop:14}}>Mode de déplacement pour Google Maps</label>
      <div className="grid quick-grid" style={{marginTop:8}}>
        {([["driving","Voiture",Car],["bicycling","Vélo",Bike],["walking","À pied",Footprints],["transit","Transports",Bus]] as const).map(([value,label,Icon])=>
          <button type="button" key={value} className={travelMode===value?"primary":"soft-btn"} onClick={()=>setTravelMode(value)} style={{justifyContent:"center"}}><Icon size={16}/> {label}</button>
        )}
      </div>
      <div className="form-row" style={{marginTop:18,flexWrap:"wrap"}}>
        <a className="primary" href={mappyDirections||undefined} target="_blank" rel="noopener noreferrer" onClick={event=>{if(!mappyDirections)event.preventDefault();}} style={{opacity:mappyDirections?1:.5,pointerEvents:mappyDirections?"auto":"none"}}><MapPin size={15}/> Calculer sur Mappy</a>
        <a className="soft-btn" href={googleDirections||undefined} target="_blank" rel="noopener noreferrer" onClick={event=>{if(!googleDirections)event.preventDefault();}} style={{opacity:googleDirections?1:.5,pointerEvents:googleDirections?"auto":"none"}}><ExternalLink size={14}/> Google Maps</a>
      </div>
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Mappy propose les itinéraires et distances pour plusieurs moyens de transport. Les estimations et le guidage sont calculés par Mappy ou Google Maps ; Noxyra ne recalcule pas ces distances lui-même.</p>
    </div>
  </>;

  if (kind === "earth") return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Explorer la planète</h1><p className="module-sub">Explorez le globe, les villes, les reliefs et les vues satellite.</p></div><Globe2 size={28}/></div>
    <div className="card" style={{maxWidth:850}}>
      <div className="grid quick-grid">
        <a className="quick-card" href="https://earth.google.com/web/" target="_blank" rel="noopener noreferrer"><Globe2 size={22}/><strong>Google Earth</strong><span className="muted" style={{fontSize:11}}>Globe 3D, reliefs et exploration</span><span className="tag">Ouvrir</span></a>
        <a className="quick-card" href="https://www.google.com/maps?layer=c" target="_blank" rel="noopener noreferrer"><MapPin size={22}/><strong>Google Maps Satellite</strong><span className="muted" style={{fontSize:11}}>Images satellite et lieux</span><span className="tag">Ouvrir</span></a>
        <a className="quick-card" href="https://www.openstreetmap.org/" target="_blank" rel="noopener noreferrer"><Route size={22}/><strong>OpenStreetMap</strong><span className="muted" style={{fontSize:11}}>Carte collaborative mondiale</span><span className="tag">Ouvrir</span></a>
      </div>
      <p className="muted" style={{fontSize:11,marginTop:14}}>Ces vues sont fournies par les services cartographiques correspondants et s’ouvrent dans un nouvel onglet.</p>
    </div>
  </>;

  if (kind === "traffic") return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Trafic & embouteillages</h1><p className="module-sub">Consultez les ralentissements, accidents, travaux et conditions de circulation.</p></div><Route size={28}/></div>
    <div className="card" style={{maxWidth:850}}>
      <div className="grid quick-grid">
        <a className="quick-card" href="https://www.bison-fute.gouv.fr/" target="_blank" rel="noopener noreferrer"><Route size={22}/><strong>Bison Futé</strong><span className="muted" style={{fontSize:11}}>Prévisions et informations routières françaises</span><span className="tag">Ouvrir</span></a>
        <a className="quick-card" href="https://www.google.com/maps/@?api=1&map_action=map&layer=traffic" target="_blank" rel="noopener noreferrer"><MapPin size={22}/><strong>Google Maps Trafic</strong><span className="muted" style={{fontSize:11}}>Carte des ralentissements</span><span className="tag">Ouvrir</span></a>
        <a className="quick-card" href="https://www.waze.com/live-map/" target="_blank" rel="noopener noreferrer"><ExternalLink size={22}/><strong>Waze Live Map</strong><span className="muted" style={{fontSize:11}}>Incidents et circulation en direct</span><span className="tag">Ouvrir</span></a>
      </div>
      <p className="muted" style={{fontSize:11,marginTop:14}}>Les données de trafic en temps réel proviennent de ces services. Noxyra n’invente pas de ralentissements et ne suit pas votre position automatiquement.</p>
    </div>
  </>;

  return <>
    <div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Carte des vents</h1><p className="module-sub">Consultez la vitesse et la direction du vent, puis ouvrez une carte animée.</p></div><Wind size={28}/></div>
    <div className="card" style={{maxWidth:850}}>
      <div className="form-row"><input className="field" value={windCity} onChange={event=>setWindCity(event.target.value)} onKeyDown={event=>event.key==="Enter"&&loadWind()} placeholder="Ville à consulter…"/><button className="primary" onClick={loadWind} disabled={windLoading||!windCity.trim()}>{windLoading?"Chargement…":"Voir le vent"}</button></div>
      {wind&&<div className="item-card" style={{marginTop:14}}>
        <div className="eyebrow">CONDITIONS DU VENT · {wind.city}</div>
        <div className="grid stats" style={{marginTop:12,gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))"}}>
          <div><div className="stat-top">Vitesse</div><div className="stat-value">{wind.speed.toFixed(0)} km/h</div></div>
          <div><div className="stat-top">Rafales</div><div className="stat-value">{wind.gust.toFixed(0)} km/h</div></div>
          <div><div className="stat-top">Direction</div><div className="stat-value">{wind.direction.toFixed(0)}°</div></div>
        </div>
        <a className="primary" href={openWindy} target="_blank" rel="noopener noreferrer" style={{marginTop:14}}><Wind size={15}/> Ouvrir la carte des vents Windy</a>
      </div>}
      {message&&<p className="muted" role="status" style={{fontSize:12,marginTop:10}}>{message}</p>}
      {!wind&&<a className="soft-btn" href="https://www.windy.com/" target="_blank" rel="noopener noreferrer" style={{marginTop:12}}><Wind size={15}/> Ouvrir Windy</a>}
      <p className="muted" style={{fontSize:11,lineHeight:1.7,marginTop:14}}>Les relevés affichés viennent d’Open-Meteo. La carte interactive est consultée sur Windy ; elle n’est pas copiée dans Noxyra afin de respecter les conditions d’intégration de Windy.</p>
    </div>
  </>;
}
