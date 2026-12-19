"use client";

import { useRef, useState } from "react";
import { Cloud, Download, ExternalLink, FileUp, HardDrive, LockKeyhole, ShieldCheck } from "lucide-react";

type BackupEntry = { key: string; value: string };

export default function ICloudModule() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [showSteps, setShowSteps] = useState(false);

  const exportLocalBackup = () => {
    try {
      const entries: BackupEntry[] = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (!key || (!key.startsWith("nolyra-") && !key.startsWith("noxyra-"))) continue;
        const value = localStorage.getItem(key);
        if (value !== null) entries.push({ key, value });
      }
      const payload = { app: "Noxyra", format: 1, exportedAt: new Date().toISOString(), entries };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "noxyra-sauvegarde-locale.json";
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice(entries.length ? "Sauvegarde créée. Conservez ce fichier dans un endroit sûr." : "Aucune donnée locale Noxyra n’a été trouvée sur cet appareil.");
    } catch {
      setNotice("La création de la sauvegarde a échoué. Réessayez.");
    }
  };

  const importLocalBackup = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "")) as { app?: string; format?: number; entries?: BackupEntry[] };
        if (parsed.app !== "Noxyra" || parsed.format !== 1 || !Array.isArray(parsed.entries)) {
          throw new Error("Format de sauvegarde non reconnu.");
        }
        const valid = parsed.entries.filter((entry): entry is BackupEntry =>
          !!entry &&
          typeof entry.key === "string" &&
          (entry.key.startsWith("nolyra-") || entry.key.startsWith("noxyra-")) &&
          typeof entry.value === "string"
        );
        if (!valid.length) throw new Error("Aucune donnée Noxyra valide.");
        const confirmed = window.confirm("Importer " + valid.length + " élément(s) ? Les valeurs correspondantes sur cet appareil seront remplacées.");
        if (!confirmed) return;
        valid.forEach(entry => localStorage.setItem(entry.key, entry.value));
        setNotice("Sauvegarde importée. Rechargez Noxyra pour afficher toutes les données restaurées.");
      } catch {
        setNotice("Ce fichier n’est pas une sauvegarde Noxyra valide.");
      } finally {
        if (fileInput.current) fileInput.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  return <>
    <div className="section-head">
      <div>
        <h1 className="module-title" style={{ marginBottom: 4 }}>iCloud</h1>
        <p className="module-sub">Préparez la synchronisation sécurisée de vos données Noxyra avec votre compte Apple.</p>
      </div>
      <Cloud size={29} />
    </div>

    <div className="grid dashboard-grid">
      <section className="card">
        <div className="section-head"><h2 style={{ fontSize: 16, margin: 0 }}>Connexion iCloud</h2><span className="tag orange">Configuration nécessaire</span></div>
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.8 }}>
          La connexion iCloud de Noxyra utilisera CloudKit et la base privée de chaque utilisateur. Elle permettra de synchroniser les données de l’application entre les appareils après authentification Apple.
        </p>
        <div className="item-card" style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <LockKeyhole size={18} />
          <div><strong style={{ fontSize: 12 }}>Vos données restent privées</strong><p style={{ marginTop: 5 }}>Les données seront stockées dans la base privée iCloud de l’utilisateur, et non dans une base publique partagée.</p></div>
        </div>
        <button className="primary" onClick={() => setShowSteps(value => !value)}>{showSteps ? "Masquer les étapes" : "Afficher les étapes de connexion"}</button>
        {showSteps && <div style={{ marginTop: 16 }}>
          <ol className="muted" style={{ fontSize: 12, lineHeight: 1.9, paddingLeft: 20 }}>
            <li>Créer un conteneur iCloud dans le compte Apple Developer de Noxyra.</li>
            <li>Activer les services web CloudKit et créer un jeton API pour le site.</li>
            <li>Limiter les origines autorisées au domaine officiel de Noxyra.</li>
            <li>Ajouter le conteneur et le jeton aux variables d’environnement Vercel : <code>NEXT_PUBLIC_CLOUDKIT_CONTAINER</code> et <code>NEXT_PUBLIC_CLOUDKIT_API_TOKEN</code>.</li>
            <li>Configurer le domaine de retour Apple, puis tester la connexion et la synchronisation sur deux appareils.</li>
          </ol>
          <a className="soft-btn" href="https://icloud.developer.apple.com/" target="_blank" rel="noopener noreferrer"><ExternalLink size={13} /> Ouvrir la console CloudKit</a>
          <a className="soft-btn" href="https://developer.apple.com/documentation/cloudkitjs" target="_blank" rel="noopener noreferrer" style={{ marginLeft: 8 }}><ExternalLink size={13} /> Documentation CloudKit JS</a>
          <p className="muted" style={{ fontSize: 11, lineHeight: 1.7, marginTop: 12 }}>La connexion n’est pas encore active : il manque le conteneur et le jeton créés dans le compte développeur Apple. Noxyra ne vous demandera jamais votre mot de passe Apple directement.</p>
        </div>}
      </section>

      <section className="card">
        <div className="section-head"><h2 style={{ fontSize: 16, margin: 0 }}>Sauvegarde de secours</h2><HardDrive size={19} /></div>
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.8 }}>En attendant l’activation de la synchronisation iCloud, vous pouvez exporter les données locales de Noxyra dans un fichier, puis les importer sur un autre appareil.</p>
        <div className="form-row" style={{ flexWrap: "wrap" }}>
          <button className="primary" onClick={exportLocalBackup}><Download size={14} /> Exporter mes données</button>
          <button className="soft-btn" onClick={() => fileInput.current?.click()}><FileUp size={14} /> Importer une sauvegarde</button>
          <input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={event => importLocalBackup(event.target.files?.[0])} />
        </div>
        {notice && <p className="muted" role="status" style={{ fontSize: 11, lineHeight: 1.6 }}>{notice}</p>}
      </section>
    </div>

    <div className="card" style={{ maxWidth: 900, marginTop: 14 }}>
      <div className="section-head"><h2 style={{ fontSize: 15, margin: 0 }}>Ce que la connexion permettra</h2><ShieldCheck size={19} /></div>
      <div className="grid dashboard-grid">
        <div><strong style={{ fontSize: 12 }}>Synchronisation</strong><p className="muted" style={{ fontSize: 11, lineHeight: 1.7 }}>Notes, tâches, rappels, préférences et données compatibles de Noxyra.</p></div>
        <div><strong style={{ fontSize: 12 }}>Sauvegarde</strong><p className="muted" style={{ fontSize: 11, lineHeight: 1.7 }}>Retrouver les données de Noxyra après un changement d’appareil ou de navigateur.</p></div>
      </div>
      <p className="muted" style={{ fontSize: 10, lineHeight: 1.7, marginBottom: 0 }}>Important : CloudKit synchronise les données propres à Noxyra. Ce n’est pas un explorateur de tous les fichiers iCloud Drive. L’accès général à iCloud Drive est un service différent et ne sera pas simulé ici.</p>
    </div>
  </>;
}
