// Sohbetteki gün başlıklarını ("Bugün", "12 Mar 2024", "Salı"…) "YYYY-MM-DD"ye çevirir.
// Metnin tamamı bir tarih değilse null döner.
(() => {
  'use strict';
  const XT = window.XT;
  const MONTHS = [
    ['ocak', 'january'], ['şubat', 'february'], ['mart', 'march'], ['nisan', 'april'],
    ['mayıs', 'may'], ['haziran', 'june'], ['temmuz', 'july'], ['ağustos', 'august'],
    ['eylül', 'september'], ['ekim', 'october'], ['kasım', 'november'], ['aralık', 'december'],
  ];
  // Sıra Date.getDay() ile aynı: 0 = pazar.
  const DAYS = [
    ['pazar', 'paz', 'sunday', 'sun'], ['pazartesi', 'pzt', 'monday', 'mon'], ['salı', 'sal', 'tuesday', 'tue'],
    ['çarşamba', 'çar', 'wednesday', 'wed'], ['perşembe', 'per', 'thursday', 'thu'], ['cuma', 'cum', 'friday', 'fri'],
    ['cumartesi', 'cmt', 'saturday', 'sat'],
  ];

  const monthOf = (word) =>
    word.length < 3 ? 0 : MONTHS.findIndex((names) => names.some((n) => n.startsWith(word))) + 1;
  const dayOf = (word) => DAYS.findIndex((names) => names.includes(word));
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function build(year, month, day) {
    const date = new Date(year, month - 1, day);
    return date.getMonth() === month - 1 ? date : null;
  }

  function parseDay(text, now = new Date()) {
    const words = (text || '')
      .toLocaleLowerCase('tr')
      .replace(/\d{1,2}:\d{2}(\s*[ap]m)?/g, ' ')
      .split(/[\s,·•]+/)
      .map((w) => (/^\d+\.?$/.test(w) ? w.replace('.', '') : w.replace(/\.$/, '')))
      .filter((w) => w && w !== 'at' && w !== 'saat' && w !== '-');
    if (!words.length || words.length > 4) return null;
    const ago = (days) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));

    if (words.length === 1) {
      const [word] = words;
      if (word === 'bugün' || word === 'today') return ago(0);
      if (word === 'dün' || word === 'yesterday') return ago(1);
      const weekday = dayOf(word);
      if (weekday >= 0) return ago((now.getDay() - weekday + 7) % 7 || 7);
      const numeric = word.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      const date = numeric && build(+numeric[3], +numeric[2], +numeric[1]);
      return date ? iso(date) : null;
    }

    // Gün adı başta ("Thu 22 Oct") ya da sonda ("22 Eki Per") olabilir.
    const rest = words.filter((w) => dayOf(w) < 0);
    let month = 0;
    let day = 0;
    let year = 0;
    for (const word of rest) {
      if (!month && monthOf(word)) month = monthOf(word);
      else if (!day && /^\d{1,2}$/.test(word)) day = +word;
      else if (!year && /^(19|20)\d\d$/.test(word)) year = +word;
      else return null;
    }
    if (!month || !day) return null;
    let date = build(year || now.getFullYear(), month, day);
    // Yıl yazmıyorsa: gelecekte kalıyorsa geçen yıldır.
    if (date && !year && date > now) date = build(now.getFullYear() - 1, month, day);
    return date ? iso(date) : null;
  }

  XT.parseDay = parseDay;
})();
