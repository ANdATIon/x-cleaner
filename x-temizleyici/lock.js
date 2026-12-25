// "Herkes için sil" güvenlik kilidi. "Benim için" / "Sadece ben" yazan hiçbir düğmeye basılamaz.
(() => {
  'use strict';
  const XT = (window.XT = window.XT || {});

  const ME = ['benim için', 'benden sil', 'sadece ben', 'yalnız ben', 'yalnızca ben', 'for me', 'just me', 'only me', 'for you'];
  const CONTROL =
    'button, a, label, [role="button"], [role="menuitem"], [role="menuitemradio"], [role="radio"], [role="option"], [role="checkbox"], [role="switch"]';

  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
  const isMe = (el) => ME.some((phrase) => norm(`${el.textContent} ${el.getAttribute?.('aria-label') || ''}`).includes(phrase));
  const labelled = (el) => !!norm(`${el.textContent} ${el.getAttribute('aria-label') || ''}`);

  // Tıklanan yerin yazısı olan ilk denetimi karar verir. Mesaj balonlarına kadar çıkılmaz:
  // içinde "benim için" geçen bir mesaj yanlış alarm vermesin.
  function target(path, blocked) {
    for (const n of path) {
      if (n.nodeType !== 1) continue;
      if (n.matches('[data-dm-item-key], [data-dm-message-row]')) return null;
      if (n.matches(CONTROL) && labelled(n)) return blocked(n) ? n : null;
    }
    return null;
  }

  // İş boyunca açık kalır: yasaklı satıra giden tıklama/tuş, X'e ulaşmadan yutulur ve iş
  // durdurulur. Programın kendi tıklamaları da buna takılır ve ayrıca sayılır.
  function arm(blocked = isMe) {
    const types = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'keydown', 'keyup'];
    const pressed = [];
    let tripped = '';
    const watch = (event) => {
      if (event.type.startsWith('key') && event.key !== 'Enter' && event.key !== ' ') return;
      const path = event.composedPath();
      const hit = target(path, blocked);
      if (hit) {
        event.preventDefault();
        event.stopImmediatePropagation();
        tripped = norm(hit.textContent).slice(0, 40);
        if (XT.job) XT.job.stop = true;
      } else if (event.type === 'click' && !event.isTrusted) {
        const item = path.find((n) => n.nodeType === 1 && n.matches('[role="menuitem"]'));
        if (item) pressed.push(norm(item.textContent).slice(0, 40));
      }
    };
    types.forEach((t) => window.addEventListener(t, watch, true));
    return {
      tripped: () => tripped,
      pressed: () => pressed,
      off: () => types.forEach((t) => window.removeEventListener(t, watch, true)),
    };
  }

  XT.lock = { arm, isMe, CONTROL };
})();
