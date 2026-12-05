/* Nostalgic Texas Hold'em — Avrupa ruleti (tek sıfır), 1.25.
 * Görünüm nostaljik, masa profesyonel: 3D çark (a/uc3d.js, three.js), tüm iç bahisler (bölünmüş, sokak, köşe, altılı,
 * ilk dört, üçlü), yarış pisti (komşular, Voisins, Tiers, Orphelins, Jeu Zéro) ve masada bot oyuncular.
 * Sonuç kriptografik rastgele sayıyla önce belirlenir; çark yalnızca gösterir. Kasa avantajı her bahiste 1/37 (%2,7).
 * Yalnızca eğlence: fasulye paraya ya da ödüle çevrilemez. */
(function () {
  'use strict';
  const rnd = n => {
    try { const a = new Uint32Array(1), sinir = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= sinir); return a[0] % n; }
    catch (e) { return Math.floor(Math.random() * n); }
  };
  const bekle = ms => new Promise(ok => setTimeout(ok, ms));
  const SIRA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const KIRMIZI = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const renk = n => n === 0 ? 'rY' : KIRMIZI.has(n) ? 'rK' : 'rS';
  const CIP = [[500, '#f4f1ea', '#2f6fd6'], [2500, '#c8202a', '#ffffff'], [5000, '#1d1d1d', '#e0b64a'], [25000, '#6a2fa3', '#ffffff'], [50000, '#e0a800', '#1d1d1d'], [250000, '#1f63c8', '#ffd54a'], [1250000, '#16884a', '#ffffff']];
  const MASA_UST = [0, 250000, 2500000, 12500000, 50000000];
  const DIS = ['dusuk', 'cift', 'kirmizi', 'siyah', 'tek', 'yuksek'];
  const seviyeSinir = () => { const s = sv(v.xp); return s < 5 ? 1 : s < 10 ? 2 : s < 20 ? 3 : 4; };
  const ist = () => (v.ist.kh = v.ist.kh || {sc: 0, sk: 0, se: 0, rt: 0, rk: 0, re: 0});
  const num = (s, c) => s * 3 + c + 1;
  const sokak = s => [num(s, 0), num(s, 1), num(s, 2)];

  // ---------- bahis anahtarları ----------
  // n17: tek sayı · g4-5 / g1-2-4-5: iç bahis (sayılar) · d1..3 düzine · k1..3 sütun · DIS: 1'e 1
  const anahtar = l => { l = [...new Set(l)].sort((a, b) => a - b); return l.length === 1 ? 'n' + l[0] : 'g' + l.join('-'); };
  const sayilar = a => a[0] === 'n' ? [+a.slice(1)] : a[0] === 'g' ? a.slice(1).split('-').map(Number) : null;
  function tutar(a, n) {
    const l = sayilar(a); if (l) return l.includes(n);
    if (n === 0) return false;
    switch (a) {
      case 'kirmizi': return KIRMIZI.has(n); case 'siyah': return !KIRMIZI.has(n);
      case 'tek': return n % 2 === 1; case 'cift': return n % 2 === 0;
      case 'dusuk': return n <= 18; case 'yuksek': return n >= 19;
      case 'd1': return n <= 12; case 'd2': return n > 12 && n <= 24; case 'd3': return n > 24;
      case 'k1': return n % 3 === 1; case 'k2': return n % 3 === 2; case 'k3': return n % 3 === 0;
    }
    return false;
  }
  // geri ödeme (bahis dahil): 36 / kapsanan sayı adedi → her bahiste kasa avantajı 1/37
  const katsayi = a => { const l = sayilar(a); if (l) return 36 / l.length; return /^[dk]\d$/.test(a) ? 3 : 2; };
  const bahisAdi = a => {
    const l = sayilar(a);
    if (!l) return {d1: T('1. 12'), d2: T('2. 12'), d3: T('3. 12'), k1: T('1. sütun'), k2: T('2. sütun'), k3: T('3. sütun'), kirmizi: T('Kırmızı'), siyah: T('Siyah'), tek: T('Tek'), cift: T('Çift'), dusuk: '1–18', yuksek: '19–36'}[a] || a;
    return l.join('·');
  };

  // ---------- durum ----------
  const R = {bahis: {}, son: {}, yigin: [], cip: 0, donuyor: false, gecmis: [], sonKaz: 0, pist: false, cark: null, cark3d: false, bot: [], botBahis: [], sonuc: null, temizle: 0, acik: false};
  const toplamBahis = () => Object.values(R.bahis).reduce((a, b) => a + b, 0);

  // ---------- masa yerleşimi ----------
  // mantıksal koordinat: u = sokak ekseni (0..12, 0 sıfıra yakın), w = sokak içi sütun (0..3, 0 = 1/4/7… sütunu, düzineler tarafı)
  let Y = null;
  function yerlesim() {
    const K = $('rlTahta'), W = K.clientWidth, Hh = K.clientHeight, yatay = innerWidth > innerHeight;
    const y = {W, H: Hh, yatay};
    if (!yatay) {
      const a = W * .145, b = W * .145, cw = (W - a - b) / 3, rh = Hh / 14.1, z = rh * 1.1;
      Object.assign(y, {gx: a + b, gy: z, cw, rh, z, a, b});
    } else {
      const cw = W / 14.15, z = cw * 1.15, rh = Hh / 4.55, d = rh * .78, e = rh * .77;
      Object.assign(y, {gx: z, gy: 0, cw, rh, z, d, e});
    }
    return y;
  }
  const L2P = (u, w) => Y.yatay ? [Y.gx + u * Y.cw, Y.gy + (3 - w) * Y.rh] : [Y.gx + w * Y.cw, Y.gy + u * Y.rh];
  const P2L = (x, y) => Y.yatay ? [(x - Y.gx) / Y.cw, 3 - (y - Y.gy) / Y.rh] : [(y - Y.gy) / Y.rh, (x - Y.gx) / Y.cw];
  function dikdortgen(a) {
    // dış bahis ve sıfır hücreleri: [x, y, w, h]
    const {gx, gy, cw, rh, z} = Y;
    if (a === 'n0') return Y.yatay ? [gx - z, gy, z, 3 * rh] : [gx, gy - z, 3 * cw, z];
    if (/^k\d$/.test(a)) { const c = +a[1] - 1; return Y.yatay ? [gx + 12 * cw, gy + (2 - c) * rh, cw * 1.12, rh] : [gx + c * cw, gy + 12 * rh, cw, rh * 1.08]; }
    if (/^d\d$/.test(a)) { const i = +a[1] - 1; return Y.yatay ? [gx + i * 4 * cw, gy + 3 * rh, 4 * cw, Y.d] : [gx - Y.b, gy + i * 4 * rh, Y.b, 4 * rh]; }
    const i = DIS.indexOf(a);
    if (i >= 0) return Y.yatay ? [gx + i * 2 * cw, gy + 3 * rh + Y.d, 2 * cw, Y.e] : [0, gy + i * 2 * rh, Y.a, 2 * rh];
    return sayiDikd(+a.slice(1));
  }
  function sayiDikd(n) { const s = Math.ceil(n / 3) - 1, c = (n - 1) % 3; const {gx, gy, cw, rh} = Y; return Y.yatay ? [gx + s * cw, gy + (2 - c) * rh, cw, rh] : [gx + c * cw, gy + s * rh, cw, rh]; }
  function fisYeri(a) {
    const l = sayilar(a);
    if (!l) { const [x, y, w, h] = dikdortgen(a); return [x + w / 2, y + h / 2]; }
    if (l.length === 1) { if (l[0] === 0) { const [x, y, w, h] = dikdortgen('n0'); return [x + w / 2, y + h / 2]; } const [x, y, w, h] = sayiDikd(l[0]); return [x + w / 2, y + h / 2]; }
    if (l.includes(0)) {
      const d = l.filter(n => n), cs = d.map(n => (n - 1) % 3);
      const w = l.length === 4 ? 0 : (Math.min(...cs) + Math.max(...cs)) / 2 + .5;
      return L2P(0, w);
    }
    const ss = l.map(n => Math.ceil(n / 3) - 1), cs = l.map(n => (n - 1) % 3), u = ss.reduce((a, b) => a + b, 0) / ss.length + .5;
    if (new Set(cs).size === 3) return L2P(u, 0);
    return L2P(u, cs.reduce((a, b) => a + b, 0) / cs.length + .5);
  }
  // dokunulan noktadaki bahis
  function noktaBahis(x, y) {
    const [u0, w0] = P2L(x, y);
    // sayı ızgarası ve çizgileri önce (sokak/altılı fişi düzine çizgisinin üstünde durur)
    const izgarada = u0 > -.24 && u0 < 12 && w0 > -.22 && w0 < 3;
    if (!izgarada) for (const a of ['n0', 'd1', 'd2', 'd3', 'k1', 'k2', 'k3', ...DIS]) {
      const [rx, ry, rw, rh] = dikdortgen(a);
      if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return a;
    }
    const [u, w] = P2L(x, y), e = .25;
    if (u < -.24 || u > 12.05 || w < -.3 || w > 3.02) return null;
    if (u < 0) { // sıfır çizgisi
      const c = Math.max(0, Math.min(2, Math.floor(w))), dw = w - c;
      if (w < e) return anahtar([0, 1, 2, 3]);
      if (dw > 1 - e && c < 2) return anahtar([0, num(0, c), num(0, c + 1)]);
      if (dw < e && c > 0) return anahtar([0, num(0, c - 1), num(0, c)]);
      return anahtar([0, num(0, c)]);
    }
    const s = Math.max(0, Math.min(11, Math.floor(u))), c = Math.max(0, Math.min(2, Math.floor(w))), du = u - s, dw = w - c;
    const ust = du < e, alt = du > 1 - e && s < 11, sol = dw < e, sag = dw > 1 - e && c < 2;
    if (c === 0 && dw < e * .9) { // sokak / altılı / ilk dört
      if (ust) return s === 0 ? anahtar([0, 1, 2, 3]) : anahtar(sokak(s - 1).concat(sokak(s)));
      if (alt) return anahtar(sokak(s).concat(sokak(s + 1)));
      return anahtar(sokak(s));
    }
    if (ust && s === 0) {
      if (sag) return anahtar([0, num(0, c), num(0, c + 1)]);
      if (sol) return anahtar([0, num(0, c - 1), num(0, c)]);
      return anahtar([0, num(0, c)]);
    }
    const s2 = ust ? s - 1 : alt ? s + 1 : null, c2 = sag ? c + 1 : sol ? c - 1 : null;
    if (s2 !== null && c2 !== null) return anahtar([num(s, c), num(s, c2), num(s2, c), num(s2, c2)]);
    if (s2 !== null) return anahtar([num(s, c), num(s2, c)]);
    if (c2 !== null) return anahtar([num(s, c), num(s, c2)]);
    return 'n' + num(s, c);
  }

  // ---------- masa çizimi ----------
  function tahtaCiz() {
    const K = $('rlTahta'); Y = yerlesim();
    const h = [];
    const kutu = (a, cls, ic) => { const [x, y, w, hh] = dikdortgen(a); h.push('<div class="rlK ' + cls + '" data-b="' + a + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px">' + ic + '</div>'); };
    kutu('n0', 'sifir', '<span class="rlNo rY">0</span>');
    for (let n = 1; n <= 36; n++) { const [x, y, w, hh] = sayiDikd(n); h.push('<div class="rlK sayi" data-b="n' + n + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px"><span class="rlNo ' + renk(n) + '">' + n + '</span></div>'); }
    ['k1', 'k2', 'k3'].forEach(k => kutu(k, 'dis', '<span>2:1</span>'));
    ['d1', 'd2', 'd3'].forEach((d, i) => kutu(d, 'dis', '<span>' + T((i + 1) + '. 12') + '</span>'));
    kutu('dusuk', 'dis', '<span>1–18</span>'); kutu('cift', 'dis', '<span>' + T('ÇİFT') + '</span>');
    kutu('kirmizi', 'dis', '<b class="elmasR rk"></b>'); kutu('siyah', 'dis', '<b class="elmasR rs"></b>');
    kutu('tek', 'dis', '<span>' + T('TEK') + '</span>'); kutu('yuksek', 'dis', '<span>19–36</span>');
    K.className = 'rlTahta' + (Y.yatay ? ' yatay' : '');
    K.innerHTML = h.join('') + '<div class="rlFisler" id="rlFisler"></div><div class="rlDolly" id="rlDolly" hidden></div><div class="rlBasSay" id="rlBasSay"></div>';
    fisCiz();
  }
  function cipRenk(m) { let i = 0; CIP.forEach(([d], j) => { if (m >= d) i = j; }); return CIP[i]; }
  function cipHtml(m, ek) { const [, c, k] = cipRenk(m); return '<i class="cip' + (ek || '') + '" style="--c:' + c + ';--k:' + k + '"><b>' + kisa(m) + '</b></i>'; }
  function fisCiz() {
    const F = $('rlFisler'); if (!F || !Y) return;
    const h = [];
    for (const [a, m] of Object.entries(R.bahis)) { const [x, y] = fisYeri(a); h.push('<div class="rlF" data-b="' + a + '" style="left:' + x + 'px;top:' + y + 'px">' + cipHtml(m) + '</div>'); }
    R.botBahis.forEach(b => { if (!b.a) return; const [x, y] = fisYeri(b.a), o = R.bot.indexOf(b.bot); h.push('<div class="rlB" style="left:' + (x + 9 + o * 3) + 'px;top:' + (y - 9 + o * 2) + 'px;--c:' + b.bot.renk + '"></div>'); });
    F.innerHTML = h.join('');
  }

  // ---------- yarış pisti ----------
  const KOMSU = 2;
  const CAGRI = {
    voisins: [[[0, 2, 3], 2], [[4, 7], 1], [[12, 15], 1], [[18, 21], 1], [[19, 22], 1], [[32, 35], 1], [[25, 26, 28, 29], 2]],
    tiers: [[[5, 8], 1], [[10, 11], 1], [[13, 16], 1], [[23, 24], 1], [[27, 30], 1], [[33, 36], 1]],
    orphelins: [[[1], 1], [[6, 9], 1], [[14, 17], 1], [[17, 20], 1], [[31, 34], 1]],
    zero: [[[0, 3], 1], [[12, 15], 1], [[26], 1], [[32, 35], 1]]
  };
  const CAGRI_AD = {voisins: 'VOISINS', tiers: 'TIERS', orphelins: 'ORPHELINS', zero: 'ZÉRO'};
  function pistCiz() {
    const S = $('rlPist'), W = S.clientWidth || 300, Hh = S.clientHeight || 300, yatay = true;
    // stadyum: her zaman yatay ve uzun (en az 2,3:1); 0 sol uçta, Tiers sağ uçta
    const L = W - 8, K = Math.min(Hh - 8, L / 2.3), kal = Math.max(30, Math.min(K * .3, 60)), r = K / 2, duz = L - 2 * r;
    const ic = r - kal;
    // t 0..1 çevre boyunca saat yönünde; 0 = üst (yatayda sol) uç ortası; rr: yarıçap
    const Q = (t, rr) => {
      const yay = Math.PI * rr, cevre = 2 * duz + 2 * yay, d = ((t % 1) + 1) % 1 * cevre;
      let x, y;
      if (d < yay / 2) { const a = d / rr; x = rr * Math.sin(a); y = -duz / 2 - rr * Math.cos(a); }
      else if (d < yay / 2 + duz) { x = rr; y = -duz / 2 + (d - yay / 2); }
      else if (d < yay * 1.5 + duz) { const a = (d - yay / 2 - duz) / rr; x = rr * Math.cos(a); y = duz / 2 + rr * Math.sin(a); }
      else if (d < yay * 1.5 + 2 * duz) { x = -rr; y = duz / 2 - (d - yay * 1.5 - duz); }
      else { const a = (d - yay * 1.5 - 2 * duz) / rr; x = -rr * Math.cos(a); y = -duz / 2 - rr * Math.sin(a); }
      return yatay ? [W / 2 + y, Hh / 2 + x] : [W / 2 + x, Hh / 2 + y];
    };
    // çevre oranı farklı yarıçaplarda farklı: dış ve iç kenarda aynı t'ler için noktaları al
    let h = '<rect width="' + W + '" height="' + Hh + '" fill="none"/>';
    for (let i = 0; i < 37; i++) {
      const t0 = (i - .5) / 37, t1 = (i + .5) / 37, n = SIRA[i], pts = [];
      for (let k = 0; k <= 4; k++) pts.push(Q(t0 + (t1 - t0) * k / 4, r));
      for (let k = 4; k >= 0; k--) pts.push(Q(t0 + (t1 - t0) * k / 4, ic));
      const [tx, ty] = Q(i / 37, (r + ic) / 2);
      h += '<g class="pS" data-p="' + n + '"><polygon class="' + renk(n) + '" points="' + pts.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ') + '"/><text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '">' + n + '</text></g>';
    }
    // iç bölmeler: uzun eksen boyunca 4 dilim (0 ucundan: ZÉRO, VOISINS, ORPHELINS, TIERS)
    const bol = [['zero', 0, .19], ['voisins', .19, .48], ['orphelins', .48, .73], ['tiers', .73, 1]];
    const icL = duz + 2 * ic, icK = 2 * ic;
    bol.forEach(([k, a, b]) => {
      const y0 = -icL / 2 + a * icL, y1 = -icL / 2 + b * icL;
      let x0, y0p, w, hh;
      if (yatay) { x0 = W / 2 + y0; y0p = Hh / 2 - ic; w = y1 - y0; hh = icK; } else { x0 = W / 2 - ic; y0p = Hh / 2 + y0; w = icK; hh = y1 - y0; }
      const rx = k === 'zero' || k === 'tiers' ? ic : 4;
      h += '<g class="pC" data-c="' + k + '"><rect x="' + x0.toFixed(1) + '" y="' + y0p.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="' + Math.min(rx, w / 2, hh / 2).toFixed(1) + '"/><text x="' + (x0 + w / 2).toFixed(1) + '" y="' + (y0p + hh / 2).toFixed(1) + '">' + CAGRI_AD[k] + '</text></g>';
    });
    S.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
    S.innerHTML = h + '<text class="pNot" x="' + (W / 2) + '" y="' + (Hh - 4) + '"></text>';
    S.querySelectorAll('.pS').forEach(g => g.onclick = () => komsuKoy(+g.dataset.p));
    S.querySelectorAll('.pC').forEach(g => g.onclick = () => cagriKoy(g.dataset.c));
  }
  function cokluKoy(liste, ad) {
    if (R.donuyor) return;
    tabloTemizle();
    const d = CIP[R.cip][0], top = liste.reduce((a, [, k]) => a + k * d, 0), ust = MASA_UST[seviyeSinir()];
    if (toplamBahis() + top > ust) { tost(T('Masa sınırı {0} · daha yüksek bahis için seviye atla', kisa(ust))); return; }
    if (v.cuzdan < toplamBahis() + top) { tost(T('Bu bahis için fasulyen yetmiyor')); return; }
    const grup = [];
    liste.forEach(([l, k]) => { const a = anahtar(l); R.bahis[a] = (R.bahis[a] || 0) + k * d; grup.push([a, k * d]); });
    R.yigin.push(grup); cal('fis'); ruletUst();
    tost(ad + ' · ' + tamSayi(top));
  }
  function komsuKoy(n) {
    const i = SIRA.indexOf(n), l = [];
    for (let k = -KOMSU; k <= KOMSU; k++) l.push([[SIRA[(i + k + 37) % 37]], 1]);
    cokluKoy(l, T('{0} ve komşuları', n));
  }
  const cagriKoy = k => cokluKoy(CAGRI[k], CAGRI_AD[k]);

  // ---------- bahis koyma ----------
  function tabloTemizle() {
    if (!R.temizle) return;
    R.temizle = 0; clearTimeout(R.temizleZ);
    $('rlDolly') && ($('rlDolly').hidden = true);
    $('rlTahta').querySelectorAll('.isik').forEach(x => x.classList.remove('isik'));
    R.botBahis = []; fisCiz(); sonucKapat();
  }
  // tek fiş koy; grup verilirse (basılı tutma) hepsi tek "geri al" ile kalkar. Sınır aşılırsa false.
  function bahisKoy(a, grup) {
    if (R.donuyor || !a) return false;
    tabloTemizle();
    const d = CIP[R.cip][0], ust = MASA_UST[seviyeSinir()];
    if (toplamBahis() + d > ust) { tost(T('Masa sınırı {0} · daha yüksek bahis için seviye atla', kisa(ust))); return false; }
    if (v.cuzdan < toplamBahis() + d) { tost(T('Bu bahis için fasulyen yetmiyor')); return false; }
    R.bahis[a] = (R.bahis[a] || 0) + d;
    if (grup) grup.push([a, d]); else R.yigin.push([[a, d]]);
    cal('fis', 0, grup ? .5 : 1); ruletUst();
    const f = $('rlFisler').querySelector('[data-b="' + a + '"]'); if (f) { f.classList.add('yeni'); }
    if (!grup && (v.rlIpucu || 0) < 2) { v.rlIpucu = 2; kaydet(); setTimeout(() => tost(T('İpucu: parmağını basılı tut, fiş eklemeye devam eder; basılı tutup gezdirirsen geçtiğin her bahse fiş koyar')), 600); }
    return true;
  }
  // basılı tutma: 0,55 sn bekler (yanlışlıkla dokunmada koymaz), sonra giderek hızlanarak fiş ekler.
  // Parmak kayarsa iptal; bir tutuşta en çok 40 fiş; sınır ya da cüzdan yetmezse durur.
  // basılı tutma: 0,55 sn sonra seri fiş; parmak gezdirilirse geçtiği her bahse bir fiş (kumarhane makinelerindeki gibi)
  const BAS_ESIK = 260, BAS_EN = 40, BAS_TOPLAM = 150;
  const titret = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
  let bas = null;
  function basBitir(yut) {
    if (!bas) return;
    clearTimeout(bas.z);
    if (!bas.grup.length) { const i = R.yigin.indexOf(bas.grup); if (i >= 0) R.yigin.splice(i, 1); }
    if (bas.n) { R.yut = !!yut; const B = $('rlBasSay'); if (B) B.classList.remove('acik'); }
    bas = null;
  }
  function basAdim() {
    if (!bas || !bas.a) return;
    bas.aktif = true;
    if (!bahisKoy(bas.a, bas.grup)) { basSayYaz(); basBitir(true); return; }
    titret(); bas.n++; bas.ns++;
    basSayYaz();
    if (bas.n >= BAS_TOPLAM) { basBitir(true); return; }
    bas.z = bas.ns >= BAS_EN ? 0 : setTimeout(basAdim, Math.max(140, 360 - bas.ns * 22));
  }
  // basılı tutarken parmak başka bir bahse geçti
  function basGezdir(a) {
    if (!bas || a === bas.a) return;
    clearTimeout(bas.z); bas.z = 0;
    // gezdirirken çizgi üstündeki bölünmüş bahisler atlanır; yalnız sayılar ve dış bahisler (başlangıç bölünmüşse o kalır)
    if (!a || (/^g/.test(a) && !/^g/.test(bas.ilk))) { bas.a = null; return; }
    bas.a = a; bas.ns = 0;
    if (!bahisKoy(a, bas.grup)) { basBitir(true); return; }
    titret(); bas.n++; bas.ns = 1; basSayYaz();
    if (bas.n >= BAS_TOPLAM) { basBitir(true); return; }
    bas.z = setTimeout(basAdim, BAS_ESIK);
  }
  function basSayYaz() {
    if (!bas) return;
    const B = $('rlBasSay'), [x, y] = fisYeri(bas.a), top = bas.grup.reduce((t, g) => t + g[1], 0);
    B.textContent = '×' + bas.grup.length + ' · ' + tamSayi(top);
    B.style.left = x + 'px'; B.style.top = y + 'px'; B.classList.add('acik');
  }
  function basKur() {
    const K = $('rlTahta');
    let sonDokunma = 0;
    const basla = (x, y) => {
      basBitir();
      if (R.donuyor) return;
      const r = K.getBoundingClientRect(), a = noktaBahis(x - r.left, y - r.top);
      if (!a) return;
      bas = {a, ilk: a, x, y, n: 0, ns: 0, grup: [], z: 0, aktif: false};
      bas.z = setTimeout(() => { if (!bas) return; R.yigin.push(bas.grup); basAdim(); }, BAS_ESIK);
    };
    const hareket = (x, y, tol) => {
      if (!bas) return;
      if (!bas.aktif) { if (Math.hypot(x - bas.x, y - bas.y) > tol) basBitir(false); return; }
      const r = K.getBoundingClientRect();
      basGezdir(noktaBahis(x - r.left, y - r.top));
    };
    // Dokunmatik: Android WebView'de uzun basış metin seçimi/kaydırma olarak algılanıp parmak olayını
    // iptal ediyordu (tek fiş). Dokunuşu tamamen biz yönetiyoruz: kısa dokunuş = bir fiş, basılı tutma = seri fiş.
    K.addEventListener('touchstart', e => {
      if (e.touches.length > 1) { basBitir(bas && bas.n > 0); return; }
      e.preventDefault(); sonDokunma = Date.now();
      const t = e.changedTouches[0]; basla(t.clientX, t.clientY);
    }, {passive: false});
    K.addEventListener('touchmove', e => { e.preventDefault(); const t = e.changedTouches[0]; hareket(t.clientX, t.clientY, 22); }, {passive: false});
    K.addEventListener('touchend', e => {
      e.preventDefault(); sonDokunma = Date.now();
      if (bas && !bas.n) { const a = bas.a; basBitir(); bahisKoy(a); } else basBitir(true);
      R.yut = false;
    }, {passive: false});
    K.addEventListener('touchcancel', () => basBitir(bas && bas.n > 0));
    // Fare ve kalem
    K.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || Date.now() - sonDokunma < 800) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { K.setPointerCapture(e.pointerId); } catch (_) {}
      basla(e.clientX, e.clientY);
    });
    K.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') hareket(e.clientX, e.clientY, 14); });
    ['pointerup', 'pointercancel'].forEach(t => K.addEventListener(t, e => { if (e.pointerType !== 'touch') basBitir(bas && bas.n > 0); }));
    K.addEventListener('contextmenu', e => e.preventDefault());
    K.addEventListener('click', e => {
      if (Date.now() - sonDokunma < 800) return; // dokunuş zaten işlendi
      if (R.yut) { R.yut = false; return; } // basılı tutmanın ardından gelen tıklama ayrıca fiş koymasın
      if (R.donuyor) return;
      const r = K.getBoundingClientRect();
      bahisKoy(noktaBahis(e.clientX - r.left, e.clientY - r.top));
    });
  }
  function geriAl() {
    if (R.donuyor) return;
    let g = R.yigin.pop(); while (g && !g.length) g = R.yigin.pop(); if (!g) return;
    g.forEach(([a, m]) => { R.bahis[a] -= m; if (R.bahis[a] <= 0) delete R.bahis[a]; });
    cal('pas', 0, .5); ruletUst();
  }
  function ruletUst() {
    fisCiz();
    $('rlCipler').querySelectorAll('.rlCipB').forEach((b, i) => { b.classList.toggle('sec', i === R.cip); b.hidden = CIP[i][0] > MASA_UST[seviyeSinir()]; });
    const t = toplamBahis();
    $('rlCuzdan').textContent = tamSayi(v.cuzdan - (R.donuyor ? 0 : t));
    $('rlMasada').textContent = tamSayi(t);
    $('rlTemizle').disabled = R.donuyor || !t;
    $('rlGeri').disabled = R.donuyor || !R.yigin.length;
    const sonT = Object.values(R.son).reduce((a, b) => a + b, 0);
    $('rlTekrar').disabled = R.donuyor || !sonT || t > 0;
    $('rlIkiye').disabled = R.donuyor || !t;
    $('rlPistBtn').classList.toggle('sec', R.pist);
    $('rlGecmis').innerHTML = R.gecmis.slice(0, 10).map(n => '<span class="' + renk(n) + '">' + n + '</span>').join('');
    if (!R.donuyor) durumYaz(t ? T('Bahisler açık · {0}', tamSayi(t)) : T('Bahislerinizi koyun'));
    saatYaz();
  }
  function durumYaz(m) { const D = $('rlDurumY'); if (D) D.textContent = m; }

  // ---------- botlar ----------
  const BOT_RENK = ['#e85d9b', '#35b6c9', '#f0a531', '#8bc34a'];
  const STIL = ['renk', 'sayi', 'duzine', 'kose'];
  function botKur() {
    if (R.bot.length) return;
    const liste = (typeof BJ_BOT !== 'undefined' ? BJ_BOT : [['Selin', 'p01'], ['Kemal', 'p02'], ['Rıza', 'p03'], ['Leyla', 'p04'], ['Ece', 'p05'], ['Mert', 'p06'], ['Tayfun', 'p07'], ['Cem', 'p08']]).filter(b => b[1] !== v.av && b[0] !== v.ad);
    for (let i = 0; i < 4; i++) {
      const [ad, av] = liste.splice(rnd(liste.length), 1)[0];
      R.bot.push({ad, av, renk: BOT_RENK[i], stil: STIL[i], cuzdan: 1000000 + rnd(40) * 250000, sevilen: [rnd(37), rnd(37), rnd(37)], son: 0});
    }
  }
  function oyuncuCiz() {
    const O = $('rlOyuncular'); if (!O) return;
    O.innerHTML = R.bot.map((b, i) => '<div class="rlO" data-i="' + i + '" style="--c:' + b.renk + '"><span class="rlAv">' + avH(b.av) + '</span><span class="rlOad"><b>' + esc(b.ad) + '</b><small>' + kisa(b.cuzdan) + '</small></span><em class="rlBalon" hidden></em></div>').join('') +
      '<div class="rlO sen"><span class="rlAv">' + avH(v.av) + '</span><span class="rlOad"><b>' + esc(v.ad || T('Sen')) + '</b><small id="rlSenK">' + kisa(v.cuzdan) + '</small></span><em class="rlBalon" hidden></em></div>';
  }
  function botBahisSec(b) {
    const ust = Math.min(MASA_UST[seviyeSinir()], 2500000), birim = [500, 2500, 5000, 25000, 50000].filter(x => x * 4 <= ust && x * 40 <= b.cuzdan);
    const d = birim.length ? birim[rnd(Math.min(birim.length, 3 + rnd(2)))] : 10;
    const l = [];
    if (b.stil === 'renk') l.push([['kirmizi', 'siyah', 'tek', 'cift', 'dusuk', 'yuksek'][rnd(6)], d * (1 + rnd(3))]);
    else if (b.stil === 'duzine') { l.push(['d' + (1 + rnd(3)), d * 2]); if (rnd(2)) l.push(['k' + (1 + rnd(3)), d]); }
    else if (b.stil === 'sayi') { const n = b.sevilen[rnd(3)]; l.push(['n' + n, d]); if (rnd(2)) l.push(['n' + rnd(37), d]); }
    else { const s = rnd(11), c = rnd(2); l.push([anahtar([num(s, c), num(s, c + 1), num(s + 1, c), num(s + 1, c + 1)]), d]); if (rnd(2)) l.push([anahtar(sokak(rnd(12))), d]); }
    return l;
  }
  function botlarOynasin() {
    clearTimeout(R.botZ);
    if (!R.acik || R.donuyor) return;
    const bekleyen = R.bot.filter(b => !R.botBahis.some(x => x.bot === b) && b.cuzdan >= 100);
    if (!bekleyen.length) return;
    R.botZ = setTimeout(() => {
      if (!R.acik || R.donuyor) return;
      tabloTemizleBot();
      const b = bekleyen[rnd(bekleyen.length)];
      if (rnd(10) < 8) botBahisSec(b).forEach(([a, m]) => { if (b.cuzdan >= m) { b.cuzdan -= m; R.botBahis.push({bot: b, a, m}); } });
      else R.botBahis.push({bot: b, a: null, m: 0}); // bu el pas
      cal('fis', 0, .25); fisCiz(); oyuncuCiz();
      botlarOynasin();
    }, H().botAdim[0] + rnd(H().botAdim[1]));
  }
  function tabloTemizleBot() { if (R.temizle) tabloTemizle(); }

  // ---------- top sesi (1.34: daha gerçekçi ve duyulur) ----------
  let gurultu = null, tikSay = 0;
  function sesBag() { if (!v.ses || window.__arkada || (v.sesAyar || {}).efekt === false) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume && ac.resume(); } catch (e) { return null; }
    if (!gurultu) { const n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; gurultu = b; } return ac; }
  // 1.35: gerçek kayıtlar (Kenney Casino Audio, CC0): ilk temas anında tüm düşüş/sekme dizisi bir kez çalar
  function topTik() {
    if (tikSay++ > 0) return;
    if (typeof tampon !== 'undefined' && tampon.rulet_dus) { cal('rulet_dus', 0, 1); return; }
    const a = sesBag(); if (!a) return;
    [0, 260, 470, 640, 780, 900].forEach((ms, k) => setTimeout(() => { try { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(1100, t + .04); g.gain.setValueAtTime(.5 * Math.pow(.75, k), t); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .08); } catch (e) {} }, ms));
  }
  // topun yolda yuvarlanması: kayıttan; yoksa sessiz (rüzgâr gibi uğultu yok)
  function topYuvarlan(sure) { if (typeof tampon !== 'undefined' && tampon.rulet_yuv) cal('rulet_yuv', 0, .9); }

  // ---------- çark ----------
  function carkHazirla() {
    if (R.cark) return;
    const K = $('rlCark');
    const kur3d = () => {
      try { R.cark = window.Rulet3D && window.Rulet3D.kur(K); } catch (e) { R.cark = null; }
      if (R.cark) { R.cark3d = true; R.cark.sesBagla(() => topTik()); return; }
      svgCark();
    };
    if (window.Rulet3D) return kur3d();
    R.cark = {bekliyor: true};
    const yukle = window.uc3dYukle ? window.uc3dYukle() : new Promise((ok, red) => { const s = document.createElement('script'); s.src = 'a/uc3d.js'; s.async = true; s.onload = ok; s.onerror = red; document.head.appendChild(s); });
    yukle.then(() => { R.cark = null; kur3d(); }, () => { R.cark = null; svgCark(); });
  }
  // WebGL yoksa düz SVG çark
  function svgCark() {
    const K = $('rlCark'), seg = 360 / 37, rd = Math.PI / 180;
    const p = (r, a) => [(r * Math.sin(a * rd)).toFixed(2), (-r * Math.cos(a * rd)).toFixed(2)];
    let cep = '', yazi = '';
    SIRA.forEach((n, i) => {
      const a0 = i * seg - seg / 2, a1 = i * seg + seg / 2;
      const [x0, y0] = p(80, a0), [x1, y1] = p(80, a1), [x2, y2] = p(58, a1), [x3, y3] = p(58, a0);
      cep += '<path d="M' + x0 + ' ' + y0 + 'A80 80 0 0 1 ' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'A58 58 0 0 0 ' + x3 + ' ' + y3 + 'Z" fill="' + (n === 0 ? '#1b8f3c' : KIRMIZI.has(n) ? '#b3171d' : '#141414') + '" stroke="#e8c85a" stroke-width=".8"/>';
      const [tx, ty] = p(70, i * seg);
      yazi += '<text x="' + tx + '" y="' + ty + '" transform="rotate(' + (i * seg).toFixed(2) + ' ' + tx + ' ' + ty + ')">' + n + '</text>';
    });
    K.innerHTML = '<svg viewBox="-112 -112 224 224" class="rlSvg"><circle r="108" fill="#4a230b" stroke="#d4af37" stroke-width="3"/><circle r="94" fill="#1d0d04"/><g id="rlCarkG"><circle r="82" fill="#d4af37"/>' + cep + '<g class="rlYazi">' + yazi + '</g><circle r="56" fill="#5c2c0e" stroke="#d4af37" stroke-width="2"/><circle r="10" fill="#e8c85a"/></g><circle id="rlBilye" r="4.6" fill="#fff" cx="0" cy="-88"/></svg>';
    let aci = 0;
    R.cark = {
      boyut() {}, gorunur() {}, yakin() {},
      cevir(sonuc, T0) {
        const cep = SIRA.indexOf(sonuc), W0 = aci, Wt = 360 * 2 + rnd(360), Rt = 360 * 5 + rnd(360), relF = cep * seg, bas = performance.now();
        return new Promise(ok => {
          const kare = s => {
            const x = Math.min(1, (s - bas) / T0), W = W0 + Wt * (1 - Math.pow(1 - x, 3)), rel = relF - Rt * (1 - Math.pow(1 - Math.min(1, x / .85), 2.4));
            const r = x < .55 ? 88 : 88 - 20 * Math.min(1, (x - .55) / .3), a = (W + rel) * rd, b = $('rlBilye');
            b.setAttribute('cx', (r * Math.sin(a)).toFixed(2)); b.setAttribute('cy', (-r * Math.cos(a)).toFixed(2)); $('rlCarkG').setAttribute('transform', 'rotate(' + W.toFixed(2) + ')');
            if (x > .7 && !this._d) { this._d = 1; topTik(); [180, 380, 620, 900].forEach(ms => setTimeout(topTik, ms)); }
            if (x < 1) requestAnimationFrame(kare); else { aci = W % 360; this._d = 0; ok(); }
          };
          requestAnimationFrame(kare);
        });
      }
    };
  }

  // ---------- çevirme ----------
  // ---------- süreli tur (1.34): gerçek masadaki gibi bahis süresi, süre dolunca çark kendiliğinden döner ----------
  // 1.51: klasik ve hızlı masa
  const HIZ = {klasik: {tur: 20000, son: 5000, don3: 7200, don: 5200, ara: 5500, bot: 3200, temiz: 6500, pano: 2400, botAdim: [900, 2200]},
    hizli: {tur: 9000, son: 3000, don3: 5000, don: 3800, ara: 3200, bot: 1600, temiz: 3800, pano: 1500, botAdim: [400, 1000]}};
  const H = () => HIZ[R.hizli ? 'hizli' : 'klasik'];
  function saatYaz() {
    const C = $('rlCevir'); if (!C) return;
    const k = R.donuyor ? 0 : Math.max(0, (R.bitis || 0) - Date.now());
    const yeni = !R.donuyor && !R.bitis && R.sonraki ? Math.max(0, Math.ceil((R.sonraki - Date.now()) / 1000)) : 0;
    $('rlSure').textContent = R.donuyor ? '' : R.bitis ? Math.ceil(k / 1000) : (yeni || '');
    $('rlSureBar').style.transform = 'scaleX(' + (k / H().tur).toFixed(3) + ')';
    C.classList.toggle('son', !R.donuyor && k <= H().son); C.classList.toggle('kapali', !!R.donuyor || !R.bitis);
    $('rlSureY').textContent = R.donuyor ? T('Bahisler kapandı') : !R.bitis ? T('Yeni tur') : k <= H().son ? T('Son bahisler!') : T('Bahisler açık');
  }
  function turBasla() {
    clearInterval(R.saatZ); clearTimeout(R.turZ);
    if (!R.acik || R.donuyor) return;
    R.bitis = Date.now() + H().tur; R.sonUyari = 0; saatYaz();
    R.saatZ = setInterval(() => {
      if (!R.acik) { clearInterval(R.saatZ); return; }
      if (R.donuyor) return;
      const k = R.bitis - Date.now();
      if (k <= H().son && !R.sonUyari) { R.sonUyari = 1; cal('zil', 0, .45); }
      if (k <= 0) { clearInterval(R.saatZ); R.saatZ = 0; basBitir(true); ruletCevir(); }
      saatYaz();
    }, 200);
  }
  function turDurdur() { clearInterval(R.saatZ); clearTimeout(R.turZ); R.saatZ = 0; R.bitis = 0; saatYaz(); }
  function sonucKapat() { const S0 = $('rlSonuc'); if (S0) S0.className = 'rlSonuc'; }
  async function ruletCevir() {
    if (R.donuyor && !R.carkBekle) return;
    // süre doldu ama çark henüz yükleniyor: bahisler yine de kapanır, çark hazır olunca döner
    if (!R.cark || R.cark.bekliyor) { R.donuyor = true; R.carkBekle = 1; basBitir(true); durumYaz(T('Bahisler kapandı')); saatYaz(); R.turZ = setTimeout(ruletCevir, 400); return; }
    R.carkBekle = 0; R.donuyor = false;
    let t = toplamBahis();
    if (v.cuzdan < t) { tost(T('Bu bahis için fasulyen yetmiyor')); R.bahis = {}; R.yigin = []; t = 0; }
    tabloTemizle();
    R.donuyor = true; clearTimeout(R.botZ);
    if (t) { v.cuzdan -= t; kaydet(); ustGuncelle(); cal('fis'); }
    ruletUst(); saatYaz();
    durumYaz(T('Bahisler kapandı')); $('ekranRulet').classList.add('donus');
    sonucKapat();
    const sonuc = rnd(37), sure = R.cark3d ? H().don3 : H().don;
    tikSay = 0; topYuvarlan(sure * (R.cark3d ? .66 : .7) / 1000);
    await R.cark.cevir(sonuc, sure);
    // ödemeler
    let odeme = 0; const kazanan = [];
    for (const [a, m] of Object.entries(R.bahis)) if (tutar(a, sonuc)) { odeme += m * katsayi(a); kazanan.push(a); }
    odeme = Math.floor(odeme);
    const net = odeme - t, I = ist(); if (t) I.rt++;
    v.cuzdan += odeme; R.sonKaz = odeme; R.sonuc = sonuc;
    R.gecmis.unshift(sonuc); R.gecmis = R.gecmis.slice(0, 14);
    const S0 = $('rlSonuc'); S0.className = 'rlSonuc acik ' + renk(sonuc);
    S0.innerHTML = '<b>' + sonuc + '</b><span>' + (sonuc === 0 ? T('SIFIR') : (KIRMIZI.has(sonuc) ? T('KIRMIZI') : T('SİYAH')) + ' · ' + (sonuc % 2 ? T('TEK') : T('ÇİFT'))) + '</span>' + (odeme ? '<em>+' + tamSayi(odeme) + '</em>' : '');
    // masa: kazanan alanlar yanar, dolly kazanan sayıya konur
    const Tb = $('rlTahta');
    Tb.querySelectorAll('.rlK').forEach(k => { if (tutar(k.dataset.b, sonuc)) k.classList.add('isik'); });
    const Dl = $('rlDolly'); const [dx, dy] = fisYeri('n' + sonuc); Dl.style.left = dx + 'px'; Dl.style.top = dy + 'px'; Dl.hidden = false;
    $('rlFisler').querySelectorAll('.rlF').forEach(f => { const a = f.dataset.b; if (tutar(a, sonuc)) { f.classList.add('kaz'); f.insertAdjacentHTML('beforeend', '<em>+' + kisa(Math.floor(R.bahis[a] * katsayi(a))) + '</em>'); } else f.classList.add('kay'); });
    $('rlFisler').querySelectorAll('.rlB').forEach(f => f.classList.add('soluk'));
    // botlar
    R.bot.forEach((b, i) => {
      const bb = R.botBahis.filter(x => x.bot === b && x.a);
      if (!bb.length) { b.son = null; return; }
      let o = 0; bb.forEach(x => { if (tutar(x.a, sonuc)) o += Math.floor(x.m * katsayi(x.a)); });
      b.cuzdan += o; b.son = o - bb.reduce((a, x) => a + x.m, 0);
      if (b.cuzdan < 100000 && rnd(3) === 0) b.cuzdan += 1500000; // eve gidip geri geldi
    });
    oyuncuCiz();
    $('rlOyuncular').querySelectorAll('.rlO').forEach((o, i) => {
      const bal = o.querySelector('.rlBalon'), s = i < R.bot.length ? R.bot[i].son : (R.sonKaz ? net : null);
      if (s === null || s === undefined) return;
      bal.hidden = false; bal.className = 'rlBalon ' + (s > 0 ? 'art' : 'eks'); bal.textContent = s > 0 ? '+' + kisa(s) : s < 0 ? '−' + kisa(-s) : '±0';
    });
    if (net > 0) { I.rk++; if (odeme > I.re) I.re = odeme; cal('topla'); cal('kazan', 200); if (kazanan.some(a => a[0] === 'n')) { parti(T('Tam isabet! {0}', sonuc)); ligPuan(10); } }
    else if (odeme) cal('fis', 0, .3); else if (t) cal('vus'); // bahsin altındaki dönüş kutlanmaz (slotlardaki gibi)
    if (t) { xpEkle(2); R.son = Object.assign({}, R.bahis); }
    const oyuncuBahis = Object.assign({}, R.bahis); R.bahis = {}; R.yigin = [];
    kaydet(); ustGuncelle();
    R.donuyor = false; R.temizle = 1;
    $('rlCuzdan').textContent = tamSayi(v.cuzdan); $('rlMasada').textContent = '0';
    ruletUst(); // fişler kayıp/kazanç görünümüyle kalsın diye tekrar çiz: kazanç işaretleri korunur
    $('rlFisler').innerHTML = '';
    for (const [a, m] of Object.entries(oyuncuBahis)) { const [x, y] = fisYeri(a), k = tutar(a, sonuc); $('rlFisler').insertAdjacentHTML('beforeend', '<div class="rlF ' + (k ? 'kaz' : 'kay') + '" style="left:' + x + 'px;top:' + y + 'px">' + cipHtml(m) + (k ? '<em>+' + kisa(Math.floor(m * katsayi(a))) + '</em>' : '') + '</div>'); }
    R.botBahis.forEach(b => { if (!b.a) return; const [x, y] = fisYeri(b.a), o = R.bot.indexOf(b.bot); $('rlFisler').insertAdjacentHTML('beforeend', '<div class="rlB ' + (tutar(b.a, sonuc) ? 'kaz' : 'soluk') + '" style="left:' + (x + 9 + o * 3) + 'px;top:' + (y - 9 + o * 2) + 'px;--c:' + b.bot.renk + '"></div>'); });
    durumYaz(net > 0 ? T('Kazandın! +{0}', tamSayi(odeme)) : odeme ? T('Geri dönen') + ' ' + tamSayi(odeme) : T('Bahislerinizi koyun'));
    setTimeout(() => $('ekranRulet').classList.remove('donus'), H().pano);
    R.temizleZ = setTimeout(() => { if (R.temizle) { tabloTemizle(); ruletUst(); } }, H().temiz);
    setTimeout(botlarOynasin, H().bot);
    R.bitis = 0; R.sonraki = Date.now() + H().ara; saatYaz();
    clearInterval(R.araZ); R.araZ = setInterval(() => { if (R.bitis || !R.acik) { clearInterval(R.araZ); return; } saatYaz(); }, 250);
    R.turZ = setTimeout(turBasla, H().ara);
  }

  // ---------- kurallar ----------
  function ruletTablo() {
    // metin düğümleri a/dil.js ile çevrilir; burada T() yalnızca biçimli kalıplar için
    const od = (a, b) => '<div class="odSatir"><span>' + a + '</span><b>' + b + '</b></div>';
    Kumarhane._khModal(T('Rulet kuralları'),
      '<p class="ipucu"><b>Avrupa ruleti:</b> çarkta 0–36 arası 37 cep var. Bir fiş seç, masada bahis yapmak istediğin yere dokun. Her turda 20 saniye bahis süresi var; süre dolunca bahisler kapanır ve çark kendiliğinden döner. Çark dönerken bahis konmaz.</p>' +
      '<p class="ipucu"><b>İç bahisler:</b> fişi sayıların arasındaki çizgiye ya da köşeye koymak için oraya dokun.</p>' +
      od('Tek sayı (0 dahil)', '35\'e 1') + od('Bölünmüş: iki komşu sayı', '17\'ye 1') + od('Sokak: bir sıradaki 3 sayı (sıranın dış kenarı)', '11\'e 1') +
      od('Üçlü: 0-1-2 ya da 0-2-3', '11\'e 1') + od('Köşe: dört sayının kesiştiği nokta', '8\'e 1') + od('İlk dört: 0-1-2-3', '8\'e 1') + od('Altılı: iki sıranın dış kenarındaki kesişim', '5\'e 1') +
      '<p class="ipucu"><b>Dış bahisler</b></p>' +
      od('1. 12 / 2. 12 / 3. 12 ve sütun (2:1)', '2\'ye 1') + od('Kırmızı / Siyah · Tek / Çift · 1–18 / 19–36', '1\'e 1') +
      '<p class="ipucu"><b>Yarış pisti:</b> <b>Pist</b> düğmesi sayıları çarktaki sırasıyla açar. Bir sayıya dokunursan o sayıya ve iki yanındaki ikişer sayıya, yani 5 sayıya birer fiş konur. Bölgeler seçili fişle şu bahisleri koyar:</p>' +
      od('VOISINS', '9 fiş: 0-2-3 üçlü ×2, 4/7, 12/15, 18/21, 19/22, 32/35, 25-26-28-29 köşe ×2') + od('TIERS', '6 fiş: 5/8, 10/11, 13/16, 23/24, 27/30, 33/36') +
      od('ORPHELINS', '5 fiş: 1, 6/9, 14/17, 17/20, 31/34') + od('ZÉRO', '4 fiş: 0/3, 12/15, 26, 32/35') +
      '<p class="ipucu">Top 0\'a düşerse dış bahislerin hepsi kaybeder. Kasa avantajı her bahiste %2,7\'dir: uzun vadede bahislerin bu kadarı kasada kalır.</p>' +
      '<p class="ipucu">Masadaki diğer oyuncular bilgisayar oyuncularıdır 🤖; bahisleri seninkileri etkilemez.</p>' +
      '<p class="ipucu"><b>Otomatik fiş:</b> bir yere parmağını basılı tutarsan kısa bir an sonra fiş eklenmeye başlar ve giderek hızlanır. Basılı tutarken parmağını gezdirirsen geçtiğin her sayıya ve dış bahse birer fiş konur; parmağını kaldırınca durur. Geri al, bir tutuşta eklenen fişlerin hepsini birden kaldırır.</p>' +
      '<p class="ipucu"><b>Geri al</b> son koyduğun fişi kaldırır, <b>Tekrarla</b> son elin bahislerini yeniden koyar, <b>×2</b> masadaki bahisleri ikiye katlar. Masa sınırı seviyenle yükselir. Yalnızca eğlence içindir; fasulye paraya ya da ödüle çevrilemez.</p>');
  }

  // ---------- 1.35: girişte otomatik fiş gösterimi (basılı tut + gezdir) ----------
  function demoGoster(zorla) {
    const n = v.rlDemo || 0;
    if (!zorla && n >= 3) return;
    v.rlDemo = n + 1; kaydet();
    const K = $('rlKece'); if (!K || K.querySelector('.rlDemo')) return;
    const D = document.createElement('div'); D.className = 'rlDemo';
    D.innerHTML = '<div class="rlDemoYazi"><b>' + T('Otomatik fiş') + '</b><span>' + T('Basılı tut: fişler kendiliğinden eklenir. Parmağını gezdir: geçtiğin her sayıya fiş konur.') + '</span><button class="b gri" type="button">' + T('Anladım') + '</button></div><i class="rlDemoEl">👆</i><div class="rlDemoSay"></div>';
    K.appendChild(D);
    const T0 = $('rlTahta'), r0 = K.getBoundingClientRect(), rt = T0.getBoundingClientRect(), ox = rt.left - r0.left, oy = rt.top - r0.top;
    const el = D.querySelector('.rlDemoEl'), say = D.querySelector('.rlDemoSay'), zz = [];
    const git = (a, ms) => { const [x, y] = fisYeri(a); el.style.transition = 'left ' + ms + 'ms ease-in-out,top ' + ms + 'ms ease-in-out'; el.style.left = (ox + x) + 'px'; el.style.top = (oy + y) + 'px'; return [ox + x, oy + y]; };
    const fis = (a, k) => { const [x, y] = fisYeri(a); const f = document.createElement('div'); f.className = 'rlF rlDemoF'; f.style.left = (ox + x) + 'px'; f.style.top = (oy + y - k * 3) + 'px'; f.innerHTML = cipHtml(CIP[R.cip][0], ' '); D.appendChild(f); cal('fis', 0, .35); };
    const plan = [];
    let t = 600; plan.push([t, () => { git('n17', 10); el.classList.add('bas'); }]);
    for (let k = 0; k < 4; k++) { t += k ? 320 : 450; plan.push([t, () => { fis('n17', k); say.textContent = '×' + (k + 1); const [x, y] = fisYeri('n17'); say.style.left = (ox + x) + 'px'; say.style.top = (oy + y) + 'px'; say.classList.add('acik'); }]); }
    t += 500; plan.push([t, () => say.classList.remove('acik')]);
    const yol = ['n20', 'n23', 'n26', 'n29'];
    yol.forEach((a, i) => { t += 420; plan.push([t, () => { git(a, 380); }]); plan.push([t + 360, () => fis(a, 0)]); });
    t += 700; plan.push([t, () => el.classList.remove('bas')]);
    t += 2600; plan.push([t, kapat]);
    function kapat() { zz.forEach(clearTimeout); D.classList.add('bitti'); setTimeout(() => D.remove(), 400); }
    plan.forEach(([ms, f]) => zz.push(setTimeout(() => { if (D.isConnected) f(); }, ms)));
    D.querySelector('button').onclick = kapat;
    T0.addEventListener('pointerdown', kapat, {once: true});
  }

  // ---------- açılış ----------
  function ruletAc() {
    adGerekli(); goster('ekranRulet'); R.acik = false;
    botKur(); oyuncuCiz();
    cipKur();
    requestAnimationFrame(() => { seritYer(); tahtaCiz(); if (R.pist) pistCiz(); carkHazirla(); R.cark && R.cark.gorunur && R.cark.gorunur(true); ruletUst(); });
    masaSec();
  }
  // masa seçimi: klasik (20 sn) ya da hızlı (9 sn)
  // 1.51: yan ekranda oyuncu şeridi başlık satırına çıkar, bez yukarı doğru büyür
  function seritYer() {
    const O = $('rlOyuncular'), E = $('ekranRulet'); if (!O || !E) return;
    const yan = innerWidth > innerHeight && !E.hidden;
    E.classList.toggle('rlYan', yan);
    if (!yan) { O.style.left = O.style.right = O.style.top = ''; return; }
    const L = $('rlLobi').getBoundingClientRect(), B = E.querySelector('.bjBakiye').getBoundingClientRect(), U = E.querySelector('.bjUst').getBoundingClientRect();
    O.style.left = Math.round(L.right + 10) + 'px'; O.style.right = Math.round(innerWidth - B.left + 54) + 'px';
    O.style.top = Math.round(U.top + (U.height - O.offsetHeight) / 2 + 4) + 'px';
  }
  function masaSec() {
    const M = $('rlMasaSec'); if (!M) { masaBasla(false); return; }
    const son = v.rlHizli ? 'hizli' : 'klasik';
    M.querySelectorAll('[data-rlhiz]').forEach(b => { b.classList.toggle('son', b.dataset.rlhiz === son); b.onclick = () => { cal('pas', 0, .4); M.hidden = true; masaBasla(b.dataset.rlhiz === 'hizli'); }; });
    const g = $('rlMasaGeri'); if (g) g.onclick = () => { M.hidden = true; goster('ekranAna'); };
    M.hidden = false;
  }
  function masaBasla(hizli) {
    R.hizli = !!hizli; v.rlHizli = R.hizli ? 1 : 0; kaydet(); R.acik = true;
    const t = document.querySelector('#ekranRulet .bjBaslik'); if (t) t.textContent = R.hizli ? T('RULET') + ' · ⚡' : T('RULET');
    try { window.baslikSigdir && setTimeout(baslikSigdir, 30); } catch (x) {}
    botlarOynasin(); turBasla();
    setTimeout(() => { if (R.acik && !(window.Rehber && Rehber.acik && Rehber.acik())) demoGoster(); }, 1400);
    window.Rehber && Rehber.ozel && Rehber.ozel('rulet');
  }
  function ruletKapat() { R.acik = false; clearTimeout(R.botZ); turDurdur(); basBitir(); if (R.carkBekle) { R.carkBekle = 0; R.donuyor = false; } R.cark && R.cark.gorunur && R.cark.gorunur(false); }
  function cipKur() {
    const C = $('rlCipler'); if (C.children.length) return;
    CIP.forEach(([d, c, k], i) => { const b = document.createElement('button'); b.className = 'rlCipB'; b.innerHTML = '<i class="cip" style="--c:' + c + ';--k:' + k + '"><b>' + kisa(d) + '</b></i>'; b.onclick = () => { R.cip = i; cal('pas', 0, .4); ruletUst(); }; C.appendChild(b); });
  }
  function kur() {
    if (!$('ekranRulet')) return;
    $('rlLobi').onclick = () => { if (R.donuyor) { tost(T('Top durunca lobiye dönebilirsin')); return; } R.bahis = {}; R.yigin = []; ruletKapat(); goster('ekranAna'); };
    $('rlTablo').onclick = ruletTablo;
    $('rlGeri').onclick = geriAl;
    $('rlTemizle').onclick = () => { if (R.donuyor) return; R.bahis = {}; R.yigin = []; cal('pas', 0, .5); ruletUst(); };
    $('rlTekrar').onclick = () => {
      tabloTemizle();
      const t = Object.values(R.son).reduce((a, b) => a + b, 0);
      if (t > v.cuzdan) { tost(T('Bu bahis için fasulyen yetmiyor')); return; }
      if (t > MASA_UST[seviyeSinir()]) { tost(T('Masa sınırını aşıyor')); return; }
      R.bahis = Object.assign({}, R.son); R.yigin.push(Object.entries(R.son)); cal('fis'); ruletUst();
    };
    $('rlIkiye').onclick = () => {
      tabloTemizle();
      const t = toplamBahis();
      if (t * 2 > v.cuzdan) { tost(T('Bu bahis için fasulyen yetmiyor')); return; }
      if (t * 2 > MASA_UST[seviyeSinir()]) { tost(T('Masa sınırını aşıyor')); return; }
      R.yigin.push(Object.entries(R.bahis)); for (const a in R.bahis) R.bahis[a] *= 2; cal('fis'); ruletUst();
    };
    $('rlPistBtn').onclick = () => { R.pist = !R.pist; $('rlPist').toggleAttribute('hidden', !R.pist); if (R.pist) pistCiz(); cal('pas', 0, .4); ruletUst(); };
    basKur();
    let zam = 0;
    const yeniden = () => { clearTimeout(zam); zam = setTimeout(() => { if ($('ekranRulet').hidden) return; seritYer(); tahtaCiz(); if (R.pist) pistCiz(); if (R.temizle && R.sonuc !== null) tabloTemizle(); ruletUst(); }, 120); };
    if (window.ResizeObserver) new ResizeObserver(yeniden).observe($('rlTahta'));
    addEventListener('resize', yeniden);
    document.addEventListener('visibilitychange', () => { if (document.hidden) ruletKapat(); else if (!$('ekranRulet').hidden && !($('rlMasaSec') && !$('rlMasaSec').hidden)) { R.acik = true; R.cark && R.cark.gorunur && R.cark.gorunur(true); botlarOynasin(); turBasla(); } });
  }
  window.Rulet = {demo: () => demoGoster(true), _turBasla: turBasla, _cevir: ruletCevir, ac: ruletAc, kapat: ruletKapat, kur, _tutar: tutar, _katsayi: katsayi, _R: R, _noktaBahis: noktaBahis, _fisYeri: fisYeri, _anahtar: anahtar, _CAGRI: CAGRI, _bahisAdi: bahisAdi};
})();
