import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Heart, Search, SlidersHorizontal, Sparkles, Download, RefreshCw, AlertCircle, Crosshair } from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Skin, SkinConfig } from "./types";

const defaults: SkinConfig = { paint_kit: "", seed: 1, wear: 0.08, stattrak: -1 };

function WeaponModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  useEffect(() => {
    gltf.scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        object.material = Array.isArray(object.material) ? object.material.map(material => material.clone()) : object.material.clone();
      }
    });
  }, [gltf]);
  return <primitive object={gltf.scene} scale={1.7} />;
}

function ModelViewer({ modelUrl }: { modelUrl: string }) {
  return <div className="viewer"><Canvas camera={{ position: [3, 2, 4], fov: 42 }} shadows><color attach="background" args={["#11151d"]} /><ambientLight intensity={1.1} /><directionalLight position={[4, 6, 3]} intensity={2.2} castShadow /><Environment preset="studio" />{modelUrl ? <WeaponModel url={modelUrl} /> : <group><mesh rotation={[0.2, 0.4, 0.1]}><torusKnotGeometry args={[0.8, 0.22, 160, 24]} /><meshStandardMaterial color="#9d7cff" metalness={0.75} roughness={0.24} /></mesh></group>}<OrbitControls enablePan={false} minDistance={2} maxDistance={8} autoRotate autoRotateSpeed={0.7} /></Canvas>{!modelUrl && <div className="viewer-note"><Box size={14} /> Add a public GLB URL to load a weapon model</div>}</div>;
}

function normalizeCatalog(raw: Array<Record<string, unknown>>): Skin[] {
  return raw.flatMap((item, index) => {
    const weapon = item.weapon as { name?: string } | undefined;
    const category = item.category as { name?: string } | undefined;
    const rarity = item.rarity as { name?: string; color?: string } | undefined;
    const image = typeof item.image === "string" ? item.image : "";
    const name = typeof item.name === "string" ? item.name : "";
    if (!name || !image) return [];
    return [{ id: String(item.id ?? index), name, weapon: weapon?.name ?? "Other", category: category?.name ?? "Weapon skin", rarity: rarity?.name ?? "Classified", rarityColor: rarity?.color ? "#" + rarity.color : "#a78bfa", image, paintKit: String(item.paint_index ?? item.id ?? index) }];
  });
}

export default function App() {
  const [skins, setSkins] = useState<Skin[]>([]);
  const [selected, setSelected] = useState<Skin | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All items");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [config, setConfig] = useState<SkinConfig>(defaults);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modelUrl, setModelUrl] = useState("");

  useEffect(() => {
    let active = true;
    window.skinStudio.getCatalog().then(raw => {
      if (!active) return;
      const parsed = normalizeCatalog(raw);
      setSkins(parsed);
      setSelected(parsed[0] ?? null);
    }).catch(reason => setError(reason instanceof Error ? reason.message : "Catalog load failed")).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => { if (selected) setConfig(current => ({ ...current, paint_kit: selected.paintKit })); }, [selected]);
  const categories = useMemo(() => ["All items", ...Array.from(new Set(skins.map(skin => skin.weapon))).sort()], [skins]);
  const filtered = useMemo(() => skins.filter(skin => (category === "All items" || skin.weapon === category) && skin.name.toLowerCase().includes(query.toLowerCase())), [skins, category, query]);

  const exportConfig = () => {
    const payload = selected ? { [selected.weapon]: { ...config } } : {};
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "skin-selection.json"; anchor.click(); URL.revokeObjectURL(url);
  };

  const toggleFavorite = (id: string) => setFavorites(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Crosshair size={21} /></div><div><strong>SKIN<span>STUDIO</span></strong><small>COUNTER-STRIKE 2</small></div></div>
      <div className="side-label">LIBRARY</div>
      <button className={category === "All items" ? "nav-item active" : "nav-item"} onClick={() => setCategory("All items")}><Box size={17} /> All finishes <span>{skins.length}</span></button>
      <div className="side-label">WEAPON CLASSES</div>
      <nav className="category-list">{categories.filter(value => value !== "All items").map(value => <button key={value} className={category === value ? "nav-item active" : "nav-item"} onClick={() => setCategory(value)}>{value}</button>)}</nav>
      <div className="sidebar-bottom"><div className="online-dot" /> ASSET DATABASE <span>LIVE</span><small>Catalog cached locally</small></div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div><div className="eyebrow">PERSONAL LOADOUT WORKSPACE</div><h1>Skin collection</h1></div><div className="top-actions"><div className="status-pill"><span /> DATA SOURCE CONNECTED</div><button className="icon-button" onClick={() => window.location.reload()} title="Refresh catalog"><RefreshCw size={17} /></button></div></header>
      <section className="toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search finishes, weapons..." /><kbd>⌘ K</kbd></div><div className="filter-label"><SlidersHorizontal size={15} /> {filtered.length} FINISHES</div></section>

      {error && <div className="error-banner"><AlertCircle size={17} /> {error} <button onClick={() => window.location.reload()}>Retry</button></div>}
      {loading ? <div className="skin-grid">{Array.from({ length: 12 }, (_, index) => <div className="skeleton" key={index} />)}</div> : filtered.length === 0 ? <div className="empty-state"><Box size={34} /><h3>No finishes found</h3><p>Try another search or weapon category.</p></div> : <section className="workspace">
        <div className="collection-pane"><div className="section-heading"><div><span className="eyebrow">THE ARMORY</span><h2>Available finishes</h2></div><span className="count">{filtered.length} ITEMS</span></div><div className="skin-grid">{filtered.map(skin => <motion.button layout key={skin.id} className={selected?.id === skin.id ? "skin-card selected" : "skin-card"} onClick={() => setSelected(skin)}><div className="skin-art"><img loading="lazy" src={skin.image} alt={skin.name} /><button className="favorite" onClick={event => { event.stopPropagation(); toggleFavorite(skin.id); }}><Heart size={15} fill={favorites.includes(skin.id) ? "currentColor" : "none"} /></button></div><div className="skin-info"><span style={{ color: skin.rarityColor }}>{skin.rarity}</span><strong>{skin.name}</strong><small>{skin.weapon}</small></div></motion.button>)}</div></div>
        <AnimatePresence mode="wait">{selected && <motion.aside key={selected.id} className="detail-pane" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }}><div className="detail-top"><span className="eyebrow">INSPECT FINISH</span><button className="icon-button" onClick={exportConfig} title="Export selection"><Download size={17} /></button></div><div className="selected-art"><img src={selected.image} alt={selected.name} /></div><div className="selected-title"><span style={{ color: selected.rarityColor }}>{selected.rarity}</span><h2>{selected.name}</h2><p>{selected.weapon}</p></div><ModelViewer modelUrl={modelUrl} /><label className="field-label">PUBLIC GLB MODEL URL<input value={modelUrl} onChange={event => setModelUrl(event.target.value)} placeholder="https://assets.example/model.glb" /></label><div className="config-section"><div className="section-heading compact"><h3>Finish parameters</h3><Sparkles size={16} /></div><label className="field-label">PATTERN SEED <b>{config.seed}</b><input type="range" min="1" max="1000" value={config.seed} onChange={event => setConfig(current => ({ ...current, seed: Number(event.target.value) }))} /></label><label className="field-label">WEAR <b>{config.wear.toFixed(4)}</b><input type="range" min="0" max="1" step="0.0001" value={config.wear} onChange={event => setConfig(current => ({ ...current, wear: Number(event.target.value) }))} /></label><label className="field-label">STATTRAK<input type="number" min="-1" max="999999" value={config.stattrak} onChange={event => setConfig(current => ({ ...current, stattrak: Number(event.target.value) }))} /></label></div><button className="export-button" onClick={exportConfig}><Download size={16} /> EXPORT LOADOUT CONFIG</button></motion.aside>}</AnimatePresence>
      </section>}
    </main>
  </div>;
}