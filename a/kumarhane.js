/* Nostalgic Texas Hold'em — Slot salonu (10 makine) ve Avrupa ruleti.
 * Yalnızca eğlence: fasulye paraya ya da ödüle çevrilemez.
 * KUMARHANE_ACIK=false yapılırsa iki oyun lobiden kalkar (ör. Türkiye/BAE yayını için). */
(function () {
  'use strict';
  // 1.24: Türkiye ve BAE'de (SIM/ağ/sistem bölgesi ya da saat dilimi) kapalı — bkz. a/reklam.js
  const KUMARHANE_ACIK = !(window.Ulke && window.Ulke.kisitli);
  const rnd = n => { // kriptografik, eşit dağılımlı 0..n-1
    try { const a = new Uint32Array(1), sinir = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= sinir); return a[0] % n; }
    catch (e) { return Math.floor(Math.random() * n); }
  };
  const ist = () => (v.ist.kh = v.ist.kh || {sc: 0, sk: 0, se: 0, rt: 0, rk: 0, re: 0});
  const seviyeSinir = () => { const s = sv(v.xp); return s < 5 ? 1 : s < 10 ? 2 : s < 20 ? 3 : 4; };

  // ================= SLOT SALONU (10 makine, motor: a/slotlar.js) =================
  const SM = window.SlotMotor;
  SM.rngAyarla(() => rnd(1 << 30) / (1 << 30));
  const BAHIS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 25000, 50000];
  const BAHIS_UST = [0, 500, 5000, 25000, 50000];
  const CIZGI_RENK = ['#ffd54a', '#4fc3f7', '#81c784', '#ff8a65', '#ba68c8', '#f06292', '#4dd0e1', '#aed581', '#ffb74d', '#9575cd'];
  const S = {m: null, bi: 1, durum: {}, donuyor: false, oto: 0, son: 0, boyut: null};
  const bekle = ms => new Promise(ok => setTimeout(ok, ms));
  const makineAcik = m => sv(v.xp) >= m.sv;
  function semHtml(m, s, ek) {
    if (s === ' ' || s === undefined) return '';
    const d = m.sem[s] || {};
    let h = d.yedi ? '<i class="s7">7</i>' : d.t ? '<i class="sHarf" style="--hc:' + d.c + '">' + d.t + '</i>' : '<img src="' + d.g + '" alt="">';
    if (d.etiket) h += '<em>' + d.etiket + '</em>';
    if (ek) h += '<b class="rozet">' + ek + '</b>';
    return h;
  }
  function salonCiz() {
    const L = $('slotSalonListe'); L.innerHTML = '';
    for (const m of SM.MAKINE) {
      const acik = makineAcik(m), kart = document.createElement('button');
      kart.className = 'slotKart' + (acik ? '' : ' kilitli');
      kart.style.setProperty('--t1', m.tema[0]); kart.style.setProperty('--t2', m.tema[1]); kart.style.setProperty('--t3', m.tema[2]);
      const ust = Object.keys(m.o).filter(s => m.sem[s] && m.sem[s].g).sort((a, b) => (m.o[b][m.o[b].length - 1] || 0) - (m.o[a][m.o[a].length - 1] || 0)).slice(0, 3);
      kart.innerHTML = '<span class="skSem">' + ust.map(s => '<img src="' + m.sem[s].g + '" alt="">').join('') + '</span><b>' + esc(m.ad) + '</b><small>' + esc(m.alt) + '</small>' +
        (acik ? '' : '<span class="skKilit">🔒 Seviye ' + m.sv + '</span>');
      kart.onclick = () => { if (!acik) { tost(m.ad + ' seviye ' + m.sv + '\'de açılır'); cal('pas', 0, .4); return; } cal('pas', 0, .4); makineAc(m); };
      L.appendChild(kart);
    }
    $('salonCuzdan').textContent = tamSayi(v.cuzdan);
  }
  function slotSalonAc() { adGerekli(); S.oto = 0; goster('ekranSlotSalon'); salonCiz(); }
  function makineAc(m) {
    if (S.donuyor) return;
    S.m = m; S.durum = (v.kh && v.kh.d && v.kh.d[m.id]) || {}; S.son = 0;
    const kb = v.kh && v.kh.b && v.kh.b[m.id]; S.bi = kb !== undefined ? kb : 1;
    goster('ekranSlot');
    const E = $('ekranSlot'); E.style.setProperty('--t1', m.tema[0]); E.style.setProperty('--t2', m.tema[1]); E.style.setProperty('--t3', m.tema[2]);
    $('slotAd').textContent = m.ad.toLocaleUpperCase('tr'); $('slotAlt2').textContent = m.alt;
    $('slotKazan').className = 'slotKazan'; $('slotKazan').textContent = '';
    izgaraKur(); slotUst(); durumYaz();
    if (S.durum.secim) secimAc();
    window.Rehber && Rehber.ozel && Rehber.ozel('slot');
  }
  function durumSakla() { v.kh = Object.assign({}, v.kh); v.kh.d = Object.assign({}, v.kh.d, {[S.m.id]: S.durum}); v.kh.b = Object.assign({}, v.kh.b, {[S.m.id]: S.bi}); kaydet(); }
  // ---- ızgara çizimi ----
  function olc() {
    const m = S.m, K = $('slotIzgaraKutu');
    const W = K.clientWidth - 20, Hh = K.clientHeight - 20;
    const sat = m.degisken ? m.degisken[1] : m.sat;
    const hucre = Math.max(24, Math.floor(Math.min(W / m.sut, Hh / sat)));
    return {hucre, sat, w: hucre * m.sut, h: hucre * sat};
  }
  function izgaraKur() {
    const m = S.m, I = $('slotIzgara'), svg = $('slotCizgi');
    svg.remove(); I.innerHTML = '';
    S.boyut = olc();
    I.style.width = S.boyut.w + 'px'; I.style.height = S.boyut.h + 'px';
    I.style.setProperty('--hc', S.boyut.hucre + 'px');
    for (let c = 0; c < m.sut; c++) { const k = document.createElement('div'); k.className = 'sutun'; k.innerHTML = '<div class="serit"></div>'; I.appendChild(k); }
    const ilk = S.sonIz && S.sonIz.id === m.id ? S.sonIz.iz : null;
    const iz = ilk || Array.from({length: m.sut}, (_, c) => Array.from({length: m.degisken ? 4 : m.sat}, () => rastSem(m, c)));
    for (let c = 0; c < m.sut; c++) sutunCiz(c, iz[c]);
    I.appendChild(svg);
    $('slotCizgi').setAttribute('viewBox', '0 0 ' + (m.sut * 100) + ' ' + ((m.degisken ? m.degisken[1] : m.sat) * 100));
    $('slotCizgi').innerHTML = '';
  }
  function boyutla() {
    if (!S.m || S.donuyor || $('ekranSlot').hidden) return;
    const y = olc(); if (S.boyut && y.w === S.boyut.w && y.h === S.boyut.h) return;
    S.boyut = y; const I = $('slotIzgara');
    I.style.width = y.w + 'px'; I.style.height = y.h + 'px'; I.style.setProperty('--hc', y.hucre + 'px');
    [...I.querySelectorAll('.sutun .serit')].forEach(sr => { const n = sr.children.length; [...sr.children].forEach(h => h.style.height = (y.h / n) + 'px'); });
  }
  function rastSem(m, c) { const l = Object.keys(m.a || {}).filter(s => s !== m.bonus && s !== m.scatter && s !== m.bomba && s !== m.wild); if (m.serit) { const s = m.serit[c]; return s[rnd(s.length)]; } return l[rnd(l.length)]; }
  const hucreH = (c, n) => S.boyut.h / n;
  function sutunCiz(c, kol, ekler) {
    const sr = $('slotIzgara').children[c].firstChild, h = hucreH(c, kol.length);
    sr.style.transition = 'none'; sr.style.transform = 'translateY(0)';
    sr.innerHTML = kol.map((s, r) => '<div class="hucre' + (s === ' ' ? ' bos' : '') + '" style="height:' + h + 'px" data-s="' + s + '">' + semHtml(S.m, s, ekler && ekler[r]) + '</div>').join('');
  }
  function sutunDondur(c, kol, sure, ekler) {
    const m = S.m, sr = $('slotIzgara').children[c].firstChild, h = hucreH(c, kol.length);
    const eskiN = sr.children.length, eskiH = eskiN ? S.boyut.h / eskiN : h;
    const n = 10 + c * 3, dolgu = [];
    for (let i = 0; i < n; i++) dolgu.push(rastSem(m, c));
    const eski = [...sr.children].map(x => x.outerHTML).join('');
    sr.style.transition = 'none'; sr.style.transform = 'translateY(0)';
    sr.innerHTML = kol.map((s, r) => '<div class="hucre' + (s === ' ' ? ' bos' : '') + '" style="height:' + h + 'px" data-s="' + s + '">' + semHtml(m, s, ekler && ekler[r]) + '</div>').join('') +
      dolgu.map(s => '<div class="hucre" style="height:' + h + 'px">' + semHtml(m, s) + '</div>').join('') + eski;
    // en altta eski görünüm durur; yukarı doğru değil aşağı akar
    const top = kol.length * h + n * h;
    sr.style.transform = 'translateY(' + (-top) + 'px)';
    void sr.offsetHeight;
    sr.parentNode.classList.add('donuyor');
    sr.style.transition = 'transform ' + sure + 'ms cubic-bezier(.2,.0,.25,1.04)';
    sr.style.transform = 'translateY(0)';
    return bekle(sure).then(() => { sr.parentNode.classList.remove('donuyor'); while (sr.children.length > kol.length) sr.removeChild(sr.lastChild); ses(200 + c * 40, .05, 'square'); });
  }
  function ekHarita(adim, c, kol) {
    const m = S.m, e = [];
    kol.forEach((s, r) => {
      const h = SM.H(c, r);
      if (adim.carp && adim.carp[h]) e[r] = '×' + adim.carp[h];
      else if (adim.degerler && adim.degerler[h] !== undefined) e[r] = kisa(Math.floor(adim.degerler[h] * m.k * BAHIS[S.bi]));
      else if (adim.bomba && adim.bomba[h]) e[r] = '×' + adim.bomba[h];
    });
    return e;
  }
  function kazancGoster(adim) {
    const m = S.m, I = $('slotIzgara');
    I.querySelectorAll('.hucre.kaz').forEach(x => x.classList.remove('kaz'));
    const svg = $('slotCizgi'); svg.innerHTML = '';
    const sat = m.degisken ? m.degisken[1] : m.sat;
    adim.kaz.forEach((k, i) => {
      k.h.forEach(([c, r]) => { const x = I.children[c] && I.children[c].firstChild.children[r]; if (x) x.classList.add('kaz'); });
      if (k.cz !== undefined && m.tip === 'cizgi') {
        const L = m.cizgi[k.cz];
        svg.innerHTML += '<polyline points="' + L.map((r, c) => (c * 100 + 50) + ',' + (r * 100 + 50)).join(' ') + '" stroke="' + CIZGI_RENK[k.cz % CIZGI_RENK.length] + '"/>';
      }
    });
  }
  function kazancYaz(d, kat) {
    const K = $('slotKazan');
    if (!d) { K.className = 'slotKazan'; K.textContent = ''; return; }
    K.className = 'slotKazan acik' + (kat >= 20 ? ' buyuk' : '');
    K.innerHTML = (kat >= 50 ? 'MUHTEŞEM KAZANÇ<br>' : kat >= 20 ? 'BÜYÜK KAZANÇ<br>' : '') + '+' + tamSayi(d);
  }
  async function dusAnim(onceki, adim) {
    // kazanan hücreler söner, kalanlar kayar, yeniler üstten düşer
    const I = $('slotIzgara'), sil = new Set(onceki.kaz.flatMap(k => k.h.map(([c, r]) => c + ',' + r)));
    I.querySelectorAll('.hucre.kaz').forEach(x => x.classList.add('patla'));
    cal('topla', 0, .6);
    await bekle(330);
    for (let c = 0; c < S.m.sut; c++) {
      const kol = adim.iz[c], n = kol.length, h = S.boyut.h / n;
      const silinen = []; for (let r = 0; r < n; r++) if (sil.has(c + ',' + r)) silinen.push(r);
      sutunCiz(c, kol, ekHarita(adim, c, kol));
      if (!silinen.length) continue;
      const hucreler = $('slotIzgara').children[c].firstChild.children, eksik = silinen.length;
      // eski kalan satırları sırayla yeni yerlerine eşle
      const kalanEski = []; for (let r = 0; r < n; r++) if (!sil.has(c + ',' + r)) kalanEski.push(r);
      for (let r = 0; r < n; r++) {
        const fark = r < eksik ? eksik * h : (r - kalanEski[r - eksik]) * h;
        if (!fark) continue;
        const x = hucreler[r]; x.style.transition = 'none'; x.style.transform = 'translateY(' + (-fark) + 'px)';
        void x.offsetHeight; x.style.transition = 'transform .32s cubic-bezier(.3,1.3,.6,1)'; x.style.transform = 'translateY(0)';
      }
    }
    await bekle(360);
  }
  async function tutAnim(adim) {
    const m = S.m;
    for (let c = 0; c < m.sut; c++) sutunCiz(c, adim.iz[c], ekHarita(adim, c, adim.iz[c]));
    const I = $('slotIzgara');
    I.querySelectorAll('.hucre').forEach((x, i) => { if (x.dataset.s === m.bonus) x.classList.add('kilit'); });
    if (adim.yeni) { cal('fis'); I.querySelectorAll('.hucre.kilit').forEach(x => x.classList.add('kaz')); setTimeout(() => I.querySelectorAll('.hucre.kaz').forEach(x => x.classList.remove('kaz')), 600); }
  }
  async function adimOynat(adim, i, adimlar) {
    const m = S.m;
    if (adim.tip === 'tut') { await bekle(450); await tutAnim(adim); return; }
    if (adim.tip === 'cevir' || adim.tip === 'tekrar') {
      const kilit = new Set(adim.kilitli || []);
      const sozler = [];
      for (let c = 0; c < m.sut; c++) {
        const kol = adim.iz[c], ek = ekHarita(adim, c, kol);
        if (adim.tip === 'tekrar' && kilit.has(c)) { sutunCiz(c, kol, ek); continue; }
        sozler.push(sutunDondur(c, kol, (S.hizli ? 450 : 750) + c * (S.hizli ? 120 : 220), ek));
      }
      await Promise.all(sozler);
      if (adim.genis && adim.genis.length) {
        adim.genis.forEach(c => $('slotIzgara').children[c].classList.add('genis'));
        cal('kazan', 0, .5); await bekle(500);
      }
      (adim.kilitli || []).forEach(c => $('slotIzgara').children[c].classList.add('genis'));
    } else if (adim.tip === 'dus') {
      await dusAnim(adimlar[i - 1], adim);
    } else if (adim.tip === 'bomba') {
      $('slotIzgara').querySelectorAll('.hucre[data-s="' + m.bomba + '"]').forEach(x => x.classList.add('kaz'));
      $('slotDurum').innerHTML = '<b>BOMBALAR ×' + adim.bt + '</b>'; cal('kazan'); await bekle(900);
    }
    if (S.durum.yapiskan || (adim.yapis)) yapiskanCiz();
    if (adim.kaz && adim.kaz.length) { kazancGoster(adim); await bekle(S.hizli ? 500 : 800); }
  }
  function yapiskanCiz() {
    const y = S.durum.yapiskan || {}, I = $('slotIzgara');
    for (const h in y) { const [c, r] = h.split(',').map(Number); const x = I.children[c] && I.children[c].firstChild.children[r]; if (x) x.classList.add('yapis'); }
  }
  function slotUst() {
    const m = S.m; if (!m) return;
    const ust = BAHIS_UST[seviyeSinir()];
    while (BAHIS[S.bi] > ust && S.bi > 0) S.bi--;
    const b = BAHIS[S.bi], bonusta = !!(S.durum.bedava || S.durum.tut || S.durum.secim);
    $('slotToplam').textContent = tamSayi(b);
    $('slotCuzdan').textContent = tamSayi(v.cuzdan);
    $('slotSon').textContent = tamSayi(S.son);
    $('slotEksi').disabled = S.donuyor || bonusta || S.bi === 0;
    $('slotArti').disabled = S.donuyor || bonusta || BAHIS[S.bi + 1] === undefined || BAHIS[S.bi + 1] > ust;
    $('slotCevir').disabled = S.donuyor && !S.oto;
    $('slotCevir').textContent = S.oto ? 'DUR · ' + S.oto : S.durum.bedava ? 'BEDAVA ÇEVİR' : S.durum.tut ? 'TEKRAR ÇEVİR' : 'ÇEVİR';
    $('slotOto').disabled = S.donuyor || !!S.oto || bonusta;
    $('slotBahisAlt').textContent = m.tip === 'cizgi' ? m.cizgi.length + ' çizgi' : m.tip === 'yol' ? (m.degisken ? 'en çok 46.656 yol' : '243 yol') : m.tip === 'heryer' ? 'her yerde öder' : 'kümeler';
  }
  const IPUCU = {
    nostalji7: 'Aynı 3 sembolü çizgiye diz · üç 7 en büyük ödül',
    altinfasulye: '6 torba Tut ve Çevir\'i başlatır · 15 torba büyük ödül',
    istanbul: 'Nazar joker kazancı ×2 ya da ×3 yapar',
    uzay: 'Yıldız makarayı kaplar ve bedava tekrar çevirir',
    safari: '3 güneş → 8 bedava çevirme, kazançlar ×3',
    seker: '8+ aynı şeker her yerde öder · 4 lolipop → 10 bedava',
    mucevher: '5+ bitişik taş patlar · her düşüşte çarpan büyür',
    korsan: '3 bayrak → 9 sandıktan 3\'ünü seç',
    okyanus: 'Makara boyları her çevirmede değişir',
    kis: '3 yıldız → 10 bedava · kar tanesi joker yerinde kalır'
  };
  function durumYaz() {
    const d = S.durum, D = $('slotDurum'), m = S.m;
    if (d.bedava) D.innerHTML = '<b>BEDAVA ÇEVİRME ' + (d.bedavaTop - d.bedava + 1) + ' / ' + d.bedavaTop + '</b>' + (m.bedava && m.bedava.carpan ? ' · tüm kazançlar ×' + m.bedava.carpan : '') + (d.bedavaKaz ? ' · +' + tamSayi(Math.floor(d.bedavaKaz)) : '');
    else if (d.tut) D.innerHTML = '<b>TUT VE ÇEVİR</b> · kalan hak ' + d.tut.kalan + ' · ' + Object.keys(d.tut.kilit).length + ' / ' + (m.sut * m.sat) + ' torba';
    else D.textContent = IPUCU[m.id] || '';
    $('ekranSlot').classList.toggle('bonusta', !!(d.bedava || d.tut));
  }
  async function banner(metin, alt) {
    const B = $('slotBanner'); B.innerHTML = '<b>' + metin + '</b>' + (alt ? '<span>' + alt + '</span>' : ''); B.className = 'slotBanner acik';
    cal('kazan'); await bekle(1600); B.className = 'slotBanner';
  }
  async function slotCevir() {
    const m = S.m;
    if (S.donuyor || !m) return false;
    if (S.durum.secim) { secimAc(); return false; }
    const b = BAHIS[S.bi], bonusta = !!(S.durum.bedava || S.durum.tut);
    if (!bonusta && v.cuzdan < b) { tost('Bu bahis için fasulyen yetmiyor'); S.oto = 0; slotUst(); return false; }
    S.donuyor = true;
    if (!bonusta) { v.cuzdan -= b; cal('fis'); }
    kaydet(); ustGuncelle();
    kazancYaz(0); $('slotCizgi').innerHTML = '';
    $('slotIzgara').querySelectorAll('.sutun.genis').forEach(x => x.classList.remove('genis'));
    slotUst();
    const r = SM.cevir(m, b, S.durum);
    S.durum = r.durum; durumSakla();
    for (let i = 0; i < r.adimlar.length; i++) await adimOynat(r.adimlar[i], i, r.adimlar);
    S.sonIz = {id: m.id, iz: r.adimlar[r.adimlar.length - 1].iz};
    const kaz = Math.floor(r.kazanc);
    const I = ist(); I.sc++;
    if (kaz > 0) {
      v.cuzdan += kaz; I.sk++; if (kaz > I.se) I.se = kaz;
      const kat = kaz / b; kazancYaz(kaz, kat); S.son = kaz;
      cal('topla'); if (kat >= 5) cal('kazan', 200); if (kat >= 20) parti((kat >= 50 ? 'Muhteşem kazanç! +' : 'Büyük kazanç! +') + kisa(kaz)); if (kat >= 10) ligPuan(5);
    } else if (!r.adimlar.some(a => a.tip === 'tut')) cal('pas', 0, .35);
    if (!bonusta) xpEkle(1);
    kaydet(); ustGuncelle(); durumYaz();
    // olaylar
    if (r.olay === 'bedava') { await banner(r.durum.bedava + ' BEDAVA ÇEVİRME!', m.bedava.carpan ? 'Tüm kazançlar ×' + m.bedava.carpan : m.bedava.yapiskan ? 'Kar taneleri yerinde kalır' : 'Bombalar kazancı katlar'); }
    if (r.olay === 'tekrar') { await banner('+' + (m.bedava.tekrarAdet || m.bedava.adet) + ' BEDAVA ÇEVİRME'); }
    if (r.olay === 'tut') { await banner('TUT VE ÇEVİR!', '3 tekrar çevirme · her yeni torba hakkı 3\'e tamamlar'); }
    if (r.olay === 'tutBitti') { const son = r.adimlar[0].son; await banner(son.dolu ? 'BÜYÜK ÖDÜL!' : 'TORBALAR TOPLANDI', '+' + tamSayi(kaz)); }
    if (r.olay === 'bedavaBitti') { await banner('BEDAVA ÇEVİRMELER BİTTİ', '+' + tamSayi(Math.floor(r.durum.sonBedavaKaz || 0))); S.durum = {}; durumSakla(); $('slotIzgara').querySelectorAll('.yapis').forEach(x => x.classList.remove('yapis')); }
    S.donuyor = false; slotUst(); durumYaz();
    if (r.olay === 'secim') { await banner('HAZİNE BONUSU!', '9 sandıktan 3\'ünü seç'); secimAc(); return kaz; }
    // bonus akışı kendiliğinden sürsün
    if (S.durum.bedava || S.durum.tut) { await bekle(S.durum.tut ? 300 : 650); if ($('ekranSlot').hidden) return kaz; return kaz + (await slotCevir() || 0); }
    return kaz;
  }
  async function slotOto() {
    S.oto = 10; slotUst();
    while (S.oto > 0) {
      const k = await slotCevir();
      if (k === false) break;
      if (k >= BAHIS[S.bi] * 20) { tost('Büyük kazançta oto çevirme durdu'); break; }
      if (S.durum.secim) break;
      S.oto--; slotUst();
      if (S.oto > 0) await bekle(600);
      if ($('ekranSlot').hidden) break;
    }
    S.oto = 0; slotUst();
  }
  // ---- hazine seçimi ----
  function secimAc() {
    const m = S.m, P = $('secimPanel'), Iz = $('secimIzgara'), acilan = [];
    const dg = S.durum.secim.degerler, b = BAHIS[S.bi];
    Iz.innerHTML = '';
    $('secimYazi').textContent = 'Açılacak sandık: 3';
    dg.forEach((x, i) => {
      const s = document.createElement('button'); s.className = 'sandik'; s.innerHTML = '<span class="kapak"></span><span class="govde"></span><b></b>';
      s.onclick = async () => {
        if (acilan.length >= m.secim.ac || acilan.includes(i)) return;
        acilan.push(i); s.classList.add('acik'); s.querySelector('b').textContent = '×' + x; cal('fis');
        $('secimYazi').textContent = acilan.length < m.secim.ac ? 'Açılacak sandık: ' + (m.secim.ac - acilan.length) : 'Hazine toplandı!';
        if (acilan.length === m.secim.ac) {
          await bekle(500);
          Iz.querySelectorAll('.sandik').forEach((y, j) => { if (!acilan.includes(j)) { y.classList.add('acik', 'soluk'); y.querySelector('b').textContent = '×' + dg[j]; } });
          const kaz = Math.floor(SM.secimOde(m, b, S.durum, acilan));
          delete S.durum.secim; durumSakla();
          v.cuzdan += kaz; S.son = kaz; const I = ist(); if (kaz > I.se) I.se = kaz; kaydet(); ustGuncelle();
          cal('topla'); cal('kazan', 200); parti('Hazine! +' + kisa(kaz)); kazancYaz(kaz, kaz / b);
          await bekle(1800); P.hidden = true; slotUst(); durumYaz();
        }
      };
      Iz.appendChild(s);
    });
    P.hidden = false;
  }
  function slotBilgi() {
    const m = S.m, b = BAHIS[S.bi], ks = m.k / (m.bolen || 1);
    let tablo = '';
    const sira = Object.keys(m.o).sort((a, c) => (m.o[c][m.o[c].length - 1] || 0) - (m.o[a][m.o[a].length - 1] || 0));
    for (const s of sira) {
      const o = m.o[s]; let hucre = '';
      if (m.tip === 'heryer') hucre = (s === m.scatter ? '4 / 5 / 6: ' + [4, 5, 6].map(n => kisa(Math.floor(o[n] * m.k * b))).join(' · ') : '8–9: ' + kisa(Math.floor(o[0] * ks * b)) + ' · 10–11: ' + kisa(Math.floor(o[1] * ks * b)) + ' · 12+: ' + kisa(Math.floor(o[2] * ks * b))) ;
      else if (m.tip === 'kume') hucre = m.kumeKademe.map((n, i) => n + '+: ' + kisa(Math.floor(o[i] * ks * b))).join(' · ');
      else { const sc = s === m.scatter; const kk = sc ? m.k * b : ks * b; hucre = o.map((x, n) => x ? n + '×: ' + kisa(Math.floor(x * kk)) : '').filter(Boolean).join(' · ') + (m.tip === 'yol' && !sc ? ' (yol başına)' : ''); }
      tablo += '<div class="odSatir"><span class="odSem1">' + semHtml(m, s) + '</span><span class="odDeg">' + hucre + '</span></div>';
    }
    khModal(m.ad,
      '<p class="ipucu">' + m.bilgi + '</p><p class="ipucu"><b>Ödemeler</b> (şu anki ' + tamSayi(b) + ' fasulyelik bahse göre):</p>' + tablo +
      '<p class="ipucu">Uzun vadede bu makinede bahislerin yaklaşık %94–96\'sı geri döner; kalanı kasada kalır. Yalnızca eğlence içindir; fasulye paraya ya da ödüle çevrilemez.</p>');
  }

  // ================= RULET (Avrupa, tek sıfır) =================
  const SIRA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const KIRMIZI = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const renk = n => n === 0 ? 'rY' : KIRMIZI.has(n) ? 'rK' : 'rS';
  const CIP = [[10, '#f2f2f2'], [50, '#d62b2b'], [100, '#2a2a2a'], [500, '#7b3fb3'], [1000, '#e0a800'], [5000, '#1f6fd6'], [25000, '#1f9e4a']];
  const MASA_UST = [0, 5000, 50000, 250000, 1000000];
  const KAT = {n: 36, d: 3, k: 3, kirmizi: 2, siyah: 2, tek: 2, cift: 2, dusuk: 2, yuksek: 2};
  function tutar(anahtar, n) {
    if (n === 0) return anahtar === 'n0';
    if (anahtar[0] === 'n') return +anahtar.slice(1) === n;
    switch (anahtar) {
      case 'kirmizi': return KIRMIZI.has(n); case 'siyah': return !KIRMIZI.has(n);
      case 'tek': return n % 2 === 1; case 'cift': return n % 2 === 0;
      case 'dusuk': return n <= 18; case 'yuksek': return n >= 19;
      case 'd1': return n <= 12; case 'd2': return n > 12 && n <= 24; case 'd3': return n > 24;
      case 'k1': return n % 3 === 1; case 'k2': return n % 3 === 2; case 'k3': return n % 3 === 0;
    }
    return false;
  }
  const katsayi = a => a[0] === 'n' ? KAT.n : (a[0] === 'd' && a.length === 2) || (a[0] === 'k' && a.length === 2) ? 3 : 2;
  const R = {bahis: {}, son: {}, cip: 0, donuyor: false, gecmis: [], aci: 0, sonKaz: 0};
  const toplamBahis = () => Object.values(R.bahis).reduce((a, b) => a + b, 0);
  function carkSvg() {
    const seg = 360 / 37, rd = Math.PI / 180;
    const p = (r, a) => [(r * Math.sin(a * rd)).toFixed(2), (-r * Math.cos(a * rd)).toFixed(2)];
    let cep = '', yazi = '', ayrac = '';
    SIRA.forEach((n, i) => {
      const a0 = i * seg - seg / 2, a1 = i * seg + seg / 2;
      const [x0, y0] = p(80, a0), [x1, y1] = p(80, a1), [x2, y2] = p(58, a1), [x3, y3] = p(58, a0);
      const c = renk(n) === 'rY' ? '#1b8f3c' : renk(n) === 'rK' ? '#b3171d' : '#141414';
      cep += '<path d="M' + x0 + ' ' + y0 + 'A80 80 0 0 1 ' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'A58 58 0 0 0 ' + x3 + ' ' + y3 + 'Z" fill="' + c + '"/>';
      const [tx, ty] = p(74, i * seg);
      yazi += '<text x="' + tx + '" y="' + ty + '" transform="rotate(' + (i * seg).toFixed(2) + ' ' + tx + ' ' + ty + ')">' + n + '</text>';
      const [ax, ay] = p(80, a0), [bx, by] = p(50, a0);
      ayrac += '<line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '"/>';
    });
    let kol = '';
    for (let i = 0; i < 4; i++) kol += '<rect x="-4" y="-46" width="8" height="40" rx="4" transform="rotate(' + (i * 90 + 45) + ')"/>';
    return '<svg viewBox="-112 -112 224 224" class="rlSvg"><defs>' +
      '<radialGradient id="rlAhsap" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#8a4b22"/><stop offset=".7" stop-color="#5a2c10"/><stop offset="1" stop-color="#2b1306"/></radialGradient>' +
      '<radialGradient id="rlOrta" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#c9952e"/><stop offset="1" stop-color="#6b4710"/></radialGradient>' +
      '<radialGradient id="rlKoni" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#6b3a18"/><stop offset="1" stop-color="#341707"/></radialGradient>' +
      '<radialGradient id="rlBil" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e6e6e6"/><stop offset="1" stop-color="#9a9a9a"/></radialGradient></defs>' +
      '<circle r="110" fill="url(#rlAhsap)" stroke="#d4af37" stroke-width="3"/><circle r="96" fill="#2a1408" stroke="#3d1e0b" stroke-width="2"/>' +
      '<circle r="96" fill="none" stroke="#d4af3733" stroke-width="8"/>' +
      '<g id="rlCarkG"><circle r="82" fill="#d4af37"/>' + cep +
      '<g class="rlYazi">' + yazi + '</g><g stroke="#e8c85a" stroke-width="1.1">' + ayrac + '</g>' +
      '<circle r="58" fill="none" stroke="#e8c85a" stroke-width="1.5"/><circle r="50" fill="url(#rlKoni)" stroke="#d4af37" stroke-width="2"/>' +
      '<g fill="url(#rlOrta)" stroke="#6b4710" stroke-width=".8">' + kol + '</g><circle r="11" fill="url(#rlOrta)" stroke="#6b4710"/></g>' +
      '<circle id="rlBilye" r="4.6" fill="url(#rlBil)" stroke="#0005" stroke-width=".6" cx="0" cy="-90"/></svg>';
  }
  function tahtaKur() {
    const T = $('rlTahta'); if (T.children.length) return;
    const h = [];
    // dikey (p) ve yatay (l) yerleşim: --pr/--pc ve --lr/--lc
    const hucre = (anahtar, etiket, sinif, pr, pc, lr, lc) => h.push('<button class="rlH ' + sinif + '" data-b="' + anahtar + '" style="--pr:' + pr + ';--pc:' + pc + ';--lr:' + lr + ';--lc:' + lc + '"><span>' + etiket + '</span><i class="rlFis"></i></button>');
    hucre('n0', '0', 'y', '1/2', '3/6', '1/4', '1/2');
    for (let n = 1; n <= 36; n++) {
      const sat = Math.ceil(n / 3), sut = (n - 1) % 3; // dikey: satır 2..13, sütun 3..5
      hucre('n' + n, n, renk(n), (sat + 1) + '', (sut + 3) + '', (3 - sut) + '', (sat + 1) + '');
    }
    ['k1', 'k2', 'k3'].forEach((k, i) => hucre(k, '2:1', 'dis', '14', (i + 3) + '', (3 - i) + '', '14'));
    ['d1', 'd2', 'd3'].forEach((d, i) => hucre(d, (i + 1) + '. 12', 'dis', (2 + i * 4) + '/' + (6 + i * 4), '2', '4', (2 + i * 4) + '/' + (6 + i * 4)));
    [['dusuk', '1–18'], ['cift', 'ÇİFT'], ['kirmizi', '<b class="rk"></b>'], ['siyah', '<b class="rs"></b>'], ['tek', 'TEK'], ['yuksek', '19–36']].forEach(([a, e], i) =>
      hucre(a, e, 'dis', (2 + i * 2) + '/' + (4 + i * 2), '1', '5', (2 + i * 2) + '/' + (4 + i * 2)));
    T.innerHTML = h.join('');
    T.querySelectorAll('.rlH').forEach(b => b.onclick = () => bahisKoy(b.dataset.b));
    const C = $('rlCipler');
    C.innerHTML = '';
    CIP.forEach(([d, c], i) => { const b = document.createElement('button'); b.className = 'cipB'; b.style.setProperty('--c', c); b.innerHTML = '<img src="a/fy/tek.webp" alt=""><b>' + kisa(d) + '</b>'; b.onclick = () => { R.cip = i; cal('pas', 0, .4); ruletUst(); }; C.appendChild(b); });
  }
  function bahisKoy(a) {
    if (R.donuyor) return;
    const d = CIP[R.cip][0], ust = MASA_UST[seviyeSinir()];
    if (toplamBahis() + d > ust) { tost('Masa sınırı ' + kisa(ust) + ' · daha yüksek bahis için seviye atla'); return; }
    if (v.cuzdan < toplamBahis() + d) { tost('Bu bahis için fasulyen yetmiyor'); return; }
    R.bahis[a] = (R.bahis[a] || 0) + d; cal('fis'); ruletUst();
  }
  function ruletUst() {
    const T = $('rlTahta');
    T.querySelectorAll('.rlH').forEach(b => { const m = R.bahis[b.dataset.b] || 0; const f = b.querySelector('.rlFis'); f.textContent = m ? kisa(m) : ''; f.hidden = !m; });
    $('rlCipler').querySelectorAll('.cipB').forEach((b, i) => { b.classList.toggle('sec', i === R.cip); b.hidden = CIP[i][0] > MASA_UST[seviyeSinir()]; });
    const t = toplamBahis();
    $('rlCuzdan').textContent = tamSayi(v.cuzdan - (R.donuyor ? 0 : t));
    $('rlMasada').textContent = tamSayi(t);
    $('rlCevir').disabled = R.donuyor || !t;
    $('rlTemizle').disabled = R.donuyor || !t;
    const sonT = Object.values(R.son).reduce((a, b) => a + b, 0);
    $('rlTekrar').disabled = R.donuyor || !sonT || t > 0;
    $('rlIkiye').disabled = R.donuyor || !t;
    $('rlGecmis').innerHTML = R.gecmis.map(n => '<span class="' + renk(n) + '">' + n + '</span>').join('');
  }
  function bilyeKonum(aci, r, carkAci) {
    const a = (aci) * Math.PI / 180;
    const b = $('rlBilye'); b.setAttribute('cx', (r * Math.sin(a)).toFixed(2)); b.setAttribute('cy', (-r * Math.cos(a)).toFixed(2));
    $('rlCarkG').setAttribute('transform', 'rotate(' + carkAci.toFixed(2) + ')');
  }
  async function ruletCevir() {
    const t = toplamBahis();
    if (R.donuyor || !t) return;
    if (v.cuzdan < t) { tost('Bu bahis için fasulyen yetmiyor'); return; }
    R.donuyor = true; v.cuzdan -= t; kaydet(); ustGuncelle(); cal('fis'); ruletUst();
    clearTimeout(R.kapat); $('ekranRulet').classList.add('donus');
    $('rlSonuc').className = 'rlSonuc'; $('rlTahta').querySelectorAll('.rlH.isik').forEach(x => x.classList.remove('isik'));
    const sonuc = rnd(37), cep = SIRA.indexOf(sonuc), seg = 360 / 37;
    const T = 5200, Tb = .82, W0 = R.aci, Wtop = 360 * 2 + rnd(360);
    const relF = cep * seg, Rtop = 360 * 5 + rnd(360);
    const bas = performance.now();
    await new Promise(ok => {
      const kare = s => {
        const x = Math.min(1, (s - bas) / T);
        const W = W0 + Wtop * (1 - Math.pow(1 - x, 3));
        const xb = Math.min(1, x / Tb), rel = relF - Rtop * (1 - Math.pow(1 - xb, 2.4));
        let r = 90;
        if (x > .55) { const y = Math.min(1, (x - .55) / (Tb - .55)); r = 90 - 26 * y + (y < 1 ? 5 * Math.abs(Math.sin(y * Math.PI * 3)) * (1 - y) : 0); }
        bilyeKonum(W + rel, r, W);
        if (x < 1) requestAnimationFrame(kare); else { R.aci = W % 360; ok(); }
      };
      requestAnimationFrame(kare);
      setTimeout(() => ses(700, .04, 'square'), T * Tb * 1000 / 1000);
    });
    // sonuç
    let odeme = 0; const kazanan = [];
    for (const [a, m] of Object.entries(R.bahis)) if (tutar(a, sonuc)) { odeme += m * katsayi(a); kazanan.push(a); }
    const net = odeme - t, I = ist(); I.rt++;
    v.cuzdan += odeme; R.sonKaz = odeme;
    R.gecmis.unshift(sonuc); R.gecmis = R.gecmis.slice(0, 12);
    const S0 = $('rlSonuc'); S0.className = 'rlSonuc acik ' + renk(sonuc);
    S0.innerHTML = '<b>' + sonuc + '</b><span>' + (sonuc === 0 ? 'SIFIR' : (KIRMIZI.has(sonuc) ? 'KIRMIZI' : 'SİYAH') + ' · ' + (sonuc % 2 ? 'TEK' : 'ÇİFT')) + '</span>' + (odeme ? '<em>+' + tamSayi(odeme) + '</em>' : '');
    $('rlTahta').querySelector('[data-b="n' + sonuc + '"]').classList.add('isik');
    if (net > 0) { I.rk++; if (odeme > I.re) I.re = odeme; cal('topla'); cal('kazan', 200); if (kazanan.some(a => a[0] === 'n')) { parti('Tam isabet! ' + sonuc); ligPuan(10); } }
    else if (odeme) cal('topla'); else cal('vus');
    xpEkle(2);
    R.son = Object.assign({}, R.bahis); R.bahis = {};
    kaydet(); ustGuncelle();
    R.donuyor = false; ruletUst();
    R.kapat = setTimeout(() => $('ekranRulet').classList.remove('donus'), 2200);
  }
  function ruletTablo() {
    khModal('Rulet kuralları',
      '<p class="ipucu"><b>Avrupa ruleti:</b> çarkta 0–36 arası 37 cep var. Bir fiş seç, tahtada bahis yapmak istediğin yere dokun, sonra <b>ÇEVİR</b>.</p>' +
      '<div class="odSatir"><span>Tek sayı (0 dahil)</span><b>35\'e 1</b></div>' +
      '<div class="odSatir"><span>1. 12 / 2. 12 / 3. 12</span><b>2\'ye 1</b></div>' +
      '<div class="odSatir"><span>Sütun (2:1)</span><b>2\'ye 1</b></div>' +
      '<div class="odSatir"><span>Kırmızı / Siyah · Tek / Çift · 1–18 / 19–36</span><b>1\'e 1</b></div>' +
      '<p class="ipucu">Top 0\'a düşerse 0 dışındaki tüm bahisler kaybeder. Kasa avantajı her bahiste %2,7\'dir: uzun vadede bahislerin bu kadarı kasada kalır.</p>' +
      '<p class="ipucu"><b>Tekrarla</b> son elin bahislerini yeniden koyar, <b>×2</b> masadaki bahisleri ikiye katlar. Masa sınırı seviyenle yükselir. Yalnızca eğlence içindir; fasulye paraya ya da ödüle çevrilemez.</p>');
  }

  // ================= ortak =================
  function khModal(baslik, html) {
    $('khBaslik').textContent = baslik; $('khMetin').innerHTML = html; $('khModal').hidden = false;
    $('khModal').querySelector('.kutu').scrollTop = 0;
  }
  function ruletAc() {
    adGerekli(); goster('ekranRulet');
    if (!$('rlCark').children.length) { $('rlCark').innerHTML = carkSvg(); bilyeKonum(0, 90, 0); }
    tahtaKur(); ruletUst();
    window.Rehber && Rehber.ozel && Rehber.ozel('rulet');
  }
  function kur() {
    if (!$('ekranSlot')) return;
    document.querySelectorAll('[data-mod="slot"],[data-mod="rulet"]').forEach(b => { b.hidden = !KUMARHANE_ACIK; });
    if (!KUMARHANE_ACIK) document.body.classList.add('kumarhaneYok');
    if (!KUMARHANE_ACIK) return;
    $('slotBtn').onclick = () => { cal('pas', 0, .4); slotSalonAc(); };
    $('ruletBtn').onclick = () => { cal('pas', 0, .4); ruletAc(); };
    $('salonLobi').onclick = () => goster('ekranAna');
    $('slotLobi').onclick = () => { if (S.oto) { S.oto = 0; slotUst(); } if (S.donuyor) { tost('Çevirme bitince salona dönebilirsin'); return; } slotSalonAc(); };
    $('rlLobi').onclick = () => { if (R.donuyor) return; R.bahis = {}; goster('ekranAna'); };
    const bahisKaydet = () => { durumSakla(); cal('pas', 0, .4); slotUst(); };
    $('slotEksi').onclick = () => { if (S.bi > 0) S.bi--; bahisKaydet(); };
    $('slotArti').onclick = () => { if (BAHIS[S.bi + 1] && BAHIS[S.bi + 1] <= BAHIS_UST[seviyeSinir()]) S.bi++; else tost('Daha yüksek bahis için seviye atla'); bahisKaydet(); };
    $('slotCevir').onclick = () => { if (S.oto) { S.oto = 0; slotUst(); return; } slotCevir(); };
    $('slotOto').onclick = () => slotOto();
    $('slotTablo').onclick = slotBilgi;
    if (window.ResizeObserver) new ResizeObserver(boyutla).observe($('slotIzgaraKutu'));
    addEventListener('resize', boyutla);
    $('rlTablo').onclick = ruletTablo;
    $('rlCevir').onclick = ruletCevir;
    $('rlTemizle').onclick = () => { R.bahis = {}; cal('pas', 0, .5); ruletUst(); };
    $('rlTekrar').onclick = () => {
      const t = Object.values(R.son).reduce((a, b) => a + b, 0);
      if (t > v.cuzdan) { tost('Bu bahis için fasulyen yetmiyor'); return; }
      if (t > MASA_UST[seviyeSinir()]) { tost('Masa sınırını aşıyor'); return; }
      R.bahis = Object.assign({}, R.son); cal('fis'); ruletUst();
    };
    $('rlIkiye').onclick = () => {
      const t = toplamBahis();
      if (t * 2 > v.cuzdan) { tost('Bu bahis için fasulyen yetmiyor'); return; }
      if (t * 2 > MASA_UST[seviyeSinir()]) { tost('Masa sınırını aşıyor'); return; }
      for (const a in R.bahis) R.bahis[a] *= 2; cal('fis'); ruletUst();
    };
  }
  window.Kumarhane = {acik: KUMARHANE_ACIK, slotSalonAc, makineAc, ruletAc, _tutar: tutar, _katsayi: katsayi, _R: R, _S: S, _BAHIS: BAHIS};
  kur();
})();
