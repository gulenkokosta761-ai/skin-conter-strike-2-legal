import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("skinStudio", {
  getCatalog: () => ipcRenderer.invoke("assets:catalog"),
  cacheImage: (url: string, key: string) => ipcRenderer.invoke("assets:cache-image", url, key),
  cacheModel: (url: string, key: string) => ipcRenderer.invoke("assets:cache-model", url, key),
  getModelPath: (key: string) => ipcRenderer.invoke("assets:model-path", key)
});