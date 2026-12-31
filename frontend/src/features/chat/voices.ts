export function spanishVoices<T extends {lang:string; name:string}>(voices:T[]) {
  const rank = (v:T) => /^es[-_]ES$/i.test(v.lang)
    ? (/^Google Español(?:\s|$)/i.test(v.name) ? 0 : 1) : 2;
  return voices.filter(v=>/^es(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>rank(a)-rank(b));
}
