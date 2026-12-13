export type Skin = {
  id: string;
  name: string;
  weapon: string;
  category: string;
  rarity: string;
  rarityColor: string;
  image: string;
  paintKit: string;
};
export type SkinConfig = { paint_kit: string; seed: number; wear: number; stattrak: number };
export type SkinStudioApi = {
  getCatalog: () => Promise<Array<Record<string, unknown>>>;
  cacheImage: (url: string, key: string) => Promise<string>;
  cacheModel: (url: string, key: string) => Promise<string>;
  getModelPath: (key: string) => Promise<string | null>;
};
declare global { interface Window { skinStudio: SkinStudioApi } }