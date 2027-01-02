export type Mode = "mock" | "gemini";
type Entry = { role: "user"; content: string } | { role: "assistant"; content: string; mode: Mode };
const key = (id: string) => "historical-bar:chat:v1:" + id;

export function loadHistory(id: string): Entry[] {
  try {
    const entries = JSON.parse(window.localStorage.getItem(key(id)) ?? "[]");
    if (Array.isArray(entries) && entries.length % 2 === 0 && entries.every((item, i) =>
      typeof item?.content === "string" && item.content.trim() &&
      (i % 2 === 0 ? item.role === "user" && item.content.length <= 1000 :
        item.role === "assistant" && (item.mode === "gemini" || item.mode === "mock"))
    )) return entries;
  } catch { /* Storage may be disabled or contain invalid JSON. */ }
  return [];
}

export function saveHistory(id: string, entries: Entry[]) {
  try {
    if (entries.length) window.localStorage.setItem(key(id), JSON.stringify(entries));
    else window.localStorage.removeItem(key(id));
    return true;
  } catch {
    return false;
  }
}

import {emotions,member,type Emotion} from "./catalog.ts";
const emotionKey=(id:string)=>"historical-bar:emotion:v1:"+id;
export function loadEmotion(id:string):Emotion{
 try{
 const value=window.localStorage.getItem(emotionKey(id));
 if(member(emotions,value))return value;
 }catch{/* Storage unavailable. */}
 return "NEUTRAL";
}
export function saveEmotion(id:string,value:Emotion){
 try{
 if(value==="NEUTRAL")window.localStorage.removeItem(emotionKey(id));
 else window.localStorage.setItem(emotionKey(id),value);
 return true;
 }catch{return false;}
}
