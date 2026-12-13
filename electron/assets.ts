import { app } from "electron";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const CATALOG_URL = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json";
const ALLOWED_HOSTS = new Set(["raw.githubusercontent.com", "community.cloudflare.steamstatic.com", "steamcommunity-a.akamaihd.net", "sketchfab.com", "media.sketchfab.com"]);
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

type CatalogItem = { id?: string; name?: string; description?: string; weapon?: { name?: string }; category?: { name?: string }; rarity?: { name?: string; color?: string }; image?: string; paint_index?: string | number; };
const cacheRoot = () => join(app.getPath("userData"), "cache");
const safeKey = (value: string) => createHash("sha256").update(value).digest("hex");

async function ensureDir(path: string): Promise<void> { await mkdir(path, { recursive: true }); }

async function requestWithRetry(url: string, attempts = 3): Promise<Response> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) throw new Error("Asset host is not allow-listed");
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { "User-Agent": "CS2-Skin-Studio/1.0" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 350 * (attempt + 1)));
    } finally { clearTimeout(timer); }
  }
  throw lastError instanceof Error ? lastError : new Error("Asset download failed");
}

export async function fetchCatalog(): Promise<CatalogItem[]> {
  const directory = cacheRoot();
  await ensureDir(directory);
  const catalogPath = join(directory, "skins.json");
  try {
    const info = await stat(catalogPath);
    if (Date.now() - info.mtimeMs < TTL_MS) return JSON.parse(await readFile(catalogPath, "utf8")) as CatalogItem[];
  } catch { /* Cache miss. */ }
  const response = await requestWithRetry(CATALOG_URL);
  const data = await response.json() as CatalogItem[];
  if (!Array.isArray(data)) throw new Error("Catalog response has an unexpected shape");
  await writeFile(catalogPath, JSON.stringify(data), "utf8");
  return data;
}

export async function fetchAssetToCache(url: string, key: string, folder: "images" | "models", extension: ".png" | ".glb"): Promise<string> {
  const directory = join(cacheRoot(), folder);
  await ensureDir(directory);
  const target = join(directory, safeKey(key) + extension);
  try { const info = await stat(target); if (Date.now() - info.mtimeMs < TTL_MS) return target; } catch { /* Cache miss. */ }
  const response = await requestWithRetry(url);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > 50 * 1024 * 1024) throw new Error("Asset size is invalid");
  const temporary = target + ".part";
  await writeFile(temporary, bytes);
  await rename(temporary, target);
  return target;
}

export async function getCachedModel(key: string): Promise<string | null> {
  const path = join(cacheRoot(), "models", safeKey(key) + ".glb");
  try { await stat(path); return path; } catch { return null; }
}