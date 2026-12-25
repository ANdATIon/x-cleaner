// İkili doğrulama: arşivdeki (ya da ilk taramadaki) mesajları sohbetle tek tek eşleştirir,
// sonra bir kez daha tarayıp eşleşme dışında kalan var mı bakar. HİÇBİR ŞEY SİLMEZ.
// Sonuç dosyaya indirilebilir; aynı dosya sonradan yeniden taramadan açılabilir.
// export.js'teki okuma/tarama yardımcılarını kullanır.
(() => {
  'use strict';
  const XT = (window.XT = window.XT || {});
  const T = XT.t;
  const HOST = 'xt-eslestirme-host';
  const WINDOW = 40; // odaktaki kartın her iki yanında en çok bu kadar kart çizilir
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let current = null; // son doğrulama ekranı: kapatılsa da sonuç burada durur

  const CSS = `
    :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; font: 14px/1.4 system-ui, sans-serif; color: #e7e9ea; }
    :host(.dock) { inset: 0 auto 0 0; width: min(420px, 45vw); box-shadow: 4px 0 24px #000c; }
    :host(.dock) .card { width: 92%; }
    :host(.dock) .heads { flex-direction: column; }
    :host(.dock) .steps { display: none; }
    .screen { position: absolute; inset: 0; display: flex; flex-direction: column; background: #0b0f14; }
    header { display: flex; gap: 8px; align-items: center; padding: 10px 16px; border-bottom: 1px solid #2f3336; flex-wrap: wrap; }
    header b { flex: 1; font-size: 16px; }
    button, label.file { background: #273340; color: inherit; border: 1px solid #38444d; border-radius: 8px; padding: 6px 12px; cursor: pointer; font: inherit; }
    button.main, label.file { background: #1d9bf0; border-color: #1d9bf0; }
    .steps { display: flex; gap: 6px; padding: 8px 16px; flex-wrap: wrap; }
    .step { padding: 3px 10px; border-radius: 999px; background: #1a222c; color: #71767b; }
    .step.now { background: #1d9bf0; color: #fff; }
    .step.done { background: #12351f; color: #4ade80; }
    .heads { display: flex; justify-content: space-between; padding: 6px 16px; border-bottom: 1px solid #2f3336; font-weight: 600; }
    .banner { margin: 8px 16px; padding: 10px 14px; border-radius: 10px; background: #1a222c; }
    .banner.ok { background: #12351f; color: #4ade80; font-weight: 600; }
    .banner.bad { background: #3b1d12; color: #fdba74; font-weight: 600; }
    .list { position: relative; flex: 1; overflow: auto; overflow-anchor: none; display: flex; flex-direction: column; gap: 6px; padding: 10px 16px 40px; }
    .card { display: flex; gap: 10px; align-items: flex-start; width: 46%; flex: none; box-sizing: border-box; padding: 7px 10px;
            border: 2px solid #2f3336; border-radius: 12px; background: #161c24; cursor: pointer; transition: border-color .2s, background .2s; }
    .card.own { align-self: flex-end; }
    .card.selected { outline: 3px solid #facc15; outline-offset: 1px; }
    .badge { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: #2f3336; font-weight: 700; }
    .meta { color: #8b98a5; font-size: 11px; }
    .text { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 4.2em; overflow: hidden; }
    .card[data-state="ok1"] { border-color: #22c55e; }
    .card[data-state="ok1"] .badge { background: #22c55e; color: #052e13; }
    .card[data-state="ok2"] { border-color: #22c55e; background: #0f2a1a; }
    .card[data-state="ok2"] .badge { background: #22c55e; color: #052e13; }
    .card.hit[data-state="ok1"] .badge { animation: pop .35s; }
    .card.hit[data-state="ok2"] .badge { animation: pop2 .35s; }
    .card[data-state="extra"], .card[data-state="alive"] { border-color: #ef4444; background: #2c1215; }
    .card[data-state="extra"] .badge, .card[data-state="alive"] .badge { background: #ef4444; }
    .card[data-state="gone"] { border-color: #536471; opacity: .75; }
    .card[data-state="gone"] .text { text-decoration: line-through; }
    .card[data-state="gone"] .why { color: #8b98a5; }
    .card[data-state="missing"], .card[data-state="changed"], .card[data-state="once"] { border-color: #f59e0b; background: #2b2110; }
    .card[data-state="missing"] .badge, .card[data-state="changed"] .badge, .card[data-state="once"] .badge { background: #f59e0b; color: #241700; }
    .why { color: #fdba74; font-size: 12px; }
    @keyframes pop { 0% { transform: scale(.3) } 60% { transform: scale(1.4) } 100% { transform: scale(1) } }
    @keyframes pop2 { 0% { transform: scale(.6) } 60% { transform: scale(1.4) } 100% { transform: scale(1) } }
    [hidden] { display: none !important; }
  `;

  // gone: programın sildiği, sohbette de olmayan (beklenen). alive: silindi denip hâlâ duran (sorun).
  const MARK = { wait: '○', ok1: '✓', ok2: '✓✓', extra: '+', missing: '?', changed: '≠', once: '!', gone: '⌫', alive: '!' };
  const fine = (state) => state === 'ok2' || state === 'gone';
  const WHY = {
    gone: T`Bu mesaj silindi.`,
    alive: T`Silindi diye işaretliydi ama sohbette hâlâ duruyor.`,
    extra: T`Eşleşme dışı: listede yoktu, sohbette bulundu.`,
    missing: T`Listede var ama sohbette bulunamadı.`,
    changed: T`Sohbetteki hali listedekinden farklı.`,
    once: T`İki taramanın yalnız birinde görüldü.`,
  };

  const key = (m) => [m.own, m.time, m.body.replace(/\s+/g, ' ').trim(), m.attachments].join('|');
  const live = (m) => ({ id: m.id, own: m.own, time: m.time, body: m.body, attachments: m.images.length + m.media.length });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Hem arşiv (X-Archive) hem kayıtlı sonuç (X-Verification) dosyasını okur.
  function parseArchive(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const list = [...doc.querySelectorAll('main .msg')].map((el) => {
      const bubble = el.querySelector('.bubble');
      return {
        id: el.dataset.id || '',
        own: el.classList.contains('own'),
        time: el.querySelector('.meta')?.textContent.split(' · ').find((p) => /^\d{1,2}:\d{2}/.test(p)) || '',
        body: [...bubble.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(),
        attachments: bubble.querySelectorAll(':scope > img, :scope > i').length,
        state: el.dataset.state || '',
        found: el.dataset.live === '1',
        gone: !!el.querySelector('.gone'),
      };
    });
    if (!list.length) throw new Error(T`Bu dosyada mesaj yok. "X-Archive_…" ya da "X-Verification_…" dosyasını seç.`);
    return {
      title: doc.querySelector('h1')?.textContent || '',
      summary: doc.querySelector('.summary')?.textContent || '',
      saved: list.every((m) => m.state),
      list,
    };
  }

  // Sonuç dosyası: tek başına açılır; panelden yeniden yüklenirse kartlar sohbette gösterilebilir.
  function reportHtml(title, cards, summary) {
    const rows = cards.map((c) => {
      const mark = `${MARK[c.state]} ${WHY[c.state] || ''}`.trim();
      const meta = [`${c.m.own ? T`Sen` : T`Karşı`} #${c.n}`, c.m.time, mark].filter(Boolean).join(' · ');
      return `<div class="msg ${c.m.own ? 'own' : 'other'}" data-id="${esc(c.liveId || c.m.id)}" data-live="${c.liveId ? 1 : 0}" data-state="${c.state}"><div class="bubble">${esc(c.m.body)}${'<i>[+]</i>'.repeat(c.m.attachments)}</div><div class="meta">${esc(meta)}</div></div>`;
    });
    return `<!doctype html>
<html lang="${XT.lang}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} – ${T`doğrulama sonucu`}</title>
<style>
  body { margin: 0; background: #000; color: #e7e9ea; font: 14px/1.4 system-ui, sans-serif; }
  header { position: sticky; top: 0; z-index: 1; background: #000e; border-bottom: 1px solid #2f3336; padding: 12px 16px; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  .summary { color: #8b98a5; margin: 0 0 8px; }
  button, input { font: inherit; color: inherit; background: #16181c; border: 1px solid #2f3336; border-radius: 999px; padding: 5px 12px; }
  button.on { background: #1d9bf0; }
  main { max-width: 900px; margin: 0 auto; padding: 12px; display: flex; flex-direction: column; gap: 6px; }
  .msg { width: 60%; box-sizing: border-box; border: 2px solid #22c55e; background: #0f2a1a; border-radius: 12px; padding: 7px 10px;
         content-visibility: auto; contain-intrinsic-size: auto 60px; }
  .msg.own { align-self: flex-end; }
  .msg:not([data-state="ok2"]) { border-color: #f59e0b; background: #2b2110; }
  .msg[data-state="extra"], .msg[data-state="alive"] { border-color: #ef4444; background: #2c1215; }
  .msg[data-state="gone"] { border-color: #536471; background: #161c24; opacity: .75; }
  .msg[data-state="gone"] .bubble { text-decoration: line-through; }
  .bubble { white-space: pre-wrap; overflow-wrap: anywhere; }
  .meta { color: #8b98a5; font-size: 11px; }
  [hidden] { display: none !important; }
</style></head><body>
<header>
  <h1>${esc(title)}</h1>
  <p class="summary">${esc(summary)}</p>
  <p class="summary">${esc(T`Bir mesajı sohbette görmek için: X'te sohbeti aç → İkili doğrulama → bu dosyayı seç → karta tıkla.`)}</p>
  <button class="on" data-f="">${T`Hepsi`}</button> <button data-f="bad">${T`Yalnız sorunlar`}</button> <button data-f="own">${T`Benim`}</button> <button data-f="other">${T`Karşı taraf`}</button>
  <input type="search" placeholder="${T`Ara`}">
</header>
<main>
${rows.join('\n')}
</main>
<script>
  let filter = '';
  const search = document.querySelector('input');
  const apply = () => {
    const q = search.value.toLocaleLowerCase('${XT.lang}');
    document.querySelectorAll('.msg').forEach((m) => {
      const out = filter === 'bad' ? m.dataset.state === 'ok2' || m.dataset.state === 'gone' : !!filter && !m.classList.contains(filter);
      m.hidden = out || (!!q && !m.textContent.toLocaleLowerCase('${XT.lang}').includes(q));
    });
  };
  search.oninput = apply;
  document.querySelectorAll('button').forEach((b) => (b.onclick = () => {
    filter = b.dataset.f;
    document.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    apply();
  }));
</script>
</body></html>`;
  }

  function save(view) {
    const safe = view.title.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 30).replace(/^_+|_+$/g, '') || T`Sohbet`;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const url = URL.createObjectURL(
      new Blob([reportHtml(view.title, view.cards, view.summary)], { type: 'text/html;charset=utf-8' }),
    );
    const link = view.host.ownerDocument.createElement('a'); // ayrı penceredeyse indirme orada başlar
    link.href = url;
    link.download = `X-Verification_${safe}_${stamp}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // Kaydedilmemiş sonuç varken sayfa yenilenir ya da kapatılırsa tarayıcı sorar.
  const guard = (event) => {
    event.preventDefault();
    event.returnValue = '';
  };
  function setSaved(view, saved) {
    view.saved = saved;
    window[saved ? 'removeEventListener' : 'addEventListener']('beforeunload', guard);
  }

  function h(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  // Ekran. Binlerce mesajda da tarayıcı kilitlenmesin diye yalnız odaktaki kartın çevresi
  // çizilir, sayaçlar baştan sayılmadan güncellenir ve hiçbir iş tek seferde birikmez.
  function createView(title) {
    current?.discard();
    document.getElementById(HOST)?.remove();
    const host = h('div');
    host.id = HOST;
    const root = host.attachShadow({ mode: 'open' });
    ['keydown', 'keyup', 'keypress'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));

    const screen = h('div', 'screen');
    const header = h('header');
    const button = (text, hidden = false) => {
      const b = h('button', '', text);
      b.hidden = hidden;
      return b;
    };
    const saveButton = button(T`⬇ Sonucu indir`, true);
    saveButton.className = 'main';
    const pop = button(T`⧉ Ayrı pencere`);
    const full = button(T`⛶ Tam ekran`, true);
    const first = button(T`⤒ Başa`);
    const end = button(T`⤓ Sona`);
    const only = button(T`Yalnız sorunlar`);
    const again = button(T`Yeni doğrulama`, true);
    const stop = button(T`Durdur`);
    const close = button(T`Kapat`);
    header.append(h('b', '', T`İkili doğrulama · ${title}`), saveButton, pop, full, first, end, only, again, stop, close);
    const steps = h('div', 'steps');
    [T`① Liste`, T`② Eşleştirme`, T`③ Yeniden tarama`, T`④ Sonuç`].forEach((t) => steps.append(h('span', 'step', t)));
    const heads = h('div', 'heads');
    const headOther = h('span');
    const headOwn = h('span');
    heads.append(headOther, headOwn);
    const banner = h('div', 'banner');
    const list = h('div', 'list');
    screen.append(header, steps, heads, banner, list);
    const style = h('style');
    style.textContent = CSS;
    root.append(style, screen);
    document.documentElement.appendChild(host);

    const view = {
      host, root, title, path: location.pathname, cards: [], onPick: null,
      done: false, saved: false, popup: null, selected: null, seek: 0, summary: '',
    };
    const counts = { true: {}, false: {} }; // ekrana yansımış durumlar
    const queue = []; // sırasını bekleyen işaretler: [kart, durum]
    let rendered = [];
    let from = 0;
    let focus = 0;
    let filtered = false;
    let timer = 0;
    let pending = 0;
    let sure = 0;

    const items = () => (filtered ? view.cards.filter((c) => !fine(c.shown)) : view.cards);
    const bump = (card, state, by) => (counts[card.m.own][state] = (counts[card.m.own][state] || 0) + by);

    function writeHeads() {
      for (const [own, el, name] of [
        [false, headOther, T`Gelenler`],
        [true, headOwn, T`Benim mesajlarım`],
      ]) {
        const get = (s) => counts[own][s] || 0;
        const total = Object.values(counts[own]).reduce((a, b) => a + b, 0);
        const problems = total - get('wait') - get('ok1') - get('ok2') - get('gone');
        const gone = get('gone') ? T` · silinen ${get('gone')}` : '';
        el.textContent = `${name}: ${total} · ✓ ${get('ok1') + get('ok2')} · ✓✓ ${get('ok2')}${gone}${problems ? T` · sorun ${problems}` : ''}`;
      }
    }

    function paint(card) {
      card.el.dataset.state = card.shown;
      card.el.querySelector('.badge').textContent = MARK[card.shown];
      card.el.querySelector('.why').textContent = WHY[card.shown] || '';
    }

    function build(card) {
      const el = h('div', `card ${card.m.own ? 'own' : 'other'}${card === view.selected ? ' selected' : ''}`);
      const label = [`${card.m.own ? T`Sen` : T`Karşı`}${card.n ? ` #${card.n}` : ''}`, card.m.time].filter(Boolean).join(' · ');
      const content = h('div');
      content.append(
        h('div', 'meta', label),
        h('div', 'text', card.m.body || (card.m.attachments ? T`[görsel / ek]` : '')),
        h('div', 'why'),
      );
      el.append(h('span', 'badge'), content);
      el.onclick = () => view.onPick?.(card);
      card.el = el;
      paint(card);
      return el;
    }

    function draw(index) {
      const all = items();
      from = Math.max(0, Math.min(index - WINDOW, all.length - 2 * WINDOW));
      rendered.forEach((c) => (c.el = null));
      rendered = all.slice(from, from + 2 * WINDOW);
      list.replaceChildren(...rendered.map(build));
    }

    // İşaretlenen kartı görünür tutar.
    function follow(card) {
      const i = card.el ? rendered.indexOf(card) : -1;
      const nearEdge = (i < 8 && from > 0) || (i > rendered.length - 9 && from + rendered.length < view.cards.length);
      if (i < 0 || nearEdge) {
        focus = view.cards.indexOf(card);
        draw(focus);
      }
      list.scrollTop = card.el.offsetTop - list.clientHeight / 2;
    }

    function apply(card, state) {
      bump(card, card.shown, -1);
      bump(card, state, 1);
      card.shown = state;
    }

    // İşaretler sırayla yansır: tık, tık, tık. Sıra uzarsa ya da sekme arkadaysa
    // fazlası animasyonsuz, toplu uygulanır.
    function tick() {
      timer = 0;
      const excess = queue.length - (document.hidden ? 0 : 40);
      if (excess > 0) {
        for (const [card, state] of queue.splice(0, excess)) {
          apply(card, state);
          if (card.el) paint(card);
        }
      }
      const next = queue.shift();
      if (next) {
        const [card, state] = next;
        apply(card, state);
        if (!filtered) {
          follow(card);
          paint(card);
          card.el.classList.add('hit');
        } else if (card.el) paint(card);
      }
      writeHeads();
      if (queue.length) timer = setTimeout(tick, 40);
    }

    view.renumber = () => {
      clearTimeout(pending);
      pending = 0;
      const n = { true: 0, false: 0 };
      for (const c of view.cards) c.n = ++n[c.m.own];
      draw(focus);
      writeHeads();
    };

    // where: { after: kart } ya da { before: kart }; yoksa sona eklenir.
    view.add = (m, where = {}) => {
      const card = { m, liveId: null, state: 'wait', shown: 'wait', n: 0, el: null };
      if (where.after) view.cards.splice(view.cards.indexOf(where.after) + 1, 0, card);
      else if (where.before) view.cards.splice(view.cards.indexOf(where.before), 0, card);
      else focus = view.cards.push(card) - 1;
      bump(card, 'wait', 1);
      pending ||= setTimeout(view.renumber, 200); // liste kurulurken saniyede en çok beş çizim
      return card;
    };

    // card.state hemen değişir; ekrandaki işaret sırasını bekler.
    view.mark = (card, state) => {
      card.state = state;
      queue.push([card, state]);
      timer ||= setTimeout(tick, 0);
    };

    view.drain = async () => {
      while (queue.length || timer) await sleep(100);
    };

    view.step = (now) => {
      [...steps.children].forEach((s, i) => (s.className = `step${i + 1 < now ? ' done' : i + 1 === now ? ' now' : ''}`));
    };
    view.say = (text, kind = '') => {
      banner.className = `banner ${kind}`;
      banner.textContent = text;
    };

    view.select = (card) => {
      view.selected?.el?.classList.remove('selected');
      view.selected = card;
      card.el?.classList.add('selected');
    };
    // Ekranı sol kenara alır: sohbet görünür kalır, liste kapanmaz.
    view.dock = (on) => {
      host.classList.toggle('dock', on);
      full.hidden = !on;
      if (view.selected?.el) list.scrollTop = view.selected.el.offsetTop - list.clientHeight / 2;
    };
    view.hide = () => (host.style.display = 'none');
    view.show = () => {
      if (view.popup && !view.popup.closed) return view.popup.focus();
      view.popup = null;
      host.style.display = '';
      document.documentElement.appendChild(host);
    };
    view.discard = () => {
      setSaved(view, true);
      const popup = view.popup;
      view.popup = null;
      popup?.close();
      host.remove();
      if (current === view) current = null;
    };

    // Sonuç hazır: indirme açılır ve kartlar sohbette gösterilebilir.
    view.finish = (summary, kind, saved = false) => {
      view.done = true;
      view.summary = summary; // dosyaya yalnız sonuç yazılır, ekrana ipucu da eklenir
      view.say(`${summary}${saved ? '' : ` ${T`Kaybolmaması için "Sonucu indir"e bas.`}`} ${T`Karta tıklayınca sohbette gösterir.`}`, kind);
      saveButton.hidden = false;
      again.hidden = false;
      stop.hidden = true;
      setSaved(view, saved);
      view.onPick = (card) => reveal(view, card);
    };

    // Başlangıç sorusu: dosya mı, dosyasız mı.
    view.ask = () =>
      new Promise((resolve) => {
        const input = h('input');
        input.type = 'file';
        input.accept = '.html';
        input.hidden = true;
        const pick = h('label', 'file', T`Arşiv ya da sonuç dosyası seç`);
        pick.append(input);
        const fresh = h('button', '', T`Dosyasız başla (listeyi kendisi çıkarır)`);
        view.say(`${T`X-Archive dosyasıyla eşleştir, kayıtlı X-Verification sonucunu aç ya da dosyasız başla. Hiçbir mesaj silinmez.`} `);
        banner.append(pick, ' ', fresh);
        const done = (value) => {
          pick.remove();
          fresh.remove();
          resolve(value);
        };
        input.onchange = () => input.files[0] && done({ file: input.files[0] });
        fresh.onclick = () => done({});
        close.addEventListener('click', () => done(null), { once: true });
      });

    // Elle gezinirken kenara gelince çizilen aralık kayar; bakılan kart yerinde kalır.
    list.onscroll = () => {
      if (queue.length || XT.job?.running || !rendered.length) return;
      const up = list.scrollTop < 150 && from > 0;
      const down = list.scrollTop + list.clientHeight > list.scrollHeight - 150 && from + rendered.length < items().length;
      if (!up && !down) return;
      const anchor = up ? rendered[0] : rendered.at(-1);
      const offset = anchor.el.offsetTop - list.scrollTop;
      draw(items().indexOf(anchor));
      list.scrollTop = anchor.el.offsetTop - offset;
    };
    first.onclick = () => {
      draw(0);
      list.scrollTop = 0;
    };
    end.onclick = () => {
      draw(items().length - 1);
      list.scrollTop = list.scrollHeight;
    };
    only.onclick = () => {
      filtered = !filtered;
      only.classList.toggle('main', filtered);
      draw(0);
      list.scrollTop = 0;
    };
    saveButton.onclick = () => {
      save(view);
      setSaved(view, true);
    };
    full.onclick = () => view.dock(false);
    pop.onclick = () => {
      if (view.popup && !view.popup.closed) return view.popup.focus();
      const win = window.open('', 'xt-dogrulama', 'popup,width=560,height=860');
      if (!win) return view.say(T`Ayrı pencere engellendi: adres çubuğundan açılır pencereye izin ver.`, 'bad');
      view.dock(false);
      view.popup = win;
      win.document.title = T`İkili doğrulama · ${title}`;
      win.document.body.replaceChildren(host); // ekran o pencereye taşınır, sonuç aynı kalır
      win.addEventListener('pagehide', () => {
        if (view.popup !== win) return;
        view.popup = null;
        view.hide();
        document.documentElement.appendChild(host);
      });
    };
    again.onclick = () => {
      if (!view.saved && !sure) {
        again.textContent = T`Emin misin? Bu sonuç silinir`;
        sure = setTimeout(() => {
          sure = 0;
          again.textContent = T`Yeni doğrulama`;
        }, 4000);
        return;
      }
      view.discard();
      XT.log?.(T`Sonuç kapatıldı. Yeni doğrulama için "İkili doğrulama"ya bas.`, 'info');
    };
    stop.onclick = () => {
      if (XT.job) XT.job.stop = true;
    };
    close.onclick = () => {
      if (!view.done) {
        if (XT.job) XT.job.stop = true;
        view.discard();
      } else if (view.popup) view.popup.close();
      else view.hide(); // sonuç durur; "İkili doğrulama" düğmesi geri getirir
    };
    writeHeads();
    return view;
  }

  // Kartın mesajını sohbette ortaya getirip çerçeveler. Liste kapanmaz.
  async function reveal(view, card) {
    if (XT.job?.running) return;
    view.select(card);
    if (location.pathname !== view.path) return view.say(T`Bu sonuç başka bir sohbete ait. Önce o sohbeti aç.`, 'bad');
    let target = card;
    if (!target.liveId) {
      const i = view.cards.indexOf(card);
      target = view.cards.slice(0, i).reverse().find((c) => c.liveId) || view.cards.slice(i + 1).find((c) => c.liveId);
      if (!target) return;
    }
    let chat;
    try {
      chat = XT.archive.openChat();
    } catch (error) {
      return view.say(error.message, 'bad');
    }
    const order = new Map(view.cards.map((c, i) => [c.liveId, i]));
    const goal = order.get(target.liveId);
    if (!view.popup) view.dock(true);
    const seek = ++view.seek; // yeni bir karta tıklanınca önceki arama bırakılır
    for (let step = 0; step < 300 && seek === view.seek; ) {
      if (document.hidden) {
        await sleep(300); // sekme arkadayken X listeyi güncellemez
        continue;
      }
      step++;
      const found = [...chat.scroller.querySelectorAll('[data-dm-item-key]')];
      const item = found.find((i) => i.getAttribute('data-dm-item-key') === target.liveId);
      if (item) {
        chat.move(-1);
        item.scrollIntoView({ block: 'center' });
        const row = item.querySelector('[data-dm-message-row]') || item;
        row.style.outline = '3px solid #facc15';
        setTimeout(() => (row.style.outline = ''), 8000);
        return;
      }
      const seen = found.map((i) => order.get(i.getAttribute('data-dm-item-key'))).filter((n) => n !== undefined);
      // Uzaktaysa ortalama mesaj yüksekliğinden kestirip atlar, yaklaşınca örtüşen küçük adımlar.
      if (seen.length) {
        const gap = goal - seen.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
        const { clientHeight, scrollHeight } = chat.scroller;
        chat.move(Math.abs(gap) > 25 ? gap * (scrollHeight / view.cards.length) : Math.sign(gap || -1) * clientHeight * 0.6);
      }
      await sleep(300);
    }
  }

  function outcome(view) {
    const tally = (own) => {
      const side = view.cards.filter((c) => c.m.own === own && c.state !== 'gone');
      return { total: side.length, ok: side.filter((c) => c.state === 'ok2').length };
    };
    return {
      mine: tally(true),
      others: tally(false),
      gone: view.cards.filter((c) => c.state === 'gone').length,
      problems: view.cards.filter((c) => !fine(c.state)).length,
    };
  }

  async function run() {
    // Bitmiş bir sonuç varsa onu geri getir; kaydedilmemişse üzerine yazılmaz.
    if (current?.done && (current.path === location.pathname || !current.saved)) {
      current.show();
      if (current.path !== location.pathname) {
        current.say(T`Bu, önceki sohbetin sonucu. İndir ya da "Yeni doğrulama"ya bas, sonra bu sohbette başlat.`, 'bad');
      }
      return null;
    }
    const chat = XT.archive.openChat();
    const view = (current = createView(chat.title));
    const choice = await view.ask();
    if (!choice || chat.stopped()) {
      view.discard();
      return null;
    }

    // ① Liste
    view.step(1);
    if (choice.file) {
      view.say(T`Dosya okunuyor…`);
      let archive;
      try {
        archive = parseArchive(await choice.file.text());
      } catch (error) {
        view.say(error.message, 'bad');
        throw error;
      }
      const other = archive.title && archive.title !== chat.title;
      if (other) XT.log?.(T`Dikkat: bu dosya başka bir sohbete ait olabilir.`, 'err');
      if (archive.saved) {
        // Kayıtlı sonuç: yeniden tarama yok.
        for (const m of archive.list) {
          const card = view.add(m);
          if (m.found) card.liveId = m.id;
          view.mark(card, MARK[m.state] ? m.state : 'once');
        }
        await view.drain();
        view.renumber();
        view.step(5);
        const result = outcome(view);
        view.finish(archive.summary, result.problems || other ? 'bad' : 'ok', true);
        return { complete: true, ...result };
      }
      // Programın sildikleri (dosyada işaretli ya da kayıtta) "eksik" sayılmaz.
      const deleted = await XT.index.gone(XT.index.chatKey());
      archive.list.forEach((m) => view.add(deleted.has(m.id) ? { ...m, gone: true } : m));
      view.renumber();
      await XT.archive.toEnd(chat, 1);
    } else {
      view.say(T`Liste çıkarılıyor: sohbetin başına gidilip sonuna kadar okunuyor…`);
      await XT.archive.toEnd(chat, -1);
      await XT.archive.walk(chat, 1, (m) => {
        if (!m.note) view.add(live(m));
      });
      view.renumber();
    }

    const byId = new Map(view.cards.filter((c) => c.m.id).map((c) => [c.m.id, c]));
    const byKey = new Map();
    for (const card of view.cards) {
      const k = key(card.m);
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(card);
    }
    const found = new Map(); // sohbetteki kimlik → kart
    const link = (card, id) => {
      card.liveId = id;
      found.set(id, card);
    };
    const keepVisible = T`Uzun sohbette bu dakikalar sürer; X sekmesini önde tut (arkaya alınırsa bekler).`;

    // ② Eşleştirme: alttan yukarı.
    view.step(2);
    view.say(T`1. doğrulama: listedeki her mesaj sohbette aranıyor… ${keepVisible}`);
    let last = null;
    await XT.archive.walk(chat, -1, (entry) => {
      if (entry.note) return;
      const m = live(entry);
      let card = byId.get(m.id);
      // Silinmiş bir karta yalnız kimlikle eşleşilir: aynı yazılı yeni mesaj onun yerine geçmesin.
      if (!card || card.liveId) card = (byKey.get(key(m)) || []).filter((c) => !c.liveId && !c.m.gone).at(-1);
      if (card) {
        link(card, m.id);
        view.mark(card, card.m.gone ? 'alive' : key(card.m) === key(m) ? 'ok1' : 'changed');
      } else {
        card = view.add(m, last ? { before: last } : {});
        link(card, m.id);
        view.mark(card, 'extra');
      }
      last = card;
    });
    await view.drain();

    // ③ Yeniden tarama: yukarıdan aşağı.
    view.step(3);
    view.say(T`2. doğrulama: sohbet yeniden taranıyor, eşleşme dışı mesaj aranıyor… ${keepVisible}`);
    last = null;
    await XT.archive.walk(chat, 1, (entry) => {
      if (entry.note) return;
      let card = found.get(entry.id);
      if (!card) {
        card = view.add(live(entry), last ? { after: last } : view.cards.length ? { before: view.cards[0] } : {});
        link(card, entry.id);
        view.mark(card, 'extra');
      } else if (card.state === 'ok1') {
        view.mark(card, 'ok2');
      }
      last = card;
    });
    await view.drain();
    if (current !== view) return null; // tarama sürerken kapatıldı

    // ④ Sonuç
    const complete = !chat.stopped();
    if (complete) {
      for (const card of view.cards) {
        if (!card.liveId) view.mark(card, card.m.gone ? 'gone' : 'missing');
        else if (card.state === 'ok1') view.mark(card, 'once');
      }
    }
    await view.drain();
    view.renumber();
    view.step(complete ? 5 : 4);

    const result = outcome(view);
    const { mine, others, gone, problems } = result;
    const removed = gone ? T` Silinen: ${gone}.` : '';
    if (!complete) view.finish(T`Yarıda kesildi. Sonuç geçerli değil.`, 'bad');
    else if (!problems) {
      view.finish(T`✓✓ Hepsi eşleşti: senin ${mine.ok}/${mine.total}, gelen ${others.ok}/${others.total}. Eşleşme dışı mesaj yok.${removed}`, 'ok');
    } else {
      view.finish(
        T`${problems} mesajda sorun var (senin ${mine.ok}/${mine.total}, gelen ${others.ok}/${others.total} eşleşti). Tarama sırasında gelen yeni mesaj da sorun sayılır.${removed}`,
        'bad',
      );
    }
    return { complete, ...result };
  }

  XT.match = { run, parseArchive };
})();
