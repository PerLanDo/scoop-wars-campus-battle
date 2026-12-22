export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
declare const __ART__: string; // from vite.config.ts
export const asset = (name: string, type = 'webp') => `/assets/${name}.${type}?v=${__ART__}`;
declare const __OFFLINE__: boolean;
/** True inside the Android app: one player against bots, no connection. */
export const offline = __OFFLINE__;
declare const __CARDS__: string[]; // fighters with Gemini card art, see docs/CARD_ART.md
export const hasCard = (id: string) => __CARDS__.includes(id);
/** Small square picture of a fighter. */
export const portrait = (id: string) => asset(`face-${id}`);
export const fighterId = (college: string, female: boolean) => `${college.toLowerCase()}-${female ? 'f' : 'm'}`;
export const isTouch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

let timer = 0;
export function toast(text: string) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.remove('show'), 2600);
}
