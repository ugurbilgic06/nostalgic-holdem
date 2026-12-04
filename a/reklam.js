/* 1.24 · Reklam, ülke kilidi ve hatırlatma bildirimleri.
 * Reklamlar yalnızca Android uygulamasında (AdMob) çıkar; web ve iOS sürümü reklamsızdır.
 * Kurallar: ara reklam yalnızca oyundan lobiye dönerken, en az 5 dakikada bir ve açılıştan 3 dakika sonra;
 * el/çevirme ortasında asla. Ödüllü reklam her zaman isteğe bağlıdır ve hiçbir şeyi kilitlemez. */
(function () {
  'use strict';
  const K = window.Kopru || null;

  // ---- test ayarları: yalnızca test derlemesinde (debuggable APK) ya da yerel sunucuda ----
  // Play'e giden release derlemesinde Kopru.testSurumu() "0" döner; kayıtlı test ayarı olsa bile yok sayılır.
  const Test = (function () {
    let acik = false, apk = false;
    try { apk = acik = !!(K && K.testSurumu && K.testSurumu() === '1'); } catch (e) {}
    try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) acik = true; } catch (e) {}
    let ayar = {};
    if (acik) { try { ayar = JSON.parse(localStorage.getItem('vardan.test') || '{}') || {}; } catch (e) {} }
    if (!Array.isArray(ayar.kapali)) ayar.kapali = [];
    // test APK'sında slot ve rulet varsayılan olarak her yerde açık; Ayarlar > Test'ten kapatılabilir
    if (apk && !ayar.ulke) ayar.ulke = 'acik';
    return {
      acik, ayar,
      kaydet() { if (!acik) return; try { localStorage.setItem('vardan.test', JSON.stringify(ayar)); } catch (e) {} },
      oyunAcik: m => !acik || !ayar.kapali.includes(m)
    };
  })();

  // ---- ülke: Türkiye ve BAE'de slot/rulet kapalı ----
  const KISITLI = ['TR', 'AE'];
  const Ulke = (function () {
    const isaret = [];
    try { if (K && K.ulke) String(K.ulke()).split(',').forEach(x => x && isaret.push(x.trim().toUpperCase())); } catch (e) {}
    try {
      const dil = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
      dil.forEach(l => { const m = /[-_]([A-Za-z]{2})$/.exec(String(l)); if (m) isaret.push(m[1].toUpperCase()); });
    } catch (e) {}
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz === 'Europe/Istanbul' || tz === 'Asia/Istanbul') isaret.push('TR');
      if (tz === 'Asia/Dubai') isaret.push('AE');
    } catch (e) {}
    let kisitli = isaret.some(x => KISITLI.includes(x));
    // yalnızca yerel testte: ?ulke=XX
    try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const z = new URLSearchParams(location.search).get('ulke'); if (z) kisitli = KISITLI.includes(z.toUpperCase()); } } catch (e) {}
    const otomatik = kisitli;
    if (Test.acik && Test.ayar.ulke === 'acik') kisitli = false;
    if (Test.acik && Test.ayar.ulke === 'kilitli') kisitli = true;
    return { isaret, kisitli, otomatik };
  })();

  // ---- reklam köprüsü ----
  const bekleyen = {};
  let sayac = 0;
  window.__reklamCevap = (id, sonuc) => { const f = bekleyen[id]; delete bekleyen[id]; try { f && f(sonuc); } catch (e) {} };
  const varMi = () => { try { return !!(K && K.reklamVar && K.reklamVar() === '1'); } catch (e) { return false; } };
  const hazir = tip => { try { return varMi() && K.reklamHazir(tip) === '1'; } catch (e) { return false; } };
  const ACILIS = Date.now();
  let sonAra = 0, gosteriliyor = false;

  /** Ödüllü reklam. cb('odul' | 'kapandi' | 'yok'). Reklam yoksa ödül yine verilsin diye 'yok' döner. */
  function odullu(cb) {
    if (!varMi() || gosteriliyor) { cb('yok'); return; }
    const id = 'o' + (++sayac);
    gosteriliyor = true;
    bekleyen[id] = s => { gosteriliyor = false; sonAra = Date.now(); cb(s); };
    try { K.reklamGoster('odul', id); } catch (e) { delete bekleyen[id]; gosteriliyor = false; cb('yok'); }
  }

  /** Oyundan lobiye dönüşte çağrılır; kurallara uymuyorsa hiçbir şey yapmaz. */
  function ara() {
    if (!varMi() || gosteriliyor) return;
    if (window.Uyelik && (Uyelik.aboneAktif() || Uyelik.kurucu())) return; // 1.34: VIP ve kurucu reklamsız
    const t = Date.now();
    if (t - ACILIS < 3 * 60e3 || t - sonAra < 5 * 60e3) return;
    if (!hazir('ara')) return;
    const id = 'a' + (++sayac);
    gosteriliyor = true;
    bekleyen[id] = () => { gosteriliyor = false; };
    sonAra = t;
    try { K.reklamGoster('ara', id); } catch (e) { gosteriliyor = false; }
  }

  const Reklam = {
    var: varMi, hazir, odullu, ara,
    gizlilik: () => { try { return varMi() && K.gizlilikGerekli() === '1'; } catch (e) { return false; } },
    gizlilikAc: () => { try { K.gizlilikFormu(); } catch (e) {} }
  };

  // ---- hatırlatma bildirimleri ----
  const Bildirim = {
    durum: () => { try { return K && K.bildirimDurum ? String(K.bildirimDurum()) : 'yok'; } catch (e) { return 'yok'; } },
    iste: () => { try { K.bildirimIzniIste(); } catch (e) {} },
    kur: liste => { try { if (K && K.bildirimKur) K.bildirimKur(JSON.stringify(liste || [])); } catch (e) {} }
  };

  window.Ulke = Ulke;
  window.Test = Test;
  window.Reklam = Reklam;
  window.Bildirim = Bildirim;
})();
