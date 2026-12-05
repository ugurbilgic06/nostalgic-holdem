/* Nostalgic Texas Hold'em — Slot salonu (20 makine; rulet a/rulet.js).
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



  // ================= 1.44 GERÇEK MAKİNE SESLERİ (Fusehive · Mechanical Casino Slots, lisanslı) =================
  // a/fh/ içindeki kayıtlar WebAudio ile çalınır; dosya yoksa (ör. web sürümü) sentez seslere düşer.
  const FH_AD = ['ding', 'don', 'dur1', 'dur2', 'ozel', 'kucuk_l', 'kucuk_s', 'orta_l', 'orta_s', 'zil_l', 'zil_s', 'jeton_l', 'orta', 'buyuk', 'jp', 'kredi'];
  const FH = {}; let fhYuklendi = false;
  function fhYukle() {
    if (fhYuklendi) return; fhYuklendi = true;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    FH_AD.forEach(a => fetch('a/fh/' + a + (/_l$|^don$|^ding$/.test(a) ? '.wav' : '.mp3')).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(x => { FH[a] = x; }).catch(() => {}));
  }
  const fhVar = a => !!FH[a] && v.ses && !window.__arkada && (v.sesAyar || {}).kazan !== false;
  function fhCal(a, vol, t0, hiz) {
    if (!fhVar(a)) return false;
    try { ac.resume && ac.resume(); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = FH[a]; if (hiz) s.playbackRate.value = hiz; g.gain.value = vol || 1; s.connect(g); g.connect(ac.destination); s.start(ac.currentTime + (t0 || 0)); return true; } catch (e) { return false; }
  }
  function fhDongu(a, vol) {
    if (!fhVar(a)) return null;
    try { ac.resume && ac.resume(); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = FH[a]; s.loop = true; g.gain.value = vol || 1; s.connect(g); g.connect(ac.destination); s.start();
      return () => { try { const t = ac.currentTime; g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .08); s.stop(t + .1); } catch (e) {} };
    } catch (e) { return null; }
  }
  // ================= KUMARHANE ORTAMI (1.42) =================
  // Slot salonunda kısık, döngülü makine sesi (a/kh_ortam.mp3, sentezlendi). Ayarlar'dan ya da başlıktaki düğmeden kapanır.
  const ORTAM_SES = .2;
  let ortamEl = null, ortamKis = 0;
  const ortamAcik = () => v.ses && (v.sesAyar || {}).ortam !== false;
  window.ortamGuncelle = () => {
    const cal2 = ortamAcik() && document.body.classList.contains('slotta') && !document.hidden && !window.__arkada;
    if (document.body.classList.contains('slotta')) fhYukle();
    if (cal2) {
      if (!ortamEl) { ortamEl = new Audio('a/fh/ortam.mp3'); ortamEl.onerror = () => { if (!/kh_ortam/.test(ortamEl.src)) { ortamEl.src = 'a/kh_ortam.mp3'; window.ortamGuncelle(); } }; ortamEl.loop = true; ortamEl.preload = 'auto'; }
      ortamEl.volume = Date.now() < ortamKis ? ORTAM_SES * .35 : ORTAM_SES;
      if (ortamEl.paused) ortamEl.play().catch(() => {});
    } else if (ortamEl && !ortamEl.paused) ortamEl.pause();
    document.querySelectorAll('.ortamBtn').forEach(b => b.classList.toggle('kapali', !ortamAcik()));
  };
  document.addEventListener('visibilitychange', () => window.ortamGuncelle());
  document.querySelectorAll('.ortamBtn').forEach(b => b.onclick = () => { v.sesAyar = v.sesAyar || {}; if (!v.ses) { v.ses = true; v.sesAyar.ortam = true; } else v.sesAyar.ortam = v.sesAyar.ortam === false; kaydet(); cal('pas', 0, .4); ustGuncelle(); tost(ortamAcik() ? T('Kumarhane sesi açık') : T('Kumarhane sesi kapalı')); });
  // büyük kazançta ortam sesi kısa süre kısılır ki kutlama duyulsun
  function ortamKisik(ms) { ortamKis = Date.now() + ms; window.ortamGuncelle(); setTimeout(() => window.ortamGuncelle(), ms + 50); }
  // makinenin tepesindeki ışık: kazançta yanıp söner, büyük kazançta döner
  let isikZ = 0;
  function tepeIsik(tur) {
    const L = $('tepeIsik'); if (!L) return; clearTimeout(isikZ); L.className = 'tepeIsik'; void L.offsetWidth; L.classList.add(tur);
    if (tur === 'buyuk') ortamKisik(6000);
    isikZ = setTimeout(() => { L.className = 'tepeIsik'; }, tur === 'buyuk' ? 6000 : tur === 'orta' ? 2400 : 1500);
  }
  // havai fişek: tam ekran tuval, kısa süre
  function havaiFisek(ms) {
    if (matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'havaiFisek'; document.body.appendChild(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const RENK = ['#ffd23b', '#ff5a3b', '#fff6c8', '#7fe0ff', '#c58bff', '#7dff9a'], P = []; let son = 0; const bas = performance.now();
    const patla = () => { const x = W * (.15 + Math.random() * .7), y = H * (.12 + Math.random() * .35), r = RENK[Math.floor(Math.random() * RENK.length)], n = 46 + Math.floor(Math.random() * 30);
      for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, h = 2.2 + Math.random() * 2.6; P.push({x, y, vx: Math.cos(a) * h, vy: Math.sin(a) * h, o: 1, r}); } cal('pas', 0, .25); };
    const kare = t => {
      const gec = t - bas; if (gec < ms - 900 && t - son > 380) { son = t; patla(); }
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.x += p.vx; p.y += p.vy; p.vy += .045; p.vx *= .985; p.vy *= .985; p.o -= .013; if (p.o <= 0) { P.splice(i, 1); continue; }
        c.globalAlpha = p.o; c.fillStyle = p.r; c.beginPath(); c.arc(p.x, p.y, 2.2, 0, 7); c.fill(); }
      if (gec < ms || P.length) requestAnimationFrame(kare); else cv.remove();
    };
    requestAnimationFrame(kare);
  }
  window.__kh = {tepeIsik: x => tepeIsik(x), havaiFisek: x => havaiFisek(x), ortam: () => ortamEl};
  // ================= SLOT SALONU (20 makine, motor: a/slotlar.js) =================
  const SM = window.SlotMotor;
  SM.rngAyarla(() => rnd(1 << 30) / (1 << 30));
  const BAHIS = [500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1250000, 2500000];
  const BAHIS_UST = [0, 25000, 250000, 1250000, 2500000];
  const CIZGI_RENK = ['#ffd54a', '#4fc3f7', '#81c784', '#ff8a65', '#ba68c8', '#f06292', '#4dd0e1', '#aed581', '#ffb74d', '#9575cd'];
  const S = {m: null, bi: 1, durum: {}, donuyor: false, oto: 0, son: 0, boyut: null};
  const bekle = ms => new Promise(ok => setTimeout(ok, ms));
  const makineAcik = m => sv(v.xp) >= m.sv;
  function semHtml(m, s, ek) {
    if (s === ' ' || s === undefined) return '';
    const d = m.sem[s] || {};
    if (d.bos) return '';
    // 7, BAR ve harfler three.js ile 3B işlenmiş görseller (araclar/sembol3d); diğerleri Fluent 3D
    const u3 = d.yedi ? 'yedi' : d.bar !== undefined ? 'bar' + d.bar : d.t ? d.t : '';
    let h = u3 ? '<img class="s3d' + (d.altin ? ' altin' : '') + '" src="a/s/3d_' + u3.toLowerCase() + '.webp" alt="' + (d.yedi ? '7' : d.bar !== undefined ? 'BAR' : d.t) + '">' : '<img src="' + d.g + '" alt="">';
    if (d.etiket) h += '<em>' + d.etiket + '</em>';
    if (ek) h += '<b class="rozet' + (/^[A-Z]{4,}$/.test(ek) ? ' jp' : '') + '">' + ek + '</b>';
    return h;
  }
  const bolum = m => m.bolum || (m.id === 'nostalji7' ? 'nostalji' : 'yeni');
  // ---- 3B makaralar (a/uc3d.js, three.js). Klasik makaralar tambur (Makara3D), patlayan/kayan/değişken satırlı
  // makineler karo ızgarası (Izgara3D). R3: o anki makinenin çizicisi. ----
  let uc3dSoz = null, M3 = null, I3 = null, R3 = null;
  window.uc3dYukle = () => uc3dSoz || (uc3dSoz = window.Makara3D ? Promise.resolve() : new Promise((ok, red) => {
    const sc = document.createElement('script'); sc.src = 'a/uc3d.js'; sc.async = true; sc.onload = ok; sc.onerror = () => { uc3dSoz = null; red(); };
    document.head.appendChild(sc);
  }));
  const uc3Uygun = m => v.uc3 === 1; // 1.34: varsayılan düz (2B) makaralar; 3B yalnızca açıkça seçilirse
  const izgaraMi = m => !!m.degisken || !!m.dusme || m.tip === 'heryer' || m.tip === 'kume';
  // 1.31: canlı tambur rengi — yeni nesilde temanın açık vurgusundan pastel, klasikte parlak fildişi
  const tamburRenk = m => { if (bolum(m) === 'nostalji') return '#fbf4e2'; const h = (m.tema[2] || '#ffffff').replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); const k = (x, i) => Math.round(x + (255 - x) * i); const r = k(n >> 16 & 255, .55), g = k(n >> 8 & 255, .55), b = k(n & 255, .55); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); };
  const semKaynak = (m, s) => { const d = m.sem[s] || {}; if (d.bos) return null; const u3 = d.yedi ? 'yedi' : d.bar !== undefined ? 'bar' + d.bar : d.t ? d.t : ''; return u3 ? 'a/s/3d_' + u3.toLowerCase() + '.webp' : d.g || null; };
  function uc3Hazirla(m) {
    R3 = null;
    if (!uc3Uygun(m)) return false;
    if (izgaraMi(m)) {
      if (!I3 && window.Izgara3D) { try { I3 = Izgara3D.kur(); } catch (e) { I3 = null; } if (!I3) v.uc3 = 0; }
      if (!I3) return false;
    } else {
      if (!M3 && window.Makara3D) { try { M3 = Makara3D.kur(); } catch (e) { M3 = null; } if (!M3) v.uc3 = 0; }
      if (!M3) return false;
    }
    const kaynak = {}, oran = {}, buyuk = {};
    for (const sm in m.sem) { const k = semKaynak(m, sm); if (!k) continue; kaynak[sm] = k; if (/\/3d_/.test(k)) { oran[k] = 0.96; buyuk[sm] = 1; } else oran[k] = 0.82; }
    const dolgu = c => { if (m.serit) return m.serit[c]; return Object.keys(m.a || {}).filter(x => x !== m.bonus && x !== m.scatter && x !== m.bomba && x !== m.wild); };
    if (izgaraMi(m)) { R3 = I3; I3.makine({sut: m.sut, kaynak, oran, buyuk, renk: tamburRenk(m)}); }
    else { R3 = M3; M3.makine({sut: m.sut, sat: m.sat, kaynak, oran, buyuk, dolgu, koyu: false, renk: tamburRenk(m)}); }
    return true;
  }
  function salonCiz() {
    const L = $('slotSalonListe'); L.innerHTML = '';
    const sirali = ['nostalji', 'yeni'].flatMap(b => SM.MAKINE.filter(m => bolum(m) === b).sort((a, c) => a.sv - c.sv));
    let sonB = '';
    for (const m of sirali) {
      if (bolum(m) !== sonB) {
        sonB = bolum(m); const h = document.createElement('div'); h.className = 'salonBolum';
        h.innerHTML = sonB === 'nostalji' ? T('NOSTALJİK') + ' <small>' + T('eski usul makaralar, BAR ve 7\'ler') + '</small>' : T('YENİ NESİL') + ' <small>' + T('bonuslar, büyüyen ödüller, biriktiren makineler') + '</small>';
        L.appendChild(h);
      }
      const acik = makineAcik(m), kart = document.createElement('button');
      kart.className = 'slotKart' + (acik ? '' : ' kilitli');
      kart.style.setProperty('--t1', m.tema[0]); kart.style.setProperty('--t2', m.tema[1]); kart.style.setProperty('--t3', m.tema[2]);
      // önizleme: makinenin kimliğini taşıyan 3 sembol (tanımlıysa m.onizle, yoksa en çok ödeyen resimli semboller)
      const ust = m.onizle || Object.keys(m.o).filter(s => m.sem[s] && m.sem[s].g).sort((a, b) => (m.o[b][m.o[b].length - 1] || 0) - (m.o[a][m.o[a].length - 1] || 0)).slice(0, 3);
      kart.innerHTML = (m.biriktir ? '<span class="skRozet">' + T('BİRİKTİREN') + '</span>' : bolum(m) === 'nostalji' ? '<span class="skRozet nos">' + T('KLASİK') + '</span>' : '') +
        '<span class="skSem">' + (ust.length ? ust : Object.keys(m.sem).filter(s => m.sem[s].g).slice(0, 3)).map(s => m.sem[s].g ? '<img src="' + m.sem[s].g + '" alt="">' : '<span class="skMini">' + semHtml(m, s) + '</span>').join('') + '</span><b>' + esc(m.ad) + '</b><small>' + esc(m.alt) + '</small>' + (RISK[m.id] ? '<span class="skRisk r' + RISK[m.id] + '">' + '●'.repeat(RISK[m.id]) + '<i>' + '●'.repeat(3 - RISK[m.id]) + '</i> ' + T(RISK_AD[RISK[m.id]]) + '</span>' : '') +
        (acik ? '' : '<span class="skKilit">🔒 Seviye ' + m.sv + '</span>');
      kart.onclick = () => { if (!acik) { tost(m.ad + ' seviye ' + m.sv + '\'de açılır'); cal('pas', 0, .4); return; } cal('pas', 0, .4); makineAc(m); };
      L.appendChild(kart);
    }
    $('salonCuzdan').textContent = tamSayi(v.cuzdan); $('salonSay').textContent = T('{0} makine', SM.MAKINE.length);
  }
  function slotSalonAc() { adGerekli(); S.oto = 0; if (M3) M3.dur(); if (I3) I3.dur(); goster('ekranSlotSalon'); salonCiz(); window.uc3dYukle().catch(() => {}); }
  function makineAc(m) {
    if (S.donuyor) return;
    S.m = m; S.durum = (v.kh && v.kh.d && v.kh.d[m.id]) || {}; S.son = 0;
    const kb = v.kh && v.kh.b && v.kh.b[m.id]; S.bi = kb !== undefined ? kb : 1;
    goster('ekranSlot');
    const E = $('ekranSlot'); E.style.setProperty('--t1', m.tema[0]); E.style.setProperty('--t2', m.tema[1]); E.style.setProperty('--t3', m.tema[2]);
    $('slotAd').textContent = m.ad.toLocaleUpperCase('tr'); $('slotAlt2').textContent = m.alt;
    $('slotKazan').className = 'slotKazan'; $('slotKazan').textContent = '';
    izgaraKur(); slotUst(); durumYaz();
    // 3B paket henüz yüklenmediyse yüklenince aynı makineyi 3B'ye geçir
    if (!window.Makara3D && uc3Uygun(m)) window.uc3dYukle().then(() => { if (S.m === m && !S.donuyor && !$('ekranSlot').hidden) izgaraKur(); }).catch(() => {});
    if (S.durum.secim) secimAc();
    window.Rehber && Rehber.ozel && Rehber.ozel('slot');
    sansCiz();
  }
  function durumSakla() { v.kh = Object.assign({}, v.kh); v.kh.d = Object.assign({}, v.kh.d, {[S.m.id]: S.durum}); v.kh.b = Object.assign({}, v.kh.b, {[S.m.id]: S.bi}); kaydet(); }
  // ---- ızgara çizimi ----
  function olc() {
    const m = S.m, K = $('slotIzgaraKutu'), E = $('ekranSlot');
    E.classList.remove('sik'); // ölçmeden önce kabin tam boyunda
    const W = K.clientWidth - 20, Hh = K.clientHeight - 20;
    const sat = m.degisken ? m.degisken[1] : m.sat;
    // 1.35: hücreler biraz uzayabilir (en çok 1,25×), artan yer makaraların üstünde/altında yarım görünen sembollerle dolar
    const hucre = Math.max(24, Math.floor(Math.min(W / m.sut, Hh / sat)));
    const hy = S.uc3 ? hucre : Math.max(hucre, Math.floor(Math.min(Hh / sat, hucre * 1.25)));
    const artan = Hh - hy * sat, peek = S.uc3 || m.degisken ? 0 : Math.max(0, Math.min(Math.floor(hy * .95), Math.floor((artan - 16) / 2)));
    E.classList.toggle('sik', artan - 2 * peek > 90);
    return {hucre, hy, sat, peek, w: hucre * m.sut, h: hy * sat};
  }
  // makaraların üstünde ve altında yarım görünen semboller (yalnız süs; oyuna dahil değil)
  function peekKur() {
    const K = $('slotIzgaraKutu'), m = S.m, b = S.boyut;
    K.querySelectorAll('.slotPeek').forEach(x => x.remove());
    if (!b || !b.peek) return;
    ['ust', 'alt'].forEach(yer => {
      const P = document.createElement('div'); P.className = 'slotPeek ' + yer;
      P.style.width = b.w + 'px'; P.style.height = b.peek + 'px';
      for (let c = 0; c < m.sut; c++) { const d = document.createElement('div'); d.className = 'pkSut'; d.style.setProperty('--hy', b.hy + 'px'); d.innerHTML = '<div class="pkHucre">' + semHtml(m, rastSem(m, c)) + '</div>'; P.appendChild(d); }
      K.appendChild(P);
    });
    peekYer();
  }
  function peekYer() {
    const K = $('slotIzgaraKutu'), I = $('slotIzgara'), b = S.boyut; if (!b || !b.peek) return;
    const rk = K.getBoundingClientRect(), ri = I.getBoundingClientRect();
    K.querySelectorAll('.slotPeek').forEach(P => { P.style.left = (ri.left - rk.left) + 'px'; P.style.top = (P.classList.contains('ust') ? ri.top - rk.top - b.peek - 6 : ri.bottom - rk.top + 6) + 'px'; });
  }
  function peekDondur(c, sure) {
    document.querySelectorAll('#slotIzgaraKutu .slotPeek').forEach(P => { const d = P.children[c]; if (!d) return; d.classList.add('donuyor'); setTimeout(() => { d.classList.remove('donuyor'); d.firstChild.innerHTML = semHtml(S.m, rastSem(S.m, c)); }, Math.max(200, sure - 60)); });
  }
  function izgaraKur() {
    const m = S.m, I = $('slotIzgara'), svg = $('slotCizgi');
    svg.remove(); I.innerHTML = '';
    S.boyut = olc();
    I.style.width = S.boyut.w + 'px'; I.style.height = S.boyut.h + 'px';
    I.style.setProperty('--hc', S.boyut.hucre + 'px');
    I.classList.toggle('tekCizgi', m.tip === 'cizgi' && m.cizgi.length === 1);
    for (let c = 0; c < m.sut; c++) { const k = document.createElement('div'); k.className = 'sutun'; k.innerHTML = '<div class="serit"></div>'; I.appendChild(k); }
    const ilk = S.sonIz && S.sonIz.id === m.id ? S.sonIz.iz : null;
    const iz = ilk || Array.from({length: m.sut}, (_, c) => Array.from({length: m.degisken ? 4 : m.sat}, () => rastSem(m, c)));
    S.uc3 = uc3Hazirla(m);
    I.classList.toggle('uc3', S.uc3);
    I.classList.toggle('uc3iz', S.uc3 && R3 === I3);
    if (S.uc3) { I.appendChild(R3.tuval); R3.boyut(S.boyut.w, S.boyut.h); }
    for (let c = 0; c < m.sut; c++) sutunCiz(c, iz[c]);
    I.appendChild(svg);
    $('slotCizgi').setAttribute('viewBox', '0 0 ' + (m.sut * 100) + ' ' + ((m.degisken ? m.degisken[1] : m.sat) * 100));
    $('slotCizgi').innerHTML = '';
    requestAnimationFrame(peekKur);
  }
  // ---- kol: aşağı çekince (ya da dokununca) ÇEVİR'e basar ----
  function kolKur() {
    const K = $('slotKol'); if (!K) return;
    const L = () => Math.max(60, K.clientHeight - 24);
    const kAyar = k => { K.style.setProperty('--k', k.toFixed(3)); };
    const kSimdi = () => parseFloat(K.style.getPropertyValue('--k')) || 1;
    let anZ = 0;
    const anim = (hedef, ms, son) => {
      cancelAnimationFrame(anZ); const b = kSimdi(), t0 = performance.now();
      const f = t => { const x = Math.min(1, (t - t0) / ms), e = hedef < b ? x * x : 1 - Math.pow(1 - x, 3) * Math.cos(x * 6) * (1 - x * .4);
        kAyar(b + (hedef - b) * Math.min(1.08, e)); if (x < 1) anZ = requestAnimationFrame(f); else { kAyar(hedef); son && son(); } };
      anZ = requestAnimationFrame(f);
    };
    const hazir = () => !S.donuyor && !$('slotCevir').disabled && !$('ekranSlot').hidden;
    const tikirti = () => { for (let i = 0; i < 4; i++) setTimeout(() => { try { ses(260 - i * 25, .025, 'square'); } catch (e) {} }, i * 45); };
    const birakCevir = () => { K.classList.add('cekiliyor'); tikirti(); $('slotCevir').click(); anim(1, 650, () => K.classList.remove('cekiliyor')); };
    let suruk = null;
    K.addEventListener('pointerdown', e => {
      if (!hazir()) return;
      K.style.setProperty('--L', L() + 'px');
      try { K.setPointerCapture(e.pointerId); } catch (x) {}
      suruk = {y: e.clientY, k: 1, oynadi: false}; K.classList.add('cekiliyor');
    });
    K.addEventListener('pointermove', e => {
      if (!suruk) return;
      const dy = e.clientY - suruk.y; if (Math.abs(dy) > 6) suruk.oynadi = true;
      suruk.k = Math.max(-0.8, Math.min(1, 1 - dy / (L() * 0.55))); kAyar(suruk.k);
    });
    const birak = () => {
      if (!suruk) return; const d = suruk; suruk = null;
      if (!hazir()) { anim(1, 300, () => K.classList.remove('cekiliyor')); return; }
      if (d.k < 0.15) birakCevir(); // yeterince çekildi
      else if (!d.oynadi) anim(-0.8, 170, birakCevir); // dokunma: kol kendisi iner
      else anim(1, 300, () => K.classList.remove('cekiliyor')); // az çekildi: geri döner, çevirmez
    };
    K.addEventListener('pointerup', birak); K.addEventListener('pointercancel', birak);
    K.addEventListener('contextmenu', e => e.preventDefault());
    // makaraları aşağı kaydırmak da kolu çeker
    const Z = $('slotIzgaraKutu'); let kay = null;
    const kayBasla = y => { kay = hazir() ? {y, k: false} : null; };
    const kayHareket = y => { if (kay && !kay.k && y - kay.y > 45) { kay.k = true; K.style.setProperty('--L', L() + 'px'); K.classList.add('cekiliyor'); anim(-0.8, 170, birakCevir); } };
    Z.addEventListener('touchstart', e => { if (e.touches.length === 1) kayBasla(e.touches[0].clientY); else kay = null; }, {passive: true});
    Z.addEventListener('touchmove', e => kayHareket(e.touches[0].clientY), {passive: true});
    Z.addEventListener('touchend', () => { kay = null; });
    Z.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) kayBasla(e.clientY); });
    Z.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') kayHareket(e.clientY); });
    Z.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') kay = null; });
    const durum = () => K.classList.toggle('kapali', !hazir());
    new MutationObserver(durum).observe($('slotCevir'), {attributes: true, attributeFilter: ['disabled']});
    if (window.ResizeObserver) new ResizeObserver(() => K.style.setProperty('--L', L() + 'px')).observe(K);
    durum();
  }
  function boyutla() {
    if (!S.m || S.donuyor || $('ekranSlot').hidden) return;
    const y = olc(); if (S.boyut && y.w === S.boyut.w && y.h === S.boyut.h && y.peek === S.boyut.peek) { requestAnimationFrame(peekYer); return; }
    S.boyut = y; const I = $('slotIzgara');
    I.style.width = y.w + 'px'; I.style.height = y.h + 'px'; I.style.setProperty('--hc', y.hucre + 'px');
    [...I.querySelectorAll('.sutun .serit')].forEach(sr => { const n = sr.children.length; [...sr.children].forEach(h => h.style.height = (y.h / n) + 'px'); });
    if (S.uc3 && R3) R3.boyut(y.w, y.h);
    requestAnimationFrame(peekKur);
  }
  function rastSem(m, c) { const l = Object.keys(m.a || {}).filter(s => s !== m.bonus && s !== m.scatter && s !== m.bomba && s !== m.wild); if (m.serit) { const s = m.serit[c]; return s[rnd(s.length)]; } return l[rnd(l.length)]; }
  const hucreH = (c, n) => S.boyut.h / n;
  function sutunCiz(c, kol, ekler, uc3Atla) {
    const sr = $('slotIzgara').children[c].firstChild, h = hucreH(c, kol.length);
    sr.style.transition = 'none'; sr.style.transform = 'translateY(0)';
    sr.innerHTML = kol.map((s, r) => '<div class="hucre' + (s === ' ' ? ' bos' : '') + '" style="height:' + h + 'px" data-s="' + s + '">' + semHtml(S.m, s, ekler && ekler[r]) + '</div>').join('');
    if (S.uc3 && R3 && !uc3Atla) R3.ayarla(c, kol);
  }
  function sutunDondur(c, kol, sure, ekler) {
    if (S.uc3 && R3) {
      const su = $('slotIzgara').children[c]; su.classList.add('donuyor3');
      return R3.dondur(c, kol, sure).then(() => { sutunCiz(c, kol, ekler); su.classList.remove('donuyor3'); ses(200 + c * 40, .05, 'square'); });
    }
    peekDondur(c, sure);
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
      else if (adim.para && adim.para[h] !== undefined) e[r] = kisa(Math.max(1, Math.floor(adim.para[h] * BAHIS[S.bi] * (m.balikBirim || 1))));
      else if (adim.degerler && adim.degerler[h] !== undefined) e[r] = typeof adim.degerler[h] === 'string' ? adim.degerler[h] : kisa(Math.floor(adim.degerler[h] * m.k * BAHIS[S.bi]));
      else if (adim.bomba && adim.bomba[h]) e[r] = '×' + adim.bomba[h];
    });
    return e;
  }
  // 1.43: gerçek makinelerdeki gibi eşleşme sesi — her kazanan çizgi için yükselen "dıt dıt dıt", kazanç sayacı tıkırtısı
  const DIT_NOTA = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637];
  function dit(f, t0, sure, vol, tip) {
    if (!v.ses || window.__arkada || (v.sesAyar || {}).kazan === false) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume && ac.resume();
      const t = ac.currentTime + (t0 || 0), d = sure || .07, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
      o.type = tip || 'square'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .07, t + .005); g.gain.setValueAtTime(vol || .07, t + d * .6); g.gain.exponentialRampToValueAtTime(.0008, t + d);
      o.connect(g); o2.connect(g); g.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + d + .02); o2.stop(t + d + .02);
    } catch (e) {}
  }
  // gerçek makinelerdeki "paytone": kredi sayılırken her adımda metalik zil (din) ve aralarda para şıngırtısı (çin) — kepçeye düşen jetonun taklidi
  function zil(f, t0, vol) {
    if (!v.ses || window.__arkada || (v.sesAyar || {}).kazan === false) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + (t0 || 0), g0 = ac.createGain(); g0.gain.value = vol || .09; g0.connect(ac.destination);
      [[1, 1, .55], [2.76, .45, .28], [5.4, .22, .16], [8.93, .1, .09]].forEach(([m, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .002); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(g0); o.start(t); o.stop(t + d + .02); });
    } catch (e) {}
  }
  function cin(t0, vol) {
    if (!v.ses || window.__arkada || (v.sesAyar || {}).kazan === false) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + (t0 || 0), g0 = ac.createGain(); g0.gain.value = vol || .05; g0.connect(ac.destination);
      [4870, 6930, 9120].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * (.97 + Math.random() * .06);
        g.gain.setValueAtTime(.7 / (i + 1), t); g.gain.exponentialRampToValueAtTime(.0005, t + .09 + Math.random() * .05); o.connect(g); g.connect(g0); o.start(t); o.stop(t + .16); });
    } catch (e) {}
  }
  // makaralar dönerken "gulu gulu gli gli": hızlı, iki tonlu elektronik dönüş melodisi; her makara durunca yükselen "din"
  const DUR_NOTA = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3];
  const DONME = [784, 988, 1175, 988, 880, 1047, 1319, 1047];
  function donmeSesi() {
    let dur = false, i = 0;
    const tik = () => { if (dur) return; dit(DONME[i % DONME.length] * (i % 16 < 8 ? 1 : 1.122), 0, .045, .03, 'triangle'); i++; setTimeout(tik, 58); };
    tik(); return () => { dur = true; };
  }
  // eşleşme: her kazanan çizgide eşleşen sembol başına yükselen metalik "ding" (gerçek kayıt); kayıt yoksa sentez zil
  const DING_HIZ = [1, 1.122, 1.26, 1.335, 1.498, 1.682];
  function eslesmeSesi(adim) {
    const n = Math.min(adim.kaz.length, 6); let t = 0;
    for (let i = 0; i < n; i++) {
      const adet = Math.max(2, Math.min(6, (adim.kaz[i].h || []).length || 3)), taban = i % 3 ? 1 + (i % 3) * .06 : 1;
      for (let j = 0; j < adet; j++) { if (!fhCal('ding', .55, t + j * .15, DING_HIZ[j] * taban)) zil(DIT_NOTA[Math.min(j + (i % 3), 7)], t + j * .15, .11); }
      t += adet * .15 + .14;
    }
    return t;
  }
  function kazancGoster(adim) {
    const m = S.m, I = $('slotIzgara');
    I.querySelectorAll('.hucre.kaz').forEach(x => x.classList.remove('kaz'));
    const svg = $('slotCizgi'); svg.innerHTML = '';
    if (S.uc3 && R3) R3.vurgu(adim.kaz.flatMap(k => k.h));
    const sat = m.degisken ? m.degisken[1] : m.sat;
    adim.kaz.forEach((k, i) => {
      k.h.forEach(([c, r]) => { const x = I.children[c] && I.children[c].firstChild.children[r]; if (x) x.classList.add('kaz'); });
      if (k.cz !== undefined && m.tip === 'cizgi') {
        const L = m.cizgi[k.cz];
        svg.innerHTML += '<polyline points="' + L.map((r, c) => (c * 100 + 50) + ',' + (r * 100 + 50)).join(' ') + '" stroke="' + CIZGI_RENK[k.cz % CIZGI_RENK.length] + '"/>';
      }
    });
  }
  // 1.38: risk (dalgalanma) etiketi — 40 bin çevirmelik ölçüme göre
  const RISK = {nostalji7: 1, istanbul: 1, uzay: 1, mucevher: 1, okyanus: 1, kumbara: 1, altinas: 1, meyve: 2, elmasbar: 2, safari: 2, korsan: 2, kis: 2, firavun: 2, altinfasulye: 3, atesli7: 3, seker: 3, ejder: 3, olta: 3, olimpos: 3, parayagmuru: 3};
  const RISK_AD = ['', 'Düşük risk', 'Orta risk', 'Yüksek risk'];
  // 1.38: şans çubuğu — bahsi aşmayan her ücretli çevirmede dolar, 60'ta biriken değeri öder (görünür, gizli ayar yok)
  const SANS_HEDEF = 60, SANS_PAY = 0.05;
  const sansAl = id => { v.slotSans = v.slotSans || {}; return v.slotSans[id] || (v.slotSans[id] = {n: 0, d: 0}); };
  function sansCiz() {
    const E = $('slotSans'); if (!E || !S.m) return; const x = sansAl(S.m.id);
    E.querySelector('i').style.width = Math.min(100, x.n / SANS_HEDEF * 100) + '%';
    E.querySelector('span').textContent = T('Şans çubuğu') + ' ' + x.n + ' / ' + SANS_HEDEF + (x.d ? ' · ' + tamSayi(Math.floor(x.d)) : '');
  }
  let sayacNo = 0;
  function kazancYaz(d, kat, az) {
    const K = $('slotKazan');
    if (!d) { sayacNo++; K.className = 'slotKazan'; K.textContent = ''; return; }
    if (az) { K.className = 'slotKazan acik az'; K.textContent = T('Geri dönen') + ' ' + tamSayi(d); return; }
    K.className = 'slotKazan acik' + (kat >= 20 ? ' buyuk' : '');
    const bas = (kat >= 50 ? 'MUHTEŞEM KAZANÇ<br>' : kat >= 20 ? 'BÜYÜK KAZANÇ<br>' : '') + '+';
    const sure = kat >= 20 ? 3600 : kat >= 5 ? 2000 : 900, t0 = performance.now(), my = ++sayacNo; let sonTik = 0, tikN = 0;
    const tur = kat >= 20 ? 'zil' : kat >= 5 ? 'orta' : 'kucuk';
    const d1 = fhDongu(tur + '_l', tur === 'zil' ? .6 : .7), d2 = kat >= 5 ? fhDongu('jeton_l', .5) : null, gercek = !!d1;
    const bitir = () => { d1 && d1(); d2 && d2(); if (gercek && my === sayacNo) fhCal(tur + '_s', tur === 'zil' ? .6 : .7); };
    const adim = t => { if (my !== sayacNo) { d1 && d1(); d2 && d2(); return; } const p = Math.min(1, (t - t0) / sure); K.innerHTML = bas + tamSayi(Math.floor(d * (1 - Math.pow(1 - p, 2))));
      if (p < 1) { if (!gercek && t - sonTik > 70) { sonTik = t; tikN++; zil(1318.5, 0, kat >= 20 ? .11 : .08); if (tikN % 2 === 0) cin(.02, .05); } requestAnimationFrame(adim); } else { K.innerHTML = bas + tamSayi(d); bitir(); } };
    requestAnimationFrame(adim);
  }
  async function dusAnim(onceki, adim) {
    // kazanan hücreler söner, kalanlar kayar, yeniler üstten düşer
    const I = $('slotIzgara'), sil = new Set(onceki.kaz.flatMap(k => k.h.map(([c, r]) => c + ',' + r)));
    // 1.37: altın kartlar patlamaz, jokere döner
    if (onceki.donen && onceki.donen.length) {
      onceki.donen.forEach(([c, r]) => { sil.delete(c + ',' + r); const x = I.children[c] && I.children[c].firstChild.children[r]; if (x) { x.innerHTML = semHtml(S.m, S.m.wild); x.dataset.s = S.m.wild; x.classList.remove('kaz'); x.classList.add('donus'); } });
      cal('kazan', 0, .45); await bekle(520);
    }
    if (S.uc3 && R3 && R3.izgara) {
      // 3B: karolar patlar, kalanlar kayar, yeniler yağar; DOM (ek yazılar, çerçeveler) sonda yeni hâline geçer
      cal('topla', 0, .6);
      const sutunEl = [...I.children].filter(x => x.classList.contains('sutun'));
      sutunEl.forEach(x => x.classList.add('donuyor3'));
      await R3.patlat([...sil].map(x => x.split(',').map(Number)));
      const sozler = [];
      for (let c = 0; c < S.m.sut; c++) {
        const kol = adim.iz[c], n = kol.length, kalanEski = [];
        for (let r = 0; r < n; r++) if (!sil.has(c + ',' + r)) kalanEski.push(r);
        sutunCiz(c, kol, ekHarita(adim, c, kol), true);
        if (kalanEski.length < n) sozler.push(R3.dus(c, kol, kalanEski));
      }
      await Promise.all(sozler);
      sutunEl.forEach(x => x.classList.remove('donuyor3'));
      return;
    }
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
        if (i === 0 && S.tutulanCiz && S.tutulanCiz[c]) { sutunCiz(c, kol, ek); continue; }
        const sira = sozler.length;
        sozler.push(sutunDondur(c, kol, (S.hizli ? 450 : 750) + c * (S.hizli ? 120 : 220), ek).then(x => { const oz = (m.bonus && kol.includes(m.bonus)) || (m.scatter && kol.includes(m.scatter)); if (!(oz ? fhCal('ozel', .55) : fhCal(sira % 2 ? 'dur2' : 'dur1', .7))) zil(DUR_NOTA[sira % DUR_NOTA.length], 0, .085); return x; }));
      }
      const sesKes = sozler.length ? (fhDongu('don', .45) || donmeSesi()) : null;
      await Promise.all(sozler); if (sesKes) sesKes();
      if (adim.genis && adim.genis.length) {
        adim.genis.forEach(c => $('slotIzgara').children[c].classList.add('genis'));
        cal('kazan', 0, .5); await bekle(500);
      }
      (adim.kilitli || []).forEach(c => $('slotIzgara').children[c].classList.add('genis'));
    } else if (adim.tip === 'dus') {
      await dusAnim(adimlar[i - 1], adim);
      if (m.dusmeCarpan && adim.x > 1) $('slotDurum').innerHTML = '<b>' + T('KOMBO') + ' ×' + adim.x + '</b>';
    } else if (adim.tip === 'ozel') {
      // 1.37: büyüyen özel sembol makarayı kaplar
      $('slotIzgara').querySelectorAll('.hucre.kaz').forEach(x => x.classList.remove('kaz')); $('slotCizgi').innerHTML = '';
      await bekle(350);
      for (const c of adim.genis) { sutunCiz(c, adim.iz[c]); $('slotIzgara').children[c].classList.add('genis'); cal('fis'); await bekle(260); }
      $('slotDurum').innerHTML = '<b>' + T('ÖZEL SEMBOL BÜYÜDÜ') + '</b> · ' + T('{0} makara', adim.genis.length) + ' · +' + tamSayi(Math.floor(adim.d));
      cal('kazan', 0, .6); await bekle(400);
    } else if (adim.tip === 'bomba') {
      $('slotIzgara').querySelectorAll('.hucre[data-s="' + m.bomba + '"]').forEach(x => x.classList.add('kaz'));
      $('slotDurum').innerHTML = '<b>' + (m.bombaAd ? T(m.bombaAd) : 'BOMBALAR') + ' ×' + adim.bt + '</b>'; cal('kazan'); await bekle(900);
    }
    if (S.durum.yapiskan || (adim.yapis)) yapiskanCiz();
    if (adim.topla) {
      const I = $('slotIzgara');
      I.querySelectorAll('.hucre[data-s="' + m.wild + '"],.hucre[data-s="' + m.balik + '"]').forEach(x => x.classList.add('kaz'));
      $('slotDurum').innerHTML = '<b>' + T('OLTA TOPLADI') + '</b> ×' + adim.topla.w + (adim.topla.x > 1 ? ' · ×' + adim.topla.x : '') + ' · +' + tamSayi(Math.floor(adim.topla.d));
      cal('topla'); await bekle(900);
    }
    if (adim.kumbara && adim.kumbara.yeni) {
      $('slotIzgara').querySelectorAll('.hucre[data-s="' + m.para + '"]').forEach(x => x.classList.add('kaz'));
      cal('fis'); await bekle(450);
    }
    if (adim.kaz && adim.kaz.length) { kazancGoster(adim); let es = 0; if (!adim.kaz.every(x => x.sc)) es = eslesmeSesi(adim); await bekle(S.hizli ? 500 : Math.max(800, Math.min(es * 1000 + 150, 3200))); }
  }
  function yapiskanCiz() {
    const y = S.durum.yapiskan || {}, I = $('slotIzgara');
    for (const h in y) { const [c, r] = h.split(',').map(Number); const x = I.children[c] && I.children[c].firstChild.children[r]; if (x) x.classList.add('yapis'); }
  }
  // en yüksek izinli bahis: seviyenin sınırı ve cüzdan
  function maksIndeks() { const ust = BAHIS_UST[seviyeSinir()]; let i = 0; for (let j = 0; j < BAHIS.length; j++) if (BAHIS[j] <= ust && BAHIS[j] <= Math.max(v.cuzdan, BAHIS[0])) i = j; return i; }
  // DOUBLE: son kazancı kırmızı/siyah tahminle ikiye katla (adil %50, en çok 5 kez); bilemezsen kazanç gider
  const DBL = {acik: false, m: 0, n: 0, gec: []};
  function dblAc() {
    if (!(S.son > 0 && S.dblHak) || S.donuyor) return;
    DBL.acik = true; DBL.m = S.son; DBL.n = 0; DBL.gec = DBL.gec.slice(-6); S.dblHak = false;
    v.cuzdan -= DBL.m; kaydet(); ustGuncelle();
    $('dblKart').className = 'dblKart'; $('dblKart').textContent = ''; dblCiz(); $('dblPanel').hidden = false; cal('pas', 0, .5);
  }
  function dblCiz() {
    $('dblYazi').innerHTML = T('Rengi tahmin et') + '<br><b>' + tamSayi(DBL.m) + '</b> → ' + tamSayi(DBL.m * 2) + (DBL.n ? ' · ' + DBL.n + '/5' : '');
    $('dblGecmis').innerHTML = DBL.gec.map(x => '<i class="' + x + '"></i>').join('');
    ['dblKirmizi', 'dblSiyah', 'dblAl'].forEach(i => $(i).disabled = !DBL.acik || !DBL.m);
  }
  function dblTahmin(renk) {
    if (!DBL.acik || !DBL.m) return;
    const kir = Math.random() < .5, K = $('dblKart'), r = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][Math.floor(Math.random() * 13)];
    K.className = 'dblKart acik cevir' + (kir ? ' kir' : ''); K.textContent = r + (kir ? (Math.random() < .5 ? '♥' : '♦') : (Math.random() < .5 ? '♠' : '♣'));
    DBL.gec.push(kir ? 'k' : 's'); DBL.gec = DBL.gec.slice(-6);
    if ((renk === 'k') === kir) { DBL.m *= 2; DBL.n++; if (!fhCal('ding', .6)) cal('kazan', 0, .5); if (DBL.n >= 5) { dblCiz(); setTimeout(dblAl, 900); return; } }
    else { DBL.m = 0; cal('vus', 0, .6); dblCiz(); setTimeout(() => dblKapat(0), 1300); return; }
    dblCiz(); setTimeout(() => { if (DBL.acik) { K.className = 'dblKart'; K.textContent = ''; } }, 1100);
  }
  function dblAl() { if (!DBL.acik) return; const m = DBL.m; v.cuzdan += m; if (m > 0) { fhCal('kucuk_s', .7) || cal('topla'); if (DBL.n) { const I = ist(); if (m > I.se) I.se = m; } } dblKapat(m); }
  function dblKapat(m) { DBL.acik = false; $('dblPanel').hidden = true; S.son = m; kaydet(); ustGuncelle(); slotUst(); if (m) kazancYaz(m, m / BAHIS[S.bi]); else kazancYaz(0); }
  window.__dblGeri = () => { if (!DBL.acik) return false; dblAl(); return true; };
  function slotUst() {
    const m = S.m; if (!m) return;
    const ust = BAHIS_UST[seviyeSinir()];
    while (BAHIS[S.bi] > ust && S.bi > 0) S.bi--;
    const b = BAHIS[S.bi], bonusta = !!(S.durum.bedava || S.durum.tut || S.durum.secim || S.durum.tutTeklif);
    panelCiz(); tutlarCiz();
    $('slotToplam').textContent = tamSayi(b);
    $('slotCuzdan').textContent = tamSayi(v.cuzdan);
    $('slotSon').textContent = tamSayi(S.son);
    $('slotEksi').disabled = S.donuyor || bonusta || S.bi === 0;
    $('slotArti').disabled = S.donuyor || bonusta || BAHIS[S.bi + 1] === undefined || BAHIS[S.bi + 1] > ust;
    $('slotMin').disabled = S.donuyor || bonusta || S.bi === 0;
    $('slotMaks').disabled = S.donuyor || bonusta || S.bi === maksIndeks();
    $('slotDouble').disabled = !(S.son > 0 && S.dblHak && !S.donuyor && !S.oto && !bonusta);
    $('slotCevir').disabled = S.donuyor && !S.oto;
    $('slotCevir').textContent = S.oto ? 'DUR · ' + S.oto : S.durum.bedava ? 'BEDAVA ÇEVİR' : S.durum.tut ? 'TEKRAR ÇEVİR' : 'ÇEVİR';
    $('slotOto').disabled = S.donuyor || !!S.oto || bonusta;
    $('slotBahisAlt').textContent = m.tip === 'cizgi' ? (m.cizgi.length === 1 ? T('tek çizgi') : m.cizgi.length + ' çizgi') : m.tip === 'yol' ? (m.degisken ? 'en çok 46.656 yol' : Math.pow(m.sat, m.sut).toLocaleString('tr-TR') + ' yol') : m.tip === 'heryer' ? 'her yerde öder' : 'kümeler';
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
    kis: '3 yıldız → 10 bedava · kar tanesi joker yerinde kalır',
    meyve: 'Ortadaki çizgide 3 aynı meyve · TUT yanarsa makara tut',
    elmasbar: 'Elmas joker kazancı ×2 yapar · karışık BAR da öder',
    kumbara: 'Altın paralar kumbaraya düşer · 30 parada kumbara kırılır',
    ejder: '6 ateş topu Tut ve Çevir\'i başlatır · büyük ödüller büyüyor',
    olta: '3 tekne → bedava · olta balıkların değerini toplar',
    olimpos: '8+ aynı sembol her yerde öder · küreler kazancı katlar',
    altinas: 'Altın kartlar jokere döner · her düşüşte kombo büyür',
    parayagmuru: '6 altın para Tut ve Çevir\'i başlatır · büyük ödüller büyüyor',
    firavun: '3 kitap → 10 bedava · özel sembol makarayı kaplar',
    atesli7: 'Ateş jokeri makarayı kaplar · 6 ateş topu Tut ve Çevir · büyük ödüller büyüyor'
  };
  // makineye özel üst panel: kumbara, büyük ödüller, olta seviyesi
  function panelCiz() {
    const m = S.m, P = $('slotPanel'), d = S.durum, b = BAHIS[S.bi], bk = String(b);
    let h = '';
    if (m.para) {
      const kb = (d.kb && d.kb[bk]) || {n: 0, t: 0}, n = Math.min(kb.n, m.kumbaraHedef);
      h = '<div class="kbPanel' + (n >= m.kumbaraHedef - 3 ? ' dolu' : '') + '"><img src="a/s/domuz.webp" alt=""><div class="kbCubuk"><i style="width:' + (n / m.kumbaraHedef * 100).toFixed(1) + '%"></i></div><div class="kbYazi">' + T('Kumbara {0}/{1}', n, m.kumbaraHedef) + '<br><b>' + tamSayi(Math.floor(kb.t * b)) + '</b></div></div>';
    } else if (m.jp) {
      const j = (d.jp && d.jp[bk]) || SM.jpTohum(m);
      h = [['GRAND', 'gr'], ['MAJOR', 'mj'], ['MINOR', 'mn'], ['MINI', 'mi']].map(([a, c]) => '<div class="jpK ' + c + '"><small>' + a + '</small><b>' + kisa(Math.floor(j[a] * b)) + '</b></div>').join('');
    } else if (m.balik && d.bedava) {
      const ol = d.olta || {n: 0, sev: 0}, hedef = m.toplaHedef, kal = ol.sev >= m.toplaSeviye.length - 1 ? hedef : ol.n - ol.sev * hedef;
      h = '<div class="olPanel"><img src="a/s/olta.webp" alt="">' + T('Olta') + ' <span class="olNok">' + Array.from({length: hedef}, (_, i) => '<i' + (i < kal ? ' class="d"' : '') + '></i>').join('') + '</span>' + T('Çarpan') + ' <b>×' + m.toplaSeviye[ol.sev] + '</b></div>';
    }
    P.innerHTML = h; P.hidden = !h;
  }
  // eski usul TUT düğmeleri
  function tutlarCiz() {
    const m = S.m, K = $('slotTutlar');
    if (!m.tutOlasi || !S.durum.tutTeklif || S.donuyor) { K.hidden = true; K.innerHTML = ''; return; }
    const sec = S.durum.tutulan || [];
    K.style.setProperty('--tw', Math.floor(S.boyut.w / m.sut - 8) + 'px');
    K.innerHTML = Array.from({length: m.sut}, (_, c) => '<button class="tutB' + (sec[c] ? ' sec' : '') + '" data-c="' + c + '">' + T('TUT') + '</button>').join('');
    K.querySelectorAll('.tutB').forEach(x => x.onclick = () => {
      const c = +x.dataset.c, t = (S.durum.tutulan || Array(m.sut).fill(false)).slice();
      if (!t[c] && t.filter(Boolean).length >= m.tutEn) { tost(T('En çok {0} makara tutabilirsin', m.tutEn)); return; }
      t[c] = !t[c]; S.durum.tutulan = t; cal('pas', 0, .5); durumSakla(); tutlarCiz();
    });
    K.hidden = false;
  }
  function durumYaz() {
    const d = S.durum, D = $('slotDurum'), m = S.m;
    if (d.bedava) D.innerHTML = '<b>BEDAVA ÇEVİRME ' + (d.bedavaTop - d.bedava + 1) + ' / ' + d.bedavaTop + '</b>' + (m.bedava && m.bedava.carpan ? ' · tüm kazançlar ×' + m.bedava.carpan : '') + (d.ozel ? ' · ' + T('özel') + ' <span class="ozelSem">' + semHtml(m, d.ozel) + '</span>' : '') + (d.bedavaKaz ? ' · +' + tamSayi(Math.floor(d.bedavaKaz)) : '');
    else if (d.tut) D.innerHTML = '<b>TUT VE ÇEVİR</b> · kalan hak ' + d.tut.kalan + ' · ' + Object.keys(d.tut.kilit).length + ' / ' + (m.sut * m.sat) + (m.jp ? ' ' + T(m.bonusAd || 'ateş topu') : ' torba');
    else if (d.tutTeklif) D.innerHTML = '<b>' + T('TUT yandı!') + '</b> ' + T('Tutmak istediğin makaraların altına dokun, sonra çevir');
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
    S.donuyor = true; S.dblHak = false;
    if (!bonusta) { v.cuzdan -= b; if (!fhCal('kredi', .5)) cal('fis'); }
    kaydet(); ustGuncelle();
    kazancYaz(0); $('slotCizgi').innerHTML = ''; if (S.uc3 && R3) R3.temizle();
    $('slotIzgara').querySelectorAll('.sutun.genis').forEach(x => x.classList.remove('genis'));
    slotUst();
    if (S.oto && S.durum.tutTeklif && !S.durum.tutulan) S.durum.tutulan = SM.tutOner(m, S.sonIz && S.sonIz.id === m.id ? S.sonIz.iz : [[], [], []]);
    S.tutulanCiz = S.durum.tutTeklif && S.durum.tutulan ? S.durum.tutulan.slice() : null;
    $('slotTutlar').querySelectorAll('.tutB').forEach(x => x.disabled = true);
    const r = SM.cevir(m, b, S.durum);
    S.durum = r.durum; durumSakla();
    for (let i = 0; i < r.adimlar.length; i++) await adimOynat(r.adimlar[i], i, r.adimlar);
    S.sonIz = {id: m.id, iz: r.adimlar[r.adimlar.length - 1].iz};
    const kaz = Math.floor(r.kazanc);
    const I = ist(); I.sc++;
    if (kaz > 0) {
      v.cuzdan += kaz; I.sk++; if (kaz > I.se) I.se = kaz;
      const kat = kaz / b, az = !bonusta && kaz < b; kazancYaz(kaz, kat, az); S.son = kaz; S.dblHak = !az && !bonusta;
      // bahsin altındaki dönüş kutlanmaz (kazanç gibi gösterilmez)
      if (az) cal('fis', 0, .3); else { cal('topla', 0, .6); if (kat >= 20) { if (!fhCal('buyuk', .8, .1)) cal('kh_buyuk', 120, .9); } else if (kat >= 5) fhCal('orta', .55, .1); tepeIsik(kat >= 20 ? 'buyuk' : kat >= 5 ? 'orta' : 'yan'); }
      if (kat >= 20) { parti((kat >= 50 ? 'Muhteşem kazanç! +' : 'Büyük kazanç! +') + kisa(kaz)); havaiFisek(kat >= 50 ? 5200 : 3600); } if (kat >= 10) ligPuan(5);
    } else if (!r.adimlar.some(a => a.tip === 'tut')) cal('pas', 0, .35);
    if (!bonusta) xpEkle(1);
    if (!bonusta && kaz < b && !r.olay) { const x = sansAl(m.id); x.n++; x.d += b * SANS_PAY; }
    kaydet(); ustGuncelle(); durumYaz(); sansCiz();
    { const x = sansAl(m.id); if (x.n >= SANS_HEDEF) { const od = Math.floor(x.d); x.n = 0; x.d = 0; v.cuzdan += od; S.son = od; kaydet(); ustGuncelle(); sansCiz(); kazancYaz(od, od / b); cal('kazan'); parti(T('Şans çubuğu doldu! +{0}', kisa(od))); await banner(T('ŞANS ÇUBUĞU DOLDU!'), '+' + tamSayi(od)); } }
    // olaylar
    if (r.olay === 'bedava') { await banner(r.durum.bedava + ' BEDAVA ÇEVİRME!', m.bedava.carpan ? 'Tüm kazançlar ×' + m.bedava.carpan : m.bedava.yapiskan ? 'Kar taneleri yerinde kalır' : m.balik ? T('Olta balıkların değerini toplar') : m.ozel ? T('Özel sembol') + ' <span class="ozelSem">' + semHtml(m, r.durum.ozel) + '</span>' : m.dusmeCarpanB ? T('Kombo ×2, ×4, ×6, ×10') : m.bombaHer ? T('Çarpan küreleri çok daha sık düşer') : 'Bombalar kazancı katlar'); }
    if (r.olay === 'tekrar') { await banner('+' + (m.bedava.tekrarAdet || m.bedava.adet) + ' BEDAVA ÇEVİRME'); }
    if (r.olay === 'tut') { await banner('TUT VE ÇEVİR!', '3 tekrar çevirme · her yeni torba hakkı 3\'e tamamlar'); }
    if (r.olay === 'tutBitti') {
      const son = r.adimlar[0].son;
      if ((son.jp || []).length || son.dolu) { if (!fhCal('jp', .8)) cal('kh_buyuk'); fhCal('buyuk', .7, 1.2); tepeIsik('buyuk'); havaiFisek(son.dolu ? 6000 : 4200); }
      for (const [a, j] of (son.jp || [])) { await banner(a + '!', '+' + tamSayi(Math.floor(j))); }
      await banner(son.dolu ? (m.jp ? 'GRAND!' : 'BÜYÜK ÖDÜL!') : m.jp ? T(m.bonusAd === 'para' ? 'PARALAR TOPLANDI' : 'ATEŞ TOPLARI TOPLANDI') : 'TORBALAR TOPLANDI', '+' + tamSayi(kaz));
    }
    if (r.olay === 'kumbara') { const kk = r.adimlar[r.adimlar.length - 1].kumbaraKir; parti(T('Kumbara kırıldı! +{0}', kisa(Math.floor(kk)))); await banner(T('KUMBARA KIRILDI!'), '+' + tamSayi(Math.floor(kk))); }
    if (r.olay === 'seviye') { const sv2 = S.durum.olta ? S.durum.olta.sev : 1; await banner(T('ÇARPAN ×{0}', m.toplaSeviye[sv2]), T('+10 bedava çevirme')); }
    if (r.olay === 'tutTeklif') { cal('kazan', 0, .4); }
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
      '<p class="ipucu"><span>Uzun vadede bu makinede bahislerin yaklaşık %95\'i geri döner (şans çubuğu dahil); kalanı kasada kalır.</span> ' + (RISK[m.id] ? '<b>' + T(RISK_AD[RISK[m.id]]) + ':</b> <span>' + T(['', 'sık ve küçük kazançlar.', 'kazançlar dengeli dağılır.', 'kazançlar seyrek ama büyük, bonuslar oyunun kalbi.'][RISK[m.id]]) + '</span> ' : '') + '<span>' + T('Şans çubuğu: bahsini aşmayan her çevirmede bir dolar; 60\'ta dolunca biriken fasulyeyi öder.') + '</span> <span>Yalnızca eğlence içindir; fasulye paraya ya da ödüle çevrilemez.</span></p>');
  }

  // Rulet: a/rulet.js (3D çark, iç bahisler, yarış pisti, botlar)

  // ================= ortak =================
  function khModal(baslik, html) {
    $('khBaslik').textContent = baslik; $('khMetin').innerHTML = html; $('khModal').hidden = false;
    $('khModal').querySelector('.kutu').scrollTop = 0;
  }
  function ruletAc() { window.Rulet && Rulet.ac(); }
  function kur() {
    if (!$('ekranSlot')) return;
    document.querySelectorAll('[data-mod="slot"],[data-mod="rulet"]').forEach(b => { b.hidden = !KUMARHANE_ACIK; });
    if (!KUMARHANE_ACIK) document.body.classList.add('kumarhaneYok');
    if (!KUMARHANE_ACIK) return;
    $('slotBtn').onclick = () => { cal('pas', 0, .4); slotSalonAc(); };
    $('ruletBtn').onclick = () => { cal('pas', 0, .4); ruletAc(); };
    $('salonLobi').onclick = () => goster('ekranAna');
    $('slotLobi').onclick = () => { if (S.oto) { S.oto = 0; slotUst(); } if (S.donuyor) { tost('Çevirme bitince salona dönebilirsin'); return; } slotSalonAc(); };
    const bahisKaydet = () => { durumSakla(); cal('pas', 0, .4); slotUst(); };
    $('slotMin').onclick = () => { S.bi = 0; bahisKaydet(); };
    $('slotMaks').onclick = () => { S.bi = maksIndeks(); bahisKaydet(); };
    $('slotDouble').onclick = () => dblAc();
    $('dblKirmizi').onclick = () => dblTahmin('k'); $('dblSiyah').onclick = () => dblTahmin('s'); $('dblAl').onclick = () => dblAl();
    $('slotEksi').onclick = () => { if (S.bi > 0) S.bi--; bahisKaydet(); };
    $('slotArti').onclick = () => { if (BAHIS[S.bi + 1] && BAHIS[S.bi + 1] <= BAHIS_UST[seviyeSinir()]) S.bi++; else tost('Daha yüksek bahis için seviye atla'); bahisKaydet(); };
    $('slotCevir').onclick = () => { if (S.oto) { S.oto = 0; slotUst(); return; } slotCevir(); };
    $('slotOto').onclick = () => slotOto();
    $('slotTablo').onclick = slotBilgi;
    if (window.ResizeObserver) new ResizeObserver(boyutla).observe($('slotIzgaraKutu'));
    addEventListener('resize', boyutla);
    window.Rulet && Rulet.kur();
    kolKur();
  }
  window.Kumarhane = {acik: KUMARHANE_ACIK, slotSalonAc, makineAc, ruletAc, _khModal: khModal, get _m3() { return S.uc3 ? R3 : null; }, get _donuyor() { return S.donuyor; }, get _tutar() { return window.Rulet && Rulet._tutar; }, get _katsayi() { return window.Rulet && Rulet._katsayi; }, get _R() { return window.Rulet && Rulet._R; }, _S: S, _BAHIS: BAHIS};
  kur();
})();
