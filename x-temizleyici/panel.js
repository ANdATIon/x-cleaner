// Sayfanın sağ üstündeki küçük kontrol paneli.
(() => {
  'use strict';
  const XT = window.XT;
  if (document.getElementById(XT.HOST_ID)) return;
  const T = XT.t;

  const host = document.createElement('div');
  host.id = XT.HOST_ID;
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <style>
    :host { all: initial; position: fixed; top: 10px; right: 10px; z-index: 2147483647; font: 13px/1.45 system-ui, sans-serif; color: #e7e9ea; }
    [hidden] { display: none !important; }
    .box { width: 280px; max-height: calc(100vh - 20px); overflow: auto; box-sizing: border-box; background: #16181c; border: 1px solid #2f3336; border-radius: 18px; padding: 12px; box-shadow: 0 10px 32px #000a; }
    header { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
    header b { flex: 1; font-size: 14px; }
    #lang { width: auto; padding: 2px 4px; font-size: 12px; }
    header small { color: #71767b; font-weight: 400; margin-left: 4px; }
    button, select, input { font: inherit; color: inherit; background: #202327; border: 1px solid #2f3336; border-radius: 10px; padding: 6px 10px; box-sizing: border-box; color-scheme: dark; }
    button { cursor: pointer; border-radius: 999px; }
    button:hover:not(:disabled) { filter: brightness(1.25); }
    button:disabled { opacity: .4; cursor: default; }
    select, input[type=date], input[type=text], .wide { width: 100%; }
    input[type=number] { width: 58px; padding: 6px 4px 6px 8px; }
    .row label { display: flex; gap: 6px; align-items: center; white-space: nowrap; }
    .primary { background: #1d9bf0; border-color: #1d9bf0; color: #fff; font-weight: 600; }
    .danger { background: #c9242e; border-color: #c9242e; color: #fff; font-weight: 600; flex: 1; }
    .quiet { background: transparent; }
    nav { display: flex; gap: 2px; background: #000; border-radius: 999px; padding: 3px; margin-bottom: 8px; }
    nav button { flex: 1; border: 0; background: transparent; }
    nav button.on { background: #2f3336; font-weight: 600; }
    .card { background: #000; border-radius: 12px; padding: 10px; margin-bottom: 8px; }
    .stack > * { display: block; margin-top: 7px; }
    .title { display: flex; justify-content: space-between; margin-bottom: 8px; font-weight: 600; }
    .title span, .muted { font-weight: 400; color: #71767b; }
    summary { cursor: pointer; font-weight: 600; }
    summary.muted { font-weight: 400; }
    .hint { color: #8b98a5; font-size: 12px; margin: 8px 0 0; }
    .row { display: flex; gap: 6px; align-items: center; justify-content: space-between; margin-top: 8px; }
    .check { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
    #busy { display: flex; gap: 8px; align-items: center; border: 1px solid #1d9bf0; }
    #status { flex: 1; font-size: 12px; word-break: break-word; }
    textarea { width: 100%; box-sizing: border-box; font: 11px monospace; margin-top: 8px; }
    #log { max-height: 140px; overflow: auto; font-size: 12px; word-break: break-word; }
    #log div { margin-top: 5px; }
    #log .ok { color: #00ba7c; } #log .err { color: #ff8a8a; } #log .info { color: #8b98a5; }
    a { color: #6cc4ff; }
  </style>
  <button id="open" hidden>🧹 X Temizleyici</button>
  <div class="box">
    <header><b>X Temizleyici<small>${XT.VERSION}</small></b><select id="lang" aria-label="Language">${XT.i18n.LANGS.map((l) => `<option value="${l}">${l.toUpperCase()}</option>`).join('')}</select><button id="min" class="quiet" title="${T`Küçült`}">–</button></header>
    <nav><button id="tab-chat" class="on">${T`Mesajlar`}</button><button id="tab-tweets">${T`Gönderiler`}</button></nav>
    <div id="busy" class="card" hidden><span id="status">${T`Çalışıyor…`}</span><button id="stop">${T`Durdur`}</button></div>

    <section id="chat">
      <div class="card">
        <div class="title">${T`Arşiv`} <span id="known">—</span></div>
        <button id="archive" class="primary wide">${T`Arşivle`}</button>
        <div id="ask" class="stack" hidden>
          <button id="add" class="primary wide">${T`Eski arşive yalnız yenileri ekle`}</button>
          <button id="full" class="quiet wide">${T`Baştan hepsini arşivle`}</button>
          <p class="hint">${T`Eklerken eski X-Arsiv_… dosyasını seç. Yeni bir dosya iner, eskisi durur.`}</p>
        </div>
        <label class="check"><input type="checkbox" id="marks" checked> ${T`Mesajların yanında ✓ göster`}</label>
        <div class="stack">
          <button id="check" class="quiet wide">${T`Tüm sohbeti kontrol et`}</button>
          <button id="add-all" class="quiet wide" hidden>${T`Eksikleri arşive ekle`}</button>
          <button id="match" class="quiet wide" title="${T`Arşivi sohbetle mesaj mesaj eşleştirir. Hiçbir şey silmez.`}">${T`İkili doğrulama`}</button>
        </div>
        <input type="file" id="file" accept=".html,text/html" hidden>
      </div>
      <details class="card">
        <summary>${T`Mesajları sil`}</summary>
        <div class="stack">
          <select id="who">
            <option value="mine">${T`Benim mesajlarım: herkesten`}</option>
            <option value="others">${T`Karşı tarafınkiler: yalnız benden`}</option>
          </select>
          <select id="order">
            <option value="newest">${T`Son mesajdan geriye`}</option>
            <option value="oldest">${T`İlk mesajdan ileriye`}</option>
            <option value="here-up">${T`Ekrandaki yerden geriye`}</option>
            <option value="here-down">${T`Ekrandaki yerden ileriye`}</option>
            <option value="resume" hidden disabled>${T`Kaldığım yerden`}</option>
            <option value="archive-up">${T`Arşivden: koddan eskiye (yukarı)`}</option>
            <option value="archive-down">${T`Arşivden: koddan yeniye (aşağı)`}</option>
          </select>
          <input type="text" id="code" maxlength="8" spellcheck="false" placeholder="${T`Şu koddan başla (boş olabilir)`}" title="${T`Mesajın yanındaki ya da arşiv dosyasındaki 6 haneli kod`}">
          <div id="source" hidden>
            <button id="pick-source" class="quiet wide">${T`Arşiv dosyasını seç`}</button>
            <p class="hint" id="source-info"></p>
          </div>
          <input type="file" id="source-file" accept=".html,text/html" hidden>
          <details><summary class="muted">${T`Tarih aralığı`}</summary>
            <div class="stack"><label>${T`Şu günden`} <input type="date" id="from"></label><label>${T`Şu güne kadar`} <input type="date" id="to"></label></div>
          </details>
        </div>
        <div id="trial" hidden>
          <p class="hint" id="trial-hint">${T`Silmeden önce <b>prova</b>: program en yeni mesajının menüsünü açar, basacağı satırı sarı çerçeveyle gösterir ve <b>hiçbir şey silmeden</b> kapatır.`}</p>
          <div class="stack"><button id="rehearse" class="quiet wide">${T`Prova (silmez)`}</button></div>
        </div>
        <div id="trial-ask" hidden>
          <p class="hint">${T`Sarı çerçeve “Herkes” satırında mıydı?`}</p>
          <div class="row"><button id="trial-yes">${T`Evet`}</button><button id="trial-no">${T`Hayır`}</button></div>
        </div>
        <div id="slot-chat"></div>
      </details>
    </section>

    <section id="tweets" hidden>
      <div class="card">
        <div class="stack">
          <label>${T`Kullanıcı adın`} @<input type="text" id="handle" spellcheck="false"></label>
          <label>${T`Yalnız bu tarihten eskiler`} <input type="date" id="before"></label>
          <label class="check"><input type="checkbox" id="reposts"> ${T`Repostları da geri al`}</label>
          <button id="search" class="quiet wide">${T`Bu tarihten eskileri aramada aç`}</button>
        </div>
        <div id="slot-tweets"></div>
      </div>
    </section>

    <div id="actions">
      <div class="row">
        <label>${T`En fazla`} <input type="number" id="limit" min="1" value="1" title="${T`Hepsi için boş bırak`}"></label>
      </div>
      <div class="row">
        <label title="${T`Her silmeden sonra bu iki sayı arasında rastgele beklenir`}">${T`Bekleme`} <input type="number" id="delay" min="0.5" step="0.1" value="2">–<input type="number" id="delay-max" min="0.5" step="0.1" value="2.5"> ${T`sn`}</label>
      </div>
      <label class="check"><input type="checkbox" id="rest-on"> ${T`Arada mola ver`}</label>
      <div id="rest-row" hidden>
        <div class="row"><label>${T`Her`} <input type="number" id="every" min="1" value="40"> ${T`silmede`} <input type="number" id="rest" min="0.5" step="0.5" value="5"> ${T`dk`}</label></div>
        <p class="hint">${T`X “bekle” derse program bu süre kadar bekleyip kendisi devam eder.`}</p>
      </div>
      <div class="row"><button id="count">${T`Say`}</button><button id="go" class="danger">${T`Sil`}</button></div>
      <p id="meter" class="hint" hidden></p>
    </div>

    <details class="card">
      <summary class="muted">${T`Gelişmiş`}</summary>
      <div class="stack">
        <button id="verify" class="quiet wide">${T`Silinenler geri geldi mi?`}</button>
        <button id="diag" class="quiet wide">${T`İncele (silmez)`}</button>
        <button id="forget" class="quiet wide">${T`Bu sohbetin arşiv kaydını unut`}</button>
        <button id="forget-job" class="quiet wide">${T`Kalınan yeri ve atlananları unut`}</button>
      </div>
      <textarea id="report" rows="4" readonly hidden></textarea>
    </details>
    <div id="log"></div>
  </div>`;
  document.documentElement.appendChild(host);

  // X'in klavye kısayolları panelde yazarken tetiklenmesin.
  ['keydown', 'keyup', 'keypress'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));

  const el = (id) => root.getElementById(id);
  // Dil değişince sayfa yenilenir: yazılar açılışta kurulur. İş sürerken seçim kapalıdır.
  el('lang').value = XT.lang;
  el('lang').onchange = () => {
    XT.i18n.set(el('lang').value);
    location.reload();
  };
  const BUTTONS = ['lang', 'count', 'go', 'verify', 'diag', 'archive', 'add', 'full', 'check', 'add-all', 'match', 'pick-source', 'forget', 'forget-job', 'rehearse'];
  let tab = 'chat';

  XT.log = (text, kind = 'info', href) => {
    const line = document.createElement('div');
    line.className = kind;
    line.textContent = text + ' ';
    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = T`aç`;
      line.appendChild(a);
    }
    el('log').prepend(line);
    while (el('log').children.length > 200) el('log').lastChild.remove();
  };
  const status = (text) => (el('status').textContent = text);
  XT.status = status;
  XT.meter = (text) => {
    el('meter').textContent = text;
    el('meter').hidden = !text;
  };
  XT.meter(XT.limit.summary());

  // Tempo ayarları sayfa yenilense de kalır (sekme kapanana kadar).
  const PACE = ['delay', 'delay-max', 'rest-on', 'every', 'rest'];
  const field = (input) => (input.type === 'checkbox' ? 'checked' : 'value');
  const savedPace = JSON.parse(sessionStorage.getItem('xt-pace') || '{}');
  PACE.forEach((id) => {
    const input = el(id);
    if (id in savedPace) input[field(input)] = savedPace[id];
    input.addEventListener('change', () => {
      el('rest-row').hidden = !el('rest-on').checked;
      sessionStorage.setItem('xt-pace', JSON.stringify(Object.fromEntries(PACE.map((k) => [k, el(k)[field(el(k))]]))));
    });
  });
  el('rest-row').hidden = !el('rest-on').checked;

  // İki uç ters yazılırsa yer değiştirir.
  function pacing() {
    const seconds = (id, fallback) => Math.max(0.5, Number(el(id).value) || fallback) * 1000;
    const ends = [seconds('delay', 2), seconds('delay-max', 2.5)].sort((a, b) => a - b);
    return {
      min: ends[0],
      max: ends[1],
      every: el('rest-on').checked ? Math.max(1, Math.floor(Number(el('every').value) || 40)) : 0,
      rest: Number(el('rest').value) > 0 ? Number(el('rest').value) : 5,
    };
  }

  // ---- Prova: programın hangi satıra basacağı görülmeden "herkesten sil" açılmaz. ----
  // Sürüm saklanır: güncellenince silme kodu değişmiş olabilir, prova yeniden istenir.
  const trialDone = () => sessionStorage.getItem('xt-trial') === XT.VERSION;
  const needsTrial = () => tab === 'chat' && el('who').value === 'mine' && !trialDone();
  // Düğme hep durur; yalnız "önce prova" açıklaması prova yapılınca gizlenir.
  function showTrial() {
    el('trial').hidden = el('who').value !== 'mine';
    el('trial-hint').hidden = trialDone();
  }
  el('who').onchange = () => {
    disarm();
    showTrial();
  };
  el('rehearse').onclick = () => {
    disarm();
    el('trial-ask').hidden = true;
    job(async () => {
      status(T`Prova: hiçbir şey silinmiyor. Menüye dokunma, sarı çerçeveye bak.`);
      if (await XT.chat.rehearse()) el('trial-ask').hidden = false;
    });
  };
  el('trial-yes').onclick = () => {
    sessionStorage.setItem('xt-trial', XT.VERSION);
    el('trial-ask').hidden = true;
    showTrial();
    XT.log(T`Silme açıldı. Önce "En fazla" 1 ile dene; sonra sayıyı artır (hepsi için boş bırak).`, 'ok');
  };
  el('trial-no').onclick = () => {
    el('trial-ask').hidden = true;
    XT.log(T`Silme kapalı kaldı. Gelişmiş → İncele raporunu gönder.`, 'err');
  };

  function showTab(name) {
    tab = name;
    el('chat').hidden = name !== 'chat';
    el('tweets').hidden = name !== 'tweets';
    el('tab-chat').classList.toggle('on', name === 'chat');
    el('tab-tweets').classList.toggle('on', name === 'tweets');
    el(`slot-${name}`).appendChild(el('actions'));
    if (name === 'tweets' && !el('handle').value) el('handle').value = XT.tweets.myHandle();
    disarm();
    showTrial();
  }
  el('handle').value = sessionStorage.getItem('xt-handle') || '';
  el('handle').oninput = () => XT.tweets.setHandle(el('handle').value);
  el('tab-chat').onclick = () => showTab('chat');
  el('tab-tweets').onclick = () => showTab('tweets');

  // ---- Arşivden silme: hedeflerin alındığı dosya ----
  let source = null; // { name, title, chat, list, html }
  const fromArchive = () => el('order').value.startsWith('archive');
  function showSource() {
    el('source').hidden = !fromArchive();
    const mine = source?.list.filter((m) => m.own && !m.gone).length;
    el('source-info').textContent = source
      ? T`${source.name}: ${source.list.length} mesaj, senin silinmemiş ${mine}.`
      : T`Silinecekler bu dosyadan, koda göre sırayla alınır.`;
    el('pick-source').textContent = source ? T`Başka dosya seç` : T`Arşiv dosyasını seç`;
  }
  el('order').addEventListener('change', showSource);
  el('pick-source').onclick = () => {
    disarm();
    el('source-file').value = '';
    el('source-file').click();
  };
  el('source-file').onchange = () => {
    const file = el('source-file').files[0];
    if (!file) return;
    job(async () => {
      status(T`Arşiv okunuyor…`);
      const html = await file.text();
      const archive = XT.archive.parse(html);
      if (archive.chat && archive.chat !== XT.index.chatKey()) throw new Error(T`Bu arşiv başka bir sohbetin.`);
      source = { ...archive, html, name: file.name };
      showSource();
      XT.log(T`Arşiv okundu: ${source.list.length} mesaj. "Say" seçtiğin koddan kaç mesaj olduğunu gösterir.`, 'ok');
    });
  };
  // Silinenler arşivde "Bu mesaj silindi" olur: yeni bir dosya iner, eskisi durur.
  async function markSource(archive, key) {
    const { html, marked } = XT.archive.markGone(archive.html, await XT.index.gone(key));
    if (!marked) return;
    const name = XT.archive.download(html, archive.title, new Date());
    source = { ...XT.archive.parse(html), html, name };
    showSource();
    XT.log(T`Arşivde ${marked} mesaj "Bu mesaj silindi" diye işaretlendi. Yeni dosya: ${name}`, 'ok');
  }

  const options = (dryRun) => ({
    archive: fromArchive() ? source : null,
    limit: Number(el('limit').value) > 0 ? Number(el('limit').value) : Infinity,
    ...pacing(),
    dryRun,
    mine: el('who').value === 'mine',
    others: el('who').value === 'others',
    before: el('before').value,
    reposts: el('reposts').checked,
    order: el('order').value,
    code: el('code').value.trim().replace(/^#/, '').toLowerCase(),
    from: el('from').value,
    to: el('to').value,
  });

  async function job(fn) {
    if (XT.job.running) return;
    XT.job.running = true;
    XT.job.stop = false;
    BUTTONS.forEach((id) => (el(id).disabled = true));
    status(T`Çalışıyor…`);
    el('busy').hidden = false;
    try {
      await fn();
    } catch (error) {
      XT.log(error.message, 'err');
    } finally {
      XT.job.running = false;
      BUTTONS.forEach((id) => (el(id).disabled = false));
      el('busy').hidden = true;
      await showPlace();
    }
  }

  // Sohbette kayıtlı bir yer varsa "Kaldığım yerden" açılır ve seçilir.
  let place = '';
  let resumeForward = false; // "Kaldığım yerden" eskiden yeniye mi gidecek
  async function showPlace() {
    const mark = await XT.index.bookmark(XT.index.chatKey());
    const option = el('order').querySelector('[value="resume"]');
    option.hidden = option.disabled = !mark;
    if (mark) option.textContent = mark.up ? T`Kaldığım yerden (geriye)` : T`Kaldığım yerden (ileriye)`;
    resumeForward = !!mark && !mark.up;
    const now = mark ? `${XT.index.chatKey()}:${mark.ids[0]}` : '';
    // Kod, ancak iş bir yer kaydettiyse silinir. Bulunamayan kod kutuda kalır: yoksa ikinci "Sil"
    // son mesajdan silmeye başlardı.
    if (mark && now !== place) el('code').value = '';
    // Tarih aralığı yazılıyken ya da arşivden silinirken seçim değiştirilmez.
    if (mark && now !== place && !el('from').value && !el('to').value && !fromArchive()) el('order').value = 'resume';
    else if (!mark && el('order').value === 'resume') el('order').value = 'newest';
    place = now;
    showSource();
  }

  let armed = 0;
  function disarm() {
    clearTimeout(armed);
    armed = 0;
    el('go').textContent = T`Sil`;
  }
  // Onaydan sonra ayar değişirse yeniden onay istenir.
  ['order', 'code', 'limit', 'from', 'to'].forEach((id) => ['input', 'change'].forEach((t) => el(id).addEventListener(t, disarm)));

  // Sayımda sınır uygulanmaz: toplamı görmek için.
  el('count').onclick = () => {
    disarm();
    job(() => XT[tab === 'chat' ? 'chat' : 'tweets'].run({ ...options(true), limit: Infinity }));
  };
  // Silme geri alınamaz: düğmeye iki kez basmak gerekir.
  el('go').onclick = () => {
    if (needsTrial()) return XT.log(T`Önce "Prova (silmez)" düğmesine bas.`, 'err');
    if (tab === 'chat' && fromArchive() && !source) return XT.log(T`Önce "Arşiv dosyasını seç".`, 'err');
    if (!armed) {
      const { limit: n, from, to, order, code } = options(false);
      // Nereden başlayacağı da onayda yazar.
      const label = el('order').selectedOptions[0].textContent;
      const way = XT.lang === 'tr' ? label.toLocaleLowerCase('tr') : label;
      const forward = order === 'oldest' || order === 'here-down' || (order === 'resume' && resumeForward);
      let start = code ? ` · ${forward ? T`${code} kodundan ileriye` : T`${code} kodundan geriye`}` : ` · ${way}`;
      if (fromArchive()) {
        const down = order === 'archive-down';
        if (code) start = ` · ${down ? T`arşivden, ${code} kodundan yeniye` : T`arşivden, ${code} kodundan eskiye`}`;
        else start = ` · ${down ? T`arşivden, en eskiden yeniye` : T`arşivden, en yeniden eskiye`}`;
      }
      if (tab !== 'chat') start = '';
      const amount = n === Infinity ? T`HEPSİ` : T`${n} adet`;
      el('go').textContent =
        tab === 'chat' && (from || to)
          ? T`Emin misin? aralıktaki ${amount} silinecek${start}`
          : T`Emin misin? ${amount} silinecek${start}`;
      armed = setTimeout(disarm, 5000);
      return;
    }
    disarm();
    const chosen = options(false);
    const kind = tab === 'chat' ? 'chat' : 'tweets';
    const key = XT.index.chatKey();
    job(async () => {
      try {
        await XT[kind].run(chosen);
      } finally {
        if (kind === 'chat' && chosen.archive) await markSource(chosen.archive, key);
      }
    });
  };
  el('stop').onclick = () => {
    XT.job.stop = true;
    status(T`Durduruluyor…`);
  };
  el('verify').onclick = () => job(async () => XT[tab === 'chat' ? 'chat' : 'tweets'].verify());
  el('search').onclick = () => XT.tweets.openSearch(el('before').value);
  el('min').onclick = () => {
    root.querySelector('.box').hidden = true;
    el('open').hidden = false;
  };
  el('open').onclick = () => {
    root.querySelector('.box').hidden = false;
    el('open').hidden = true;
  };

  // ---- Arşiv ----
  const progress = (word) => (n) => status(T`${n} ${word}… Sohbeti değiştirme, sekmeyi önde tut.`);
  let wholeChat = false;

  el('archive').onclick = () => (el('ask').hidden = !el('ask').hidden);
  el('full').onclick = () => {
    el('ask').hidden = true;
    job(async () => {
      status(T`Sohbetin başına gidiliyor…`);
      const r = await XT.archive.run(progress(T`kayıt okundu`));
      XT.log(
        r.complete
          ? T`Arşiv hazır: ${r.messages} mesaj (${r.own} senin, ${r.others} karşı tarafın). Dosya: ${r.name}`
          : T`YARIM arşiv: ${r.messages} mesaj (${r.own} senin, ${r.others} karşı tarafın). Dosya: ${r.name}`,
        r.complete ? 'ok' : 'err',
      );
    });
  };
  const pick = (all) => {
    wholeChat = all;
    el('file').value = '';
    el('file').click();
  };
  el('add').onclick = () => pick(false);
  el('add-all').onclick = () => pick(true);
  el('file').onchange = () => {
    const file = el('file').files[0];
    if (!file) return;
    el('ask').hidden = true;
    job(async () => {
      status(T`Eski arşiv okunuyor…`);
      const r = await XT.archive.append(await file.text(), { full: wholeChat, progress: progress(T`mesaja bakıldı`) });
      if (r.stopped) XT.log(T`Durduruldu; arşiv değiştirilmedi.`, 'info');
      else if (!r.added) XT.log(T`Yeni mesaj yok. ${r.total} mesaj kayıtlı.`, 'ok');
      else XT.log(T`${r.added} mesaj eklendi, toplam ${r.total}. Yeni dosya: ${r.name}`, 'ok');
      if (!r.stopped) el('add-all').hidden = true;
    });
  };
  el('check').onclick = () =>
    job(async () => {
      status(T`Sohbet baştan sona kontrol ediliyor…`);
      const r = await XT.archive.check(progress(T`mesaj kontrol edildi`));
      if (!r.complete) return XT.log(T`Kontrol yarıda kesildi.`, 'info');
      el('add-all').hidden = !r.missing;
      const gone = r.gone ? T` Kayıtta olup sohbette görünmeyen: ${r.gone} (silinmiş olabilir).` : '';
      XT.log(
        r.missing
          ? T`${r.messages} mesaj: ${r.missing} tanesi arşivde YOK (turuncu ●).${gone}`
          : T`Sohbetteki ${r.messages} mesajın hepsi arşivde ✓.${gone}`,
        r.missing ? 'err' : 'ok',
      );
    });
  el('forget').onclick = () =>
    job(async () => {
      await XT.index.forget(XT.index.chatKey());
      XT.log(T`Bu sohbetin kaydı silindi (arşiv dosyaların durur).`, 'ok');
    });
  el('forget-job').onclick = () =>
    job(async () => {
      await XT.index.forgetJob(XT.index.chatKey());
      XT.log(T`Kalınan yer ve atlananlar unutuldu.`, 'ok');
    });
  el('marks').onchange = () => XT.marks.show(el('marks').checked);
  el('match').onclick = () => {
    disarm();
    job(() => XT.match.run());
  };

  // Rapor kutuda da görünür: ne paylaştığını okuyabilirsin.
  el('diag').onclick = () =>
    job(async () => {
      XT.log(T`İnceleniyor, menüler açılıp kapanacak…`, 'info');
      const text = await XT.probe.report();
      el('report').value = text;
      el('report').hidden = false;
      el('report').select();
      try {
        await navigator.clipboard.writeText(text);
        XT.log(T`Rapor panoya kopyalandı. Bir GitHub issue’suna yapıştır (Ctrl+V).`, 'ok');
      } catch {
        XT.log(T`Kutudaki rapor seçili: Ctrl+C ile kopyala.`, 'info');
      }
    });

  showTab('chat');
  let lastChat = null;
  XT.marks.start((n) => {
    el('known').textContent = n === null ? T`sohbet açık değil` : n ? T`${n} mesaj kayıtlı` : T`henüz yok`;
    if (XT.marks.key() !== lastChat) {
      lastChat = XT.marks.key();
      el('ask').hidden = true;
      el('add-all').hidden = true;
      source = null; // dosya başka sohbet için seçilmişti
      showSource();
      disarm(); // onay başka sohbet için verilmişti
      showPlace();
    }
  });

  XT.panel = { root };
})();
