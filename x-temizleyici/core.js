// Ortak yardımcılar. Eklenti hiçbir ağ isteği yapmaz; yalnızca sayfadaki düğmelere basar.
(() => {
  'use strict';
  const XT = (window.XT = window.XT || {});
  XT.HOST_ID = 'xt-temizleyici-host';
  XT.VERSION = '0.17.0';

  // X'in Türkçe ve İngilizce arayüz metinleri.
  XT.L = {
    del: ['Delete', 'Sil'],
    delForMe: ['Delete for me', 'Benim için sil'],
    delForAll: ['Delete for all', 'Delete for everyone', 'Herkes için sil'],
    justMe: ['Just me', 'Sadece ben'],
    everyone: ['Everyone', 'Herkes'],
    cancel: ['Cancel', 'İptal'],
    confirm: ['Confirm', 'Onayla'],
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // X Chat açık bir shadow root içinde çiziliyor, o yüzden hepsinde ararız.
  let cache = null;
  let cacheAt = 0;
  function roots() {
    if (cache && Date.now() - cacheAt < 500 && cache.every((r) => r === document || r.host.isConnected)) {
      return cache;
    }
    const found = [document];
    for (let i = 0; i < found.length; i++) {
      for (const el of found[i].querySelectorAll('*')) {
        if (el.shadowRoot && el.id !== XT.HOST_ID) found.push(el.shadowRoot);
      }
    }
    cache = found;
    cacheAt = Date.now();
    return found;
  }
  const $$ = (sel) => roots().flatMap((r) => [...r.querySelectorAll(sel)]);
  const $ = (sel) => $$(sel)[0] || null;

  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
  const norm = (s) =>
    (s || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr').replace(/[\s.…!?:]+$/, '');

  // Metin tam eşleşmeli: ya öğenin tamamı ya da içindeki bir yaprak düğüm.
  function hasLabel(el, labels) {
    const want = labels.map(norm);
    if (want.includes(norm(el.textContent))) return true;
    return [...el.querySelectorAll('span, div')].some(
      (n) => !n.children.length && want.includes(norm(n.textContent)),
    );
  }

  async function waitFor(fn, timeout = 3000, interval = 100) {
    const end = Date.now() + timeout;
    for (;;) {
      const value = fn();
      if (value) return value;
      if (Date.now() > end) return null;
      await sleep(interval);
    }
  }

  function fire(el, type) {
    const r = el.getBoundingClientRect();
    const Ctor = type.startsWith('pointer') ? PointerEvent : MouseEvent;
    el.dispatchEvent(
      new Ctor(type, {
        bubbles: !/(enter|leave)$/.test(type),
        cancelable: true,
        composed: true,
        clientX: r.x + r.width / 2,
        clientY: r.y + r.height / 2,
        button: 0,
        pointerId: 1,
        isPrimary: true,
        pointerType: 'mouse',
      }),
    );
  }
  const hover = (el) =>
    ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove'].forEach((t) => fire(el, t));
  const press = (el) => {
    hover(el);
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => fire(el, t));
  };

  const openMenus = () => $$('[role="menu"]').filter(shown);
  const openDialogs = () =>
    $$('[data-testid="confirmationSheetDialog"], [data-slot="xds-modal-surface"], [role="dialog"], [role="alertdialog"]').filter(shown);
  const menuItems = (menu) =>
    [...menu.querySelectorAll('[role="menuitem"]')].filter((i) => shown(i) && i.getAttribute('aria-disabled') !== 'true');

  async function openMenu(trigger) {
    const before = new Set(openMenus());
    const fresh = () => openMenus().find((m) => !before.has(m) && menuItems(m).length);
    trigger.click();
    let menu = await waitFor(fresh, 900);
    if (!menu) {
      press(trigger);
      menu = await waitFor(fresh, 1500);
    }
    return menu;
  }

  async function dismiss() {
    for (let i = 0; i < 3 && openMenus().length; i++) {
      (document.activeElement || document.body).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, composed: true, cancelable: true }),
      );
      await sleep(150);
    }
  }

  // Tanı raporu için görülen düğme adları (mesaj içeriği değil).
  XT.seen = { menus: [], dialogs: [] };
  function remember(kind, els) {
    XT.seen[kind].push(els.map((e) => norm(e.textContent).replace(/@\w+/g, '@…').slice(0, 40)));
    XT.seen[kind] = XT.seen[kind].slice(-6);
  }

  // Silinenlerin kaydı: aynı sekmede sayfa yenilense de kalır, sekme kapanınca gider.
  XT.store = {
    read() {
      try {
        return JSON.parse(sessionStorage.getItem('xt-deleted')) || { chat: {}, tweets: [] };
      } catch {
        return { chat: {}, tweets: [] };
      }
    },
    write(data) {
      sessionStorage.setItem('xt-deleted', JSON.stringify(data));
    },
  };

  XT.job = { running: false, stop: false };
  XT.log = (text, kind, href) => console.log('[X Temizleyici]', text, href || '');
  XT.status = () => {};

  XT.u = { sleep, $, $$, shown, norm, hasLabel, waitFor, hover, press, openMenus, openDialogs, menuItems, openMenu, dismiss, remember };
})();
