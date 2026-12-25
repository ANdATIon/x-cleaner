// Hangi mesajların arşivde olduğunun kaydı. Yalnız mesaj kimlikleri saklanır, yazı saklanmaz.
(() => {
  'use strict';
  const XT = (window.XT = window.XT || {});
  const area = globalThis.chrome?.storage?.local;
  const listeners = [];

  const chatKey = () => location.pathname.match(/\/(?:chat|messages)\/([^/?#]+)/)?.[1] || null;
  const name = (key) => `arsiv:${key}`;

  // Gözle takip için kısa kod. Eşleştirme HER ZAMAN tam kimlikle yapılır; kod çakışsa da sonuç değişmez.
  function code(id) {
    let h = 0x811c9dc5;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
    return h.toString(36).padStart(7, '0').slice(-6);
  }

  async function load(key) {
    if (!key) return new Set();
    if (area) return new Set((await area.get(name(key)))[name(key)] || []);
    return new Set(JSON.parse(sessionStorage.getItem(name(key)) || '[]'));
  }

  async function save(key, ids) {
    if (area) await area.set({ [name(key)]: [...ids] });
    else sessionStorage.setItem(name(key), JSON.stringify([...ids]));
    listeners.forEach((fn) => fn(key, ids));
  }

  async function add(key, ids) {
    if (!key) return new Set();
    const all = await load(key);
    for (const id of ids) all.add(id);
    await save(key, all);
    return all;
  }

  const forget = (key) => save(key, new Set());

  async function get(item) {
    if (area) return (await area.get(item))[item] ?? null;
    return JSON.parse(sessionStorage.getItem(item) || 'null');
  }
  async function put(item, value) {
    if (area) await area.set({ [item]: value });
    else sessionStorage.setItem(item, JSON.stringify(value));
  }

  // X'in herkesten sildirmediği mesajlar. Program güncellenince yeniden denenir.
  async function skips(key) {
    const saved = key && (await get(`atla:${key}`));
    return new Set(saved?.version === XT.VERSION ? saved.ids : []);
  }
  async function skip(key, ids) {
    if (key) await put(`atla:${key}`, { version: XT.VERSION, ids: [...ids] });
  }

  // Programın sildiği mesajlar: arşivden silerken yeniden aranmaz, arşivde "silindi" diye işaretlenir.
  const gone = async (key) => new Set((key && (await get(`silinen:${key}`))) || []);
  async function addGone(key, id) {
    if (!key) return;
    const all = await gone(key);
    all.add(id);
    await put(`silinen:${key}`, [...all]);
  }

  // Yer imi: kalınan yerin eski tarafındaki birkaç mesajın kimliği ve gidiş yönü.
  const bookmark = async (key) => (key && (await get(`yer:${key}`))) || null;
  const setBookmark = async (key, mark) => {
    if (key) await put(`yer:${key}`, mark);
  };
  const forgetJob = async (key) => {
    await setBookmark(key, null);
    await skip(key, []);
  };

  XT.index = { chatKey, code, load, add, forget, skips, skip, gone, addGone, bookmark, setBookmark, forgetJob, onChange: (fn) => listeners.push(fn) };
})();
