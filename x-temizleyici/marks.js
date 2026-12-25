// X'in kendi sohbet ekranında her mesajın yanına işaret koyar: ✓ arşivde, ● arşivde yok.
// X'in öğelerine yalnız bir data özelliği eklenir; yazıyı stil çizer, yerleşim değişmez.
(() => {
  'use strict';
  const XT = window.XT;
  const T = XT.t;

  const CSS = `
    [data-dm-message-row][data-xt]::after { content: attr(data-xt); position: absolute; top: 50%; left: 4px; transform: translateY(-50%); font: 10px/1 ui-monospace, Consolas, monospace; white-space: nowrap; pointer-events: none; color: #00ba7c; }
    [data-dm-message-row][data-xt].justify-start::after { left: auto; right: 4px; }
    [data-dm-message-row][data-xt-new]::after { color: #f59e0b; font-weight: 700; }
  `;

  let enabled = true;
  let scroller = null;
  let key = null;
  let known = new Set();
  let queued = false;
  let changed = () => {};

  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    setTimeout(apply, 60);
  });

  function apply() {
    queued = false;
    if (!scroller) return;
    for (const item of scroller.querySelectorAll('[data-dm-item-key]')) {
      const row = item.querySelector('[data-dm-message-row]');
      if (!row) continue;
      const id = item.getAttribute('data-dm-item-key');
      const on = enabled && known.size > 0;
      const text = on ? `${known.has(id) ? '✓' : `● ${T`yok`}`} ${XT.index.code(id)}` : null;
      if (row.getAttribute('data-xt') !== text) {
        if (text) row.setAttribute('data-xt', text);
        else row.removeAttribute('data-xt');
      }
      row.toggleAttribute('data-xt-new', on && !known.has(id));
    }
  }

  function style(node) {
    const root = node.getRootNode();
    const box = root === document ? document.head : root;
    if (box.querySelector('style[data-xt-style]')) return;
    const el = document.createElement('style');
    el.setAttribute('data-xt-style', '');
    el.textContent = CSS;
    box.appendChild(el);
  }

  // Açık sohbet değişirse yeni listeye bağlanır.
  async function tick() {
    const nowKey = XT.index.chatKey();
    if (nowKey === key && scroller?.isConnected) {
      style(scroller);
      return;
    }
    const next = nowKey ? XT.u.$('[data-testid="dm-message-scroller"]') : null;
    if (!next && !scroller && nowKey === key) return;
    observer.disconnect();
    scroller = next;
    key = nowKey;
    known = new Set();
    if (scroller) {
      known = await XT.index.load(key);
      style(scroller);
      observer.observe(scroller, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-dm-item-key'] });
      apply();
    }
    changed(scroller ? known.size : null);
  }

  XT.index.onChange((changedKey, ids) => {
    if (changedKey !== key) return;
    known = new Set(ids);
    apply();
    changed(known.size);
  });

  XT.marks = {
    start(onState) {
      changed = onState || changed;
      tick();
      setInterval(tick, 800);
    },
    show(value) {
      enabled = value;
      apply();
    },
    key: () => key,
  };
})();
