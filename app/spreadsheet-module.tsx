"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Plus, Trash2, FileSpreadsheet, Calculator } from "lucide-react";

type Grid = string[][];
const COLS = 10;
const ROWS = 20;
const emptyGrid = (): Grid => Array.from({length:ROWS},()=>Array(COLS).fill(""));

function colName(index:number){let n=index+1,s="";while(n){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26);}return s;}
function csvEscape(value:string){return /[",\n;]/.test(value)?'"'+value.replace(/"/g,'""')+'"':value;}
function parseCsv(text:string):Grid{return text.trimEnd().split(/\r?\n/).map(line=>{const cells:string[]=[];let value="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){value+='"';i++;}else if(c==='"'){quoted=!quoted;}else if((c===","||c===";")&&!quoted){cells.push(value);value="";}else value+=c;}cells.push(value);return cells;});}
function evaluateFormula(raw:string,grid:Grid):string{
 if(!raw.startsWith("="))return raw;
 const formula=raw.slice(1).trim();
 const range=/^(SUM|MOYENNE|AVERAGE|MIN|MAX)\(([A-Z]+\d+):([A-Z]+\d+)\)$/i.exec(formula);
 const cellValue=(ref:string)=>{const m=/^([A-Z]+)(\d+)$/i.exec(ref);if(!m)return 0;let c=0;for(const ch of m[1].toUpperCase())c=c*26+ch.charCodeAt(0)-64;const v=grid[Number(m[2])-1]?.[c-1]??"";const num=Number(v.replace(",","."));return Number.isFinite(num)?num:0;};
 if(range){const parse=(ref:string)=>{const m=/^([A-Z]+)(\d+)$/i.exec(ref)!;let c=0;for(const ch of m[1].toUpperCase())c=c*26+ch.charCodeAt(0)-64;return {r:Number(m[2])-1,c:c-1};};const a=parse(range[2]),b=parse(range[3]);const nums:number[]=[];for(let r=Math.min(a.r,b.r);r<=Math.max(a.r,b.r);r++)for(let c=Math.min(a.c,b.c);c<=Math.max(a.c,b.c);c++){const v=Number(grid[r]?.[c]??"");if(Number.isFinite(v))nums.push(v);}if(!nums.length)return "0";const fn=range[1].toUpperCase();const result=fn==="SUM"?nums.reduce((x,y)=>x+y,0):fn==="MIN"?Math.min(...nums):fn==="MAX"?Math.max(...nums):nums.reduce((x,y)=>x+y,0)/nums.length;return String(Number(result.toFixed(8)));}
 const replaced=formula.replace(/([A-Z]+\d+)/gi,ref=>String(cellValue(ref)));
 if(!/^[\d+*/().,%\s-]+$/.test(replaced))return "#FORMULE ?";
 try{const result=Function('"use strict";return ('+replaced.replace(/%/g,"/100") +')')();return Number.isFinite(result)?String(Number(result.toFixed(8))):"#ERREUR";}catch{return "#ERREUR";}
}

export default function SpreadsheetModule(){
 const [grid,setGrid]=useState<Grid>(emptyGrid);
 const [selected,setSelected]=useState({r:0,c:0});
 const [sheetName,setSheetName]=useState("Feuille 1");
 const [notice,setNotice]=useState("");
 const [rowsToAdd,setRowsToAdd]=useState("10");
  const [columnsToSet,setColumnsToSet]=useState("10");
 useEffect(()=>{try{const saved=localStorage.getItem("noxyra-excel-sheet-v1");if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed.grid)){const source=parsed.grid as string[][];const rowCount=Math.max(ROWS,Math.min(5000,source.length));const colCount=Math.max(COLS,Math.min(100,...source.map(row=>row.length)));const next=Array.from({length:rowCount},(_,r)=>Array.from({length:colCount},(_,col)=>String(source[r]?.[col]??"")));setGrid(next);setSheetName(parsed.name||"Feuille 1");}}}catch{}},[]);
 useEffect(()=>{localStorage.setItem("noxyra-excel-sheet-v1",JSON.stringify({grid,sheetName}));},[grid,sheetName]);
 const selectedValue=grid[selected.r]?.[selected.c]??"";
 const updateCell=(r:number,c:number,value:string)=>setGrid(old=>old.map((row,ri)=>ri===r?row.map((v,ci)=>ci===c?value:v):row));
 const display=(r:number,c:number)=>evaluateFormula(grid[r]?.[c]??"",grid);
 const csv=useMemo(()=>grid.map(row=>row.map(csvEscape).join(";")).join("\r\n"),[grid]);
 const download=(filename:string,body:string,type:string)=>{const blob=new Blob([body],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);};
 const importFile=(file?:File)=>{if(!file)return;const reader=new FileReader();reader.onload=()=>{const parsed=parseCsv(String(reader.result||""));const rowCount=Math.max(ROWS,Math.min(5000,parsed.length));const colCount=Math.max(COLS,Math.min(100,...parsed.map(row=>row.length)));const next=Array.from({length:rowCount},(_,r)=>Array.from({length:colCount},(_,col)=>parsed[r]?.[col]??""));setGrid(next);setNotice("Fichier importé. Vérifiez les colonnes et les formules.");};reader.readAsText(file);};
 const addRows=(count:number)=>{const requested=Number.isFinite(count)?Math.floor(count):0;const safe=Math.min(Math.max(0,requested),Math.max(0,5000-grid.length));if(safe<1){setNotice(grid.length>=5000?"La feuille a atteint la limite de 5 000 lignes.":"Indiquez un nombre de lignes supérieur à zéro.");return;}setGrid(old=>[...old,...Array.from({length:Math.min(safe,Math.max(0,5000-old.length))},()=>Array(old[0]?.length||COLS).fill(""))]);setNotice(safe+" ligne(s) ajoutée(s).");};
 const addColumn=()=>setGrid(old=>old.map(row=>[...row,""]));
  const setColumnCount=(count:number)=>{const safe=Math.max(1,Math.min(100,Math.floor(count)));if(!Number.isFinite(safe)){setNotice("Indiquez un nombre de colonnes valide.");return;}setGrid(old=>old.map(row=>Array.from({length:safe},(_,index)=>row[index]??"")));setSelected(old=>({...old,c:Math.min(old.c,safe-1)}));setColumnsToSet(String(safe));setNotice("La feuille contient maintenant "+safe+" colonne(s).");};
 return <><div className="section-head"><div><h1 className="module-title" style={{marginBottom:4}}>Tableau Excel</h1><p className="module-sub">Un véritable espace tableur dans Noxyra : cellules modifiables, formules simples, import et export compatibles avec Excel.</p></div><FileSpreadsheet size={28}/></div>
 <div className="card" style={{padding:14,overflow:"hidden"}}>
 <div className="form-row" style={{alignItems:"center",marginBottom:12}}><input className="field" style={{maxWidth:240}} value={sheetName} onChange={e=>setSheetName(e.target.value)} aria-label="Nom de la feuille"/><span className="muted" style={{fontSize:11}}>Cellule sélectionnée : {colName(selected.c)}{selected.r+1}</span><input className="field" value={selectedValue} onChange={e=>updateCell(selected.r,selected.c,e.target.value)} placeholder="Valeur ou formule, ex. =SUM(A1:A5)" style={{flex:1,minWidth:180}}/><button className="soft-btn" onClick={()=>download("noxyra-"+sheetName.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".csv","\uFEFF"+csv,"text/csv;charset=utf-8")}><Download size={14}/> Exporter Excel (CSV)</button><label className="soft-btn" style={{cursor:"pointer"}}>Importer CSV<input hidden type="file" accept=".csv,.txt,text/csv" onChange={e=>importFile(e.target.files?.[0])}/></label></div>
 <div style={{overflow:"auto",maxHeight:590,border:"1px solid var(--line)",borderRadius:10}}><table style={{borderCollapse:"separate",borderSpacing:0,minWidth:850,width:"100%",fontSize:12}}><thead style={{position:"sticky",top:0,zIndex:2}}><tr><th style={{position:"sticky",left:0,zIndex:3,background:"#202333",padding:9,borderBottom:"1px solid var(--line)"}}>#</th>{Array.from({length:grid[0]?.length||COLS},(_,c)=><th key={c} style={{minWidth:105,padding:8,textAlign:"center",background:"#202333",borderBottom:"1px solid var(--line)",borderLeft:"1px solid var(--line)"}}>{colName(c)}</th>)}</tr></thead><tbody>{grid.map((row,r)=><tr key={r}><th style={{position:"sticky",left:0,background:"#171a25",padding:7,color:"#9298aa",borderBottom:"1px solid var(--line)"}}>{r+1}</th>{row.map((value,c)=><td key={c} style={{padding:0,borderBottom:"1px solid var(--line)",borderLeft:"1px solid var(--line)",background:selected.r===r&&selected.c===c?"#292641":"transparent"}}><input aria-label={colName(c)+(r+1)} value={value} onFocus={()=>setSelected({r,c})} onChange={e=>updateCell(r,c,e.target.value)} title={value} style={{width:"100%",minWidth:100,height:34,border:0,outline:selected.r===r&&selected.c===c?"1px solid #9b8cff":"none",background:"transparent",color:"var(--text)",padding:"0 8px",fontSize:12}} /></td>)}</tr>)}</tbody></table></div>
 <div className="form-row" style={{marginTop:12,flexWrap:"wrap"}}><label className="editor-label" style={{display:"flex",alignItems:"center",gap:8}}>Nombre de lignes <input className="field" type="number" min="1" max={Math.max(1,5000-grid.length)} value={rowsToAdd} onChange={e=>setRowsToAdd(e.target.value)} style={{width:100}}/></label><button className="soft-btn" onClick={()=>addRows(Number(rowsToAdd))} disabled={grid.length>=5000}><Plus size={14}/> Ajouter les lignes</button><button className="soft-btn" onClick={addColumn} disabled={(grid[0]?.length||COLS)>=100}><Plus size={14}/> Ajouter une colonne</button><label className="editor-label" style={{display:"flex",alignItems:"center",gap:8}}>Colonnes souhaitées <input className="field" type="number" min="1" max="100" value={columnsToSet} onChange={e=>setColumnsToSet(e.target.value)} style={{width:90}}/></label><button className="soft-btn" onClick={()=>setColumnCount(Number(columnsToSet))}>Appliquer</button><button className="soft-btn" onClick={()=>{if(confirm("Effacer toutes les cellules de cette feuille ?"))setGrid(emptyGrid());}}><Trash2 size={14}/> Vider la feuille</button><span className="muted" style={{fontSize:11,marginLeft:"auto"}}><Calculator size={13} style={{verticalAlign:"middle"}}/> Formules prises en charge : =A1+B1, =SUM(A1:A5), =MOYENNE(...), =MIN(...), =MAX(...)</span></div>
 {notice&&<p className="muted" style={{fontSize:12}}>{notice}</p>}
 <p className="muted" style={{fontSize:11,lineHeight:1.6,marginBottom:0}}>Les données sont enregistrées automatiquement sur cet appareil. L’export CSV s’ouvre dans Microsoft Excel, LibreOffice et Google Sheets. Les classeurs .xlsx natifs, graphiques et formules avancées ne sont pas encore pris en charge.</p>
 </div></>;
}
