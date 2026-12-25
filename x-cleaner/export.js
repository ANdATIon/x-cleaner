// Açık sohbeti baştan sona okuyup tek dosyalık, sohbet görünümlü bir HTML arşivi yapar.
// HİÇBİR ŞEY SİLMEZ ve hiçbir yere veri göndermez. Diğer dosyalara bağlı değildir.
// Okuma ve tarama yardımcılarını ikili doğrulama (match.js) da kullanır.
(() => {
  'use strict';
  const XT = (window.XT = window.XT || {});
  const T = XT.t;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function find(selector) {
    const roots = [document];
    for (let i = 0; i < roots.length; i++) {
      const hit = roots[i].querySelector(selector);
      if (hit) return hit;
      for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
    }
    return null;
  }

  // Emojiler resim olarak gelebilir: alt metnini alır.
  const read = (el) =>
    !el
      ? ''
      : [...el.childNodes]
          .map((n) => (n.nodeType === 3 ? n.textContent : n.nodeName === 'IMG' ? n.alt : n.nodeName === 'BR' ? '\n' : read(n)))
          .join('');

  async function picture(img) {
    try {
      await Promise.race([img.decode(), sleep(3000)]);
      if (!img.naturalWidth) return null;
      const scale = Math.min(1, 1200 / img.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.85);
    } catch {
      return null;
    }
  }

  function isOwn(row) {
    const column = row.querySelector('[data-message-content-column]')?.getAttribute('data-message-content-column');
    if (column === 'sent') return true;
    if (column === 'received') return false;
    return row.classList.contains('justify-end');
  }

  async function readRow(row, pictures) {
    const time = [...row.querySelectorAll('span')]
      .filter((e) => !e.children.length && !e.closest('[data-message-content]'))
      .map((e) => e.textContent.trim())
      .find((t) => /^\d{1,2}:\d{2}(\s?[ap]m)?$/i.test(t));
    const quoteBox = row.querySelector('[data-testid="message-reply-quote"]');
    const quote = quoteBox && {
      who: read(quoteBox.querySelector('[data-testid="message-quote-header"]')).trim(),
      text: read(quoteBox.querySelector('[data-testid="message-quote-chip"]')).trim(),
    };
    const images = [];
    for (const img of row.querySelectorAll('img')) {
      if (img.getBoundingClientRect().width > 80) images.push(pictures ? await picture(img) : null);
    }
    const media = [row.querySelector('video') && T`video`, row.querySelector('audio') && T`sesli mesaj`].filter(Boolean);
    let body = read(row.querySelector('[data-message-text]')).trim();
    if (!body && !images.length && !media.length) body = read(row.querySelector('[data-message-content]')).trim();
    return {
      own: isOwn(row),
      time: time || '',
      body,
      quote,
      images,
      media,
      status: read(row.querySelector('[data-testid="message-status-line"]')).trim(),
    };
  }

  function openChat() {
    const scroller = find('[data-testid="dm-message-scroller"]');
    if (!scroller) throw new Error(T`Açık sohbet bulunamadı.`);
    const path = location.pathname;
    return {
      scroller,
      title: find('[data-testid="dm-conversation-username"]')?.textContent.trim() || T`Sohbet`,
      stopped: () => !!XT.job?.stop || location.pathname !== path,
      // X en alttayken kaydırmayı geri alır; öncesinde fare tekeri olayı gerekir.
      move(delta) {
        scroller.dispatchEvent(new WheelEvent('wheel', { deltaY: delta, bubbles: true, cancelable: true, composed: true }));
        scroller.scrollBy(0, delta);
      },
    };
  }

  // Sekme arkadayken ya da pencere çizilmiyorken X listeyi güncellemez; yarım arşiv "tamam"
  // sanılmasın diye ekranın geri gelmesi beklenir. Beklediyse true döner.
  const painting = () =>
    Promise.race([new Promise((r) => requestAnimationFrame(() => r(true))), sleep(1500).then(() => false)]);

  async function awake(chat) {
    let waited = false;
    while (!chat.stopped() && (document.hidden || !(await painting()))) {
      waited = true;
      await sleep(500);
    }
    return waited;
  }

  const rendered = (chat) => [...chat.scroller.querySelectorAll('[data-dm-item-key]')];
  const keyOf = (item) => item.getAttribute('data-dm-item-key');
  const atEnd = (s, direction) =>
    direction < 0 ? s.scrollTop < 5 : s.scrollTop + s.clientHeight > s.scrollHeight - 5;

  // Yeni görünüm oturana kadar bekler: satırlar çizilsin, metinleri ve görselleri gelsin.
  // Sabit bekleme yerine içerik iki okumada aynı kalınca devam eder.
  async function settle(chat) {
    const started = Date.now();
    let before = null;
    let changed = started;
    await Promise.race([new Promise((r) => requestAnimationFrame(r)), sleep(250)]);
    while (Date.now() - started < 2500 && !chat.stopped()) {
      await sleep(60);
      const items = rendered(chat);
      const pending = items.some(
        (item) =>
          (!item.textContent.trim() && !item.querySelector('img, video, audio')) ||
          item.querySelector('[role="progressbar"]') ||
          [...item.querySelectorAll('img')].some((img) => !img.complete && img.loading !== 'lazy'),
      );
      const now = items
        .map((i) => `${keyOf(i)}:${i.getElementsByTagName('*').length}:${i.textContent.length}`)
        .join();
      if (now !== before) {
        before = now;
        changed = Date.now();
      } else if (!pending || Date.now() - changed > 600) {
        return; // bekleyen bir şey 600 ms boyunca hiç kıpırdamadıysa daha fazla beklenmez
      }
    }
  }

  // direction -1: en başa, +1: en sona. Doğrudan uca atlar; eski mesajlar parça parça
  // yüklendiği için liste uzadıkça yeniden atlar, bir süre uzamayınca durur.
  async function toEnd(chat, direction, enough) {
    const { scroller } = chat;
    const patience = direction < 0 ? 9000 : 2000;
    let height = scroller.scrollHeight;
    let since = Date.now();
    let nudged = false;
    while (!chat.stopped() && !enough?.()) {
      if (await awake(chat)) since = Date.now();
      if (!atEnd(scroller, direction)) chat.move(direction * 1e7);
      await sleep(100);
      // Yalnız uzama "yükleniyor" demektir. Kısalma (silinen mesaj, yeniden ölçme) sayılırsa,
      // başka bir yerden silme sürerken bu bekleme hiç bitmez.
      const grew = scroller.scrollHeight > height;
      height = scroller.scrollHeight;
      if (grew) {
        since = Date.now();
        nudged = false;
      } else if (Date.now() - since > patience) {
        break;
      } else if (direction < 0 && !nudged && Date.now() - since > patience / 2) {
        chat.move(300); // yükleme takıldıysa bir kez dürt
        nudged = true;
      }
    }
  }

  // Bulunulan uçtan diğerine yürür; her kaydı bir kez visit() ile verir. Her adımda çizili
  // en uzak satıra atlar; yeni görünümde öncekinden hiçbir satır yoksa (atlama olmasın diye) geri döner.
  async function walk(chat, direction, visit, pictures = false) {
    const { scroller } = chat;
    const seen = new Set();
    const patience = direction < 0 ? 9000 : 3000;
    let since = Date.now();
    let previous = new Set();
    let retreats = 0;
    let nudged = false;
    await settle(chat);
    while (!chat.stopped()) {
      if (await awake(chat)) since = Date.now();
      const items = rendered(chat).sort((a, b) => direction * (a.dataset.index - b.dataset.index));
      const ids = items.map(keyOf);
      if (previous.size && ids.length && !ids.some((id) => previous.has(id)) && retreats < 12) {
        retreats++;
        chat.move(-direction * scroller.clientHeight * 0.75);
        await settle(chat);
        continue;
      }
      retreats = 0;

      for (const item of items) {
        const id = keyOf(item);
        if (seen.has(id)) continue;
        const row = item.querySelector('[data-dm-message-row]');
        const note = row ? '' : item.innerText.trim();
        if (!row && !note) continue;
        seen.add(id);
        since = Date.now();
        nudged = false;
        visit(row ? { id, ...(await readRow(row, pictures)) } : { id, note });
      }
      // Yalnız uçtayken biter; yolda takılırsa 30 sn sonra vazgeçer.
      if (Date.now() - since > (atEnd(scroller, direction) ? patience : 30000)) break;
      if (!items.length) {
        await sleep(100);
        continue;
      }
      previous = new Set(ids);

      if (atEnd(scroller, direction)) {
        await sleep(100); // eski mesajlar yükleniyor olabilir
        if (direction < 0 && !nudged && Date.now() - since > patience / 2) {
          chat.move(300);
          nudged = true;
        }
        continue;
      }
      const view = scroller.getBoundingClientRect();
      const far = items.at(-1).getBoundingClientRect();
      const reach = direction > 0 ? far.top - view.top : view.bottom - far.bottom;
      chat.move(direction * Math.max(scroller.clientHeight * 0.5, reach));
      await settle(chat);
    }
  }

  // Silme ve arama için tek adım: çizili en uzak satıra atlar, görünüm oturunca döner.
  // Uçtaysa yeni satır gelmesini bekler. false: bu yönde başka bir şey yok.
  async function step(chat, direction) {
    const { scroller } = chat;
    await awake(chat);
    const before = new Set(rendered(chat).map(keyOf));
    const fresh = () => rendered(chat).some((i) => !before.has(keyOf(i)));
    const top = scroller.scrollTop;

    if (!atEnd(scroller, direction)) {
      const items = rendered(chat).sort((a, b) => direction * (a.dataset.index - b.dataset.index));
      const view = scroller.getBoundingClientRect();
      const far = items.at(-1)?.getBoundingClientRect();
      const reach = far ? (direction > 0 ? far.top - view.top : view.bottom - far.bottom) : 0;
      chat.move(direction * Math.max(scroller.clientHeight * 0.5, reach));
      await settle(chat);
      // Aradan satır atlanmasın: yeni görünümde öncekinden hiçbir şey yoksa geri dönülür.
      for (let i = 0; i < 12 && before.size && !chat.stopped(); i++) {
        const now = rendered(chat).map(keyOf);
        if (!now.length || now.some((id) => before.has(id))) break;
        chat.move(-direction * scroller.clientHeight * 0.75);
        await settle(chat);
      }
      if (fresh() || Math.abs(scroller.scrollTop - top) > 5) return true;
    }

    // Uçtayız. İlerleme yalnız yeni satır ya da uzayan listedir; konum değişmesi sayılmaz.
    const patience = direction < 0 ? 9000 : 3000;
    const height = scroller.scrollHeight;
    let since = Date.now();
    let nudged = false;
    while (!chat.stopped() && Date.now() - since < patience) {
      await sleep(100);
      if (await awake(chat)) since = Date.now();
      if (fresh() || scroller.scrollHeight !== height) {
        await settle(chat);
        return true;
      }
      if (direction < 0 && !nudged && Date.now() - since > patience / 2) {
        chat.move(300); // yükleme takıldıysa bir kez dürt, sonra aynı yere dön
        await settle(chat);
        chat.move(-1e7);
        await settle(chat);
        nudged = true;
      }
    }
    return false;
  }

  // Kestirme atlama (arşivden silerken): atla, görünümün oturmasını bekle.
  async function hop(chat, delta) {
    await awake(chat);
    chat.move(delta);
    await settle(chat);
  }

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function item(m) {
    if (m.note) return `<div class="note">${esc(m.note)}</div>`;
    const quote = m.quote ? `<div class="quote"><b>${esc(m.quote.who)}</b><br>${esc(m.quote.text)}</div>` : '';
    const images = m.images.map((src) => (src ? `<img src="${src}" alt="">` : `<i>[${T`görsel alınamadı`}]</i>`)).join('');
    const media = m.media.map((kind) => `<i>[${kind}]</i>`).join('');
    const meta = [m.time, m.status].filter(Boolean).map(esc).join(' · ');
    return `<div class="msg ${m.own ? 'own' : 'other'}" data-id="${esc(m.id)}"><div class="bubble">${quote}${esc(m.body)}${images}${media}</div><div class="meta">${meta}</div></div>`;
  }

  // Eski arşiv başka bir dilde yazılmış olabilir: her dildeki hali tanınır.
  const NUMBERED = new RegExp(`^(?:${[...XT.i18n.all('Sen'), ...XT.i18n.all('Karşı')].join('|')}) #\\d+$|^#[0-9a-z]{6}$`);

  // Sıra numaralarını, kısa kodları ve başlıktaki sayıları yazar.
  function renumber(html, when, complete) {
    let own = 0;
    let other = 0;
    const out = html.replace(
      /(<div class="msg (own|other)" data-id="([^"]*)">[\s\S]*?<div class="meta">)([^<]*)(<\/div><\/div>)/g,
      (all, head, side, id, meta, tail) => {
        const number = side === 'own' ? `${T`Sen`} #${++own}` : `${T`Karşı`} #${++other}`;
        const rest = meta.split(' · ').filter((p) => p && !NUMBERED.test(p));
        return head + [number, ...rest, `#${XT.index.code(id)}`].join(' · ') + tail;
      },
    );
    const summary = `${T`${own + other} mesaj · ${own} senin · ${other} karşı tarafın · ${esc(when.toLocaleString(XT.locale))}`}${complete ? '' : ` · ${T`YARIDA KESİLDİ`}`}`;
    return out.replace(/<small>[^<]*<\/small>/, () => `<small>${summary}</small>`);
  }

  const knownIds = (html) =>
    new Set([...html.matchAll(/<div class="msg (?:own|other)" data-id="([^"]+)">/g)].map((m) => m[1]));

  // Arşivden silmek için liste: eskiden yeniye, yalnız kimlik, taraf ve "silindi" işareti.
  function parse(html) {
    if (/<div class="msg [^>]*data-state=/.test(html)) throw new Error(T`Bu bir doğrulama sonucu. "X-Archive_…" dosyasını seç.`);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const list = [...doc.querySelectorAll('main .msg[data-id]')].map((el) => ({
      id: el.dataset.id,
      own: el.classList.contains('own'),
      gone: !!el.querySelector('.gone'),
    }));
    if (!list.length) throw new Error(T`Bu dosyada mesaj yok. "X-Archive_…" dosyasını seç.`);
    if (list.some((m) => !m.id)) throw new Error(T`Bu arşivde mesaj kimliği yok (eski biçim). "Baştan arşivle" ile yeniden al.`);
    return {
      list,
      chat: doc.querySelector('meta[name="x-chat"]')?.content || '',
      title: doc.querySelector('h1')?.textContent.trim() || T`Sohbet`,
    };
  }

  const GONE_CSS = '.msg:has(.gone) .bubble { opacity: .45; text-decoration: line-through; } .msg:has(.gone) .meta { color: #ff8a8a; }';

  // Silinen mesajları arşivde "Bu mesaj silindi" diye işaretler. Açılış etiketine dokunulmaz:
  // ekleme ve eşleştirme ona bakıyor.
  function markGone(html, ids) {
    const gone = new Set(ids);
    let marked = 0;
    let out = html.replace(
      /(<div class="msg (?:own|other)" data-id="([^"]*)"><div class="bubble">)([\s\S]*?<div class="meta">)([^<]*)(<\/div><\/div>)/g,
      (all, head, id, middle, meta, tail) => {
        if (!gone.has(id) || middle.startsWith('<b class="gone">')) return all;
        marked++;
        return `${head}<b class="gone"></b>${middle}${meta} · ${T`Bu mesaj silindi`}${tail}`;
      },
    );
    if (marked && !out.includes(GONE_CSS)) out = out.replace('</head>', () => `<style>${GONE_CSS}</style></head>`);
    return { html: out, marked };
  }

  // Arşivde olmayan mesajları doğru yerlerine ekler; eski içeriğe dokunmaz. list eskiden yeniye.
  function merge(html, list, when) {
    const known = knownIds(html);
    let out = html;
    let added = 0;
    let pending = [];
    let notes = []; // sıradaki yeni mesajın üstündeki tarih / sistem yazıları
    const place = (anchor) => {
      if (!pending.length) return;
      let at = anchor ? out.indexOf(`data-id="${anchor}">`) : -1;
      if (at >= 0) at = out.lastIndexOf('<div class="msg ', at);
      if (at < 0) {
        at = out.lastIndexOf('</main>');
        pending.unshift(`<div class="note">${esc(T`— ${when.toLocaleString(XT.locale)} tarihinde eklendi —`)}</div>`);
      }
      out = `${out.slice(0, at)}${pending.join('\n')}\n${out.slice(at)}`;
      pending = [];
    };
    for (const m of list) {
      if (m.note) notes.push(item(m));
      else {
        if (known.has(m.id)) place(m.id);
        else {
          pending.push(...notes, item(m));
          known.add(m.id);
          added++;
        }
        notes = [];
      }
    }
    place(null);
    const small = html.match(/<small>([^<]*)<\/small>/)?.[1] || '';
    const whole = !XT.i18n.all('YARIDA KESİLDİ').some((word) => small.includes(word));
    return { html: renumber(out, when, whole), added };
  }

  function page(title, list, when, complete) {
    const body = list.map(item).join('\n');
    const html = `<!doctype html>
<html lang="${XT.lang}"><head><meta charset="utf-8">
<meta name="x-chat" content="${esc(XT.index.chatKey() || '')}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} – ${T`sohbet arşivi`}</title>
<style>
  body { margin: 0; background: #000; color: #e7e9ea; font: 15px/1.4 system-ui, sans-serif; }
  header { position: sticky; top: 0; background: #000e; border-bottom: 1px solid #2f3336; padding: 12px 16px; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  header small { color: #71767b; display: block; margin-bottom: 8px; }
  button, input { font: inherit; color: inherit; background: #16181c; border: 1px solid #2f3336; border-radius: 999px; padding: 5px 12px; }
  button.on { background: #1d9bf0; }
  main { max-width: 680px; margin: 0 auto; padding: 12px; }
  .msg { display: flex; flex-direction: column; align-items: flex-start; margin: 6px 0; }
  .msg.own { align-items: flex-end; }
  .bubble { max-width: 75%; padding: 8px 14px; border-radius: 20px; background: #2f3336; white-space: pre-wrap; overflow-wrap: anywhere; }
  .own .bubble { background: #1d9bf0; color: #fff; }
  .meta { color: #71767b; font-size: 11px; margin-top: 2px; }
  .quote { border-left: 3px solid #fff8; padding-left: 8px; margin-bottom: 6px; opacity: .8; font-size: 13px; }
  .note { text-align: center; color: #71767b; font-size: 12px; margin: 18px 0; white-space: pre-line; }
  img { display: block; max-width: 100%; border-radius: 12px; }
  [hidden] { display: none !important; }
</style></head><body>
<header>
  <h1>${esc(title)}</h1>
  <small></small>
  <button class="on" data-f="">${T`Hepsi`}</button> <button data-f="own">${T`Benim`}</button> <button data-f="other">${T`Karşı taraf`}</button>
  <input type="search" placeholder="${T`Ara`}">
</header>
<main>
${body}
</main>
<script>
  let side = '';
  const search = document.querySelector('input');
  const apply = () => {
    const q = search.value.toLocaleLowerCase('${XT.lang}');
    document.querySelectorAll('.msg').forEach((m) => {
      m.hidden = (side && !m.classList.contains(side)) || (q && !m.textContent.toLocaleLowerCase('${XT.lang}').includes(q));
    });
    document.querySelectorAll('.note').forEach((n) => (n.hidden = !!(side || q)));
  };
  search.oninput = apply;
  document.querySelectorAll('button').forEach((b) => (b.onclick = () => {
    side = b.dataset.f;
    document.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    apply();
  }));
</script>
</body></html>`;
    return renumber(html, when, complete);
  }

  function download(content, title, now) {
    const safe = title.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 30).replace(/^_+|_+$/g, '') || 'sohbet';
    const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const name = `X-Archive_${safe}_${stamp}.html`;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return name;
  }

  // Var olan arşive ekler. full değilse aşağıdan yukarı okur ve arşivdeki 30 mesaj art arda
  // görülünce durur: yalnız yeniler okunur.
  async function append(old, { full = false, progress } = {}) {
    if (/<div class="msg [^>]*data-state=/.test(old)) throw new Error(T`Bu bir doğrulama sonucu. "X-Archive_…" dosyasını seç.`);
    const known = knownIds(old);
    if (!known.size) throw new Error(T`Bu dosyada mesaj kimliği yok (eski biçim). "Baştan arşivle"yi kullan.`);
    const key = XT.index.chatKey();
    const saved = old.match(/<meta name="x-chat" content="([^"]+)"/)?.[1];
    if (saved && saved !== key) throw new Error(T`Bu arşiv başka bir sohbetin.`);

    const chat = openChat();
    const list = [];
    let streak = 0;
    let hit = 0;
    const reader = { ...chat, stopped: () => (!full && streak >= 30) || chat.stopped() };
    await toEnd(chat, 1);
    await walk(
      reader,
      -1,
      (entry) => {
        list.push(entry);
        if (entry.note) return;
        if (known.has(entry.id)) {
          streak++;
          hit++;
        } else streak = 0;
        progress?.(list.length);
      },
      true,
    );
    if (chat.stopped()) return { stopped: true };
    if (!hit) throw new Error(T`Arşivdeki hiçbir mesaj bu sohbette görülmedi; yanlış dosya olabilir. Hiçbir şey değiştirilmedi.`);

    const now = new Date();
    let { html, added } = merge(old, list.reverse(), now);
    if (!saved) html = html.replace('<meta charset="utf-8">', (tag) => `${tag}\n<meta name="x-chat" content="${esc(key)}">`);
    const name = added ? download(html, chat.title, now) : '';
    const all = knownIds(html);
    await XT.index.add(key, all);
    return { added, name, total: all.size };
  }

  // Tüm sohbeti okuyup arşiv kaydıyla karşılaştırır. Kayıtta olup görülmeyen varsa ikinci kez bakar.
  async function check(progress) {
    const known = await XT.index.load(XT.index.chatKey());
    if (!known.size) throw new Error(T`Bu sohbet henüz arşivlenmedi.`);
    const chat = openChat();
    const seen = new Set();
    const visit = (entry) => {
      if (entry.note) return;
      seen.add(entry.id);
      progress?.(seen.size);
    };
    const unseen = () => [...known].filter((id) => !seen.has(id)).length;
    await toEnd(chat, 1);
    await walk(chat, -1, visit);
    if (unseen() && !chat.stopped()) await walk(chat, 1, visit);
    const missing = [...seen].filter((id) => !known.has(id)).length;
    return { complete: !chat.stopped(), messages: seen.size, missing, gone: unseen() };
  }

  async function run(progress) {
    const chat = openChat();
    const list = [];
    await toEnd(chat, -1);
    await walk(
      chat,
      1,
      (entry) => {
        list.push(entry);
        progress?.(list.length);
      },
      true,
    );
    const complete = !chat.stopped();
    const now = new Date();
    const name = download(page(chat.title, list, now, complete), chat.title, now);

    const messages = list.filter((m) => !m.note);
    const own = messages.filter((m) => m.own).length;
    await XT.index.add(XT.index.chatKey(), messages.map((m) => m.id));
    return { name, complete, messages: messages.length, own, others: messages.length - own };
  }

  XT.archive = { run, append, check, merge, knownIds, parse, markGone, download, openChat, toEnd, walk, step, hop };
})();
