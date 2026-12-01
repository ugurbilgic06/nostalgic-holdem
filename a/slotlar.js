/* Nostalgic Texas Hold'em — slot motoru ve 10 makine.
 * Saf hesap: ekrana dokunmaz; tarayıcıda window.SlotMotor, Node'da module.exports.
 * Izgara: izgara[sütun][satır] (satır 0 en üst). Ödemeler toplam bahsin katı × makinenin k katsayısı.
 * k katsayıları simülasyonla geri ödeme oranı (RTP) %94–96 olacak şekilde ayarlandı (araclar/slot_rtp.js). */
(function (kok) {
  'use strict';
  let RNG = Math.random;
  const r01 = () => RNG();
  const tam = n => Math.floor(r01() * n);
  function sec(liste) { let t = 0; for (const x of liste) t += x[1]; let u = r01() * t; for (const x of liste) { u -= x[1]; if (u < 0) return x[0]; } return liste[liste.length - 1][0]; }
  const kopya = g => g.map(s => s.slice());
  const H = (c, r) => c + ',' + r;

  // ---------- makineler ----------
  // sem: sembol görünümü (g: görsel, t: harf). o: ödeme dizisi, indeks = adet (çizgi/yol) ya da kademe (her yerde/küme).
  const HARF = {A: '#ff5a5a', K: '#5ab8ff', Q: '#b97dff', J: '#5ee08a', '10': '#ffb347'};
  const harf = h => ({t: h, c: HARF[h]});
  const g = ad => ({g: 'a/s/' + ad + '.webp'});
  const C5x3_20 = [[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0],[1,0,0,0,1],[1,2,2,2,1],[0,1,1,1,0],[2,1,1,1,2],[1,0,1,2,1],[1,2,1,0,1],[0,1,0,1,0],[2,1,2,1,2],[1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[0,2,2,2,0]];
  const C5x3_25 = C5x3_20.concat([[2,0,0,0,2],[1,0,2,0,1],[1,2,0,2,1],[0,0,2,0,0],[2,2,0,2,2]]);
  const C5x4_40 = (() => { const l = [], d = [[0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],[3,3,3,3,3],[0,1,2,1,0],[1,2,3,2,1],[3,2,1,2,3],[2,1,0,1,2],[0,1,0,1,0],[1,2,1,2,1],[2,3,2,3,2],[1,0,1,0,1],[2,1,2,1,2],[3,2,3,2,3],[0,0,1,0,0],[1,1,2,1,1],[2,2,3,2,2],[3,3,2,3,3],[2,2,1,2,2],[1,1,0,1,1],[0,1,1,1,0],[1,2,2,2,1],[2,3,3,3,2],[3,2,2,2,3],[2,1,1,1,2],[1,0,0,0,1],[0,0,2,0,0],[3,3,1,3,3],[0,2,0,2,0],[3,1,3,1,3],[1,3,1,3,1],[2,0,2,0,2],[0,1,2,3,3],[3,2,1,0,0],[0,0,1,2,3],[3,3,2,1,0],[1,0,1,2,3],[2,3,2,1,0],[0,1,3,1,0],[3,2,0,2,3]]; return d; })();
  const C3x3_5 = [[1,1,1],[0,0,0],[2,2,2],[0,1,2],[2,1,0]];
  const MAKINE = [
    {id: 'nostalji7', ad: 'Nostalji 7', alt: 'Klasik meyve · 3 makara · 5 çizgi', sv: 1, tema: ['#7a1418', '#22030a', '#d4af37'], tip: 'cizgi', sut: 3, sat: 3, cizgi: C3x3_5, k: 1,
      serit: ['KUYKRLUELCR7KRLYLFRUYCKUKULEUCKKCLR', 'ULLLCCKRU7YYKLERRUFKRUYULEKKRLKCCU', 'ECLYLUKURFKRRLLCEUK77CKRUULKRYKLUCY'], wild: 'F', kiraz2: 3,
      sem: {K: g('../s/kiraz'), L: g('../s/limon'), U: g('../s/uzum'), R: g('../s/karpuz'), C: g('../s/can'), Y: g('../s/yonca'), E: g('../s/elmas'), '7': {t: '7', yedi: 1}, F: {g: 'a/fy/tek.webp', etiket: 'JOKER'}},
      o: {K: [0,0,0,10], L: [0,0,0,15], U: [0,0,0,18], R: [0,0,0,25], C: [0,0,0,40], Y: [0,0,0,60], E: [0,0,0,100], '7': [0,0,0,200], F: [0,0,0,500]}, bolen: 5,
      bilgi: 'Bir çizgide soldan sağa üç aynı sembol kazandırır. Fasulye (JOKER) her sembolün yerine geçer. Soldan ilk iki makarada kiraz da kazandırır.'},
    {id: 'altinfasulye', ad: 'Altın Fasulye', alt: 'Tut ve Çevir · 5×3 · 20 çizgi', sv: 2, tema: ['#6b4a0c', '#1e1203', '#ffd54a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20, k: 2.0487, bolen: 20,
      wild: 'W', bonus: 'B', tutMin: 6, tutOlasilik: 0.055, torba: [[1, 40], [2, 25], [3, 15], [5, 10], [10, 6], [25, 3], [50, 1]], buyukOdul: 200,
      sem: {A: harf('A'), K: harf('K'), Q: harf('Q'), J: harf('J'), Y: g('../s/yonca'), Z: g('yuzuk'), T: g('tac'), E: g('../s/elmas'), W: {g: 'a/fy/tek.webp', etiket: 'JOKER'}, B: {g: 'a/fy/5.webp', torba: 1}},
      a: {A: 14, K: 15, Q: 16, J: 17, Y: 10, Z: 8, T: 6, E: 4, W: 2.2, B: 13},
      o: {J: [0,0,0,5,15,50], Q: [0,0,0,5,15,50], K: [0,0,0,8,20,75], A: [0,0,0,8,20,75], Y: [0,0,0,12,40,120], Z: [0,0,0,15,50,150], T: [0,0,0,25,80,250], E: [0,0,0,40,150,500], W: [0,0,0,50,200,1000]},
      bilgi: 'Fasulye torbaları tek tek ödemez. 6 ya da daha fazla torba gelirse Tut ve Çevir bonusu başlar: torbalar kilitlenir, 3 tekrar çevirme hakkın olur; her yeni torba hakkı 3\'e tamamlar. Bonus bitince torbalardaki tüm değerler ödenir; 15 hücrenin hepsi dolarsa büyük ödül de eklenir.'},
    {id: 'istanbul', ad: 'İstanbul Nostaljisi', alt: 'Çarpanlı nazar · 5×3 · 25 çizgi', sv: 3, tema: ['#0f4c75', '#071b2b', '#e8c85a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_25, k: 1.2784, bolen: 25,
      wild: 'W', wildCarpan: [[2, 70], [3, 30]], scatter: null,
      sem: {L: g('lale'), C: g('cay'), S: g('simit'), K: g('kedi'), V: g('vapur'), T: g('tramvay'), H: g('kahve'), W: {g: 'a/s/nazar.webp', etiket: 'NAZAR'}},
      a: {S: 22, H: 20, C: 18, L: 14, K: 11, T: 8, V: 6, W: 2.6},
      wildMakara: [0, 1, 1, 1, 0],
      o: {S: [0,0,0,5,15,40], H: [0,0,0,6,18,50], C: [0,0,0,8,25,70], L: [0,0,0,12,35,100], K: [0,0,0,18,60,180], T: [0,0,0,25,90,300], V: [0,0,0,40,150,600]},
      bilgi: 'Nazar boncuğu (joker) yalnızca orta üç makarada çıkar ve her sembolün yerine geçer. Her nazar kazancı ×2 ya da ×3 katlar; bir çizgide birden fazla nazar varsa çarpanlar çarpılır.'},
    {id: 'uzay', ad: 'Uzay Yolu', alt: 'Genişleyen yıldız · iki yönlü 10 çizgi', sv: 4, tema: ['#2b1a5e', '#06031a', '#9ad7ff'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20.slice(0, 10), ikiYon: 1, k: 0.5738, bolen: 10,
      wild: 'W', genisle: 1, wildMakara: [0, 1, 1, 1, 0],
      sem: {R: g('roket'), P: g('gezegen'), U: g('uzayli'), F: g('ufo'), K: g('kuyruklu'), H: g('hilal'), G: g('gunes'), W: {g: 'a/s/parlakyildiz.webp', etiket: 'YILDIZ'}},
      a: {H: 22, G: 20, K: 18, F: 14, U: 11, P: 8, R: 6, W: 1.5},
      o: {H: [0,0,0,5,10,25], G: [0,0,0,6,12,30], K: [0,0,0,8,16,40], F: [0,0,0,10,25,60], U: [0,0,0,15,40,100], P: [0,0,0,25,60,200], R: [0,0,0,50,120,250]},
      bilgi: 'Yıldız (joker) yalnızca 2, 3 ve 4. makarada çıkar. Gelince tüm makarayı kaplar, yerinde kalır ve diğer makaralar bir kez daha döner; yeni yıldız gelirse tekrar (en çok 3 kez). Çizgiler soldan sağa ve sağdan sola öder.'},
    {id: 'safari', ad: 'Safari', alt: '243 yol · ×3 bedava çevirme', sv: 5, tema: ['#8a5a12', '#2a1a05', '#ffcf6b'], tip: 'yol', sut: 5, sat: 3, k: 8.5432, bolen: 25,
      scatter: 'S', bedava: {min: 3, adet: 8, carpan: 3, tekrar: 1},
      sem: {L: g('aslan'), E: g('fil'), Z: g('zurafa'), B: g('zebra'), M: g('maymun'), G: g('gergedan'), A: harf('A'), K: harf('K'), Q: harf('Q'), J: harf('J'), S: {g: 'a/s/gundogumu.webp', etiket: 'BEDAVA'}},
      a: {J: 16, Q: 16, K: 14, A: 14, M: 10, B: 9, Z: 8, G: 7, E: 6, L: 4, S: 2.6},
      o: {J: [0,0,0,2,5,10], Q: [0,0,0,2,5,10], K: [0,0,0,3,6,12], A: [0,0,0,3,6,12], M: [0,0,0,4,10,25], B: [0,0,0,5,12,30], Z: [0,0,0,6,15,40], G: [0,0,0,8,20,50], E: [0,0,0,10,30,80], L: [0,0,0,15,50,150], S: [0,0,0,2,10,50]},
      bilgi: 'Çizgi yok: soldan başlayarak art arda makaralarda aynı sembol varsa kazanırsın; her olası birleşim ayrı ödenir (243 yol). 3 ya da daha fazla gün doğumu 8 bedava çevirme verir; bedava çevirmelerde tüm kazançlar ×3. Bedavada yeniden 3 gün doğumu +8 çevirme.'},
    {id: 'seker', ad: 'Şeker Diyarı', alt: 'Her yerde öder · patlayan şekerler', sv: 6, tema: ['#c2185b', '#3d0820', '#ffb3d9'], tip: 'heryer', sut: 6, sat: 5, k: 2.2776, bolen: 1, dusme: 1,
      scatter: 'S', bedava: {min: 4, adet: 10, tekrar: 3, tekrarAdet: 5}, bomba: 'X', bombaDeger: [[2, 40], [3, 25], [5, 15], [10, 10], [25, 6], [50, 3], [100, 1]], bombaAgirlik: 1.4,
      sem: {D: g('donut'), K: g('kek'), I: g('dondurma'), R: g('kurabiye'), C: g('cikolata'), P: g('pasta'), M: g('karpuz2'), Y: g('seker'), S: {g: 'a/s/lolipop.webp', etiket: 'BEDAVA'}, X: {g: 'a/s/bomba.webp', bomba: 1}},
      a: {D: 18, K: 17, I: 16, R: 15, C: 13, P: 11, M: 9, Y: 7, S: 1.6},
      o: {D: [0.25, 0.75, 2], K: [0.4, 0.9, 4], I: [0.5, 1, 5], R: [0.8, 1.2, 8], C: [1, 1.5, 10], P: [1.5, 2, 12], M: [2, 5, 15], Y: [2.5, 10, 25], S: [0, 0, 0, 0, 3, 5, 100]},
      bilgi: 'Aynı şekerden ekranın herhangi bir yerinde 8 ya da daha fazla olursa kazanırsın (8–9, 10–11, 12+). Kazanan şekerler patlar, yenileri yukarıdan düşer ve yeni kazançlar oluşabilir. 4 ya da daha fazla lolipop 10 bedava çevirme verir. Bedava çevirmelerde bombalar düşer: bir düşme dizisi kazançla biterse ekrandaki bombaların değerleri toplanıp kazanç bu kadar katlanır.'},
    {id: 'mucevher', ad: 'Mücevher Madeni', alt: 'Kümeler · 7×7 · büyüyen çarpan', sv: 8, tema: ['#155e63', '#03191b', '#7ff0e6'], tip: 'kume', sut: 7, sat: 7, k: 4.6005, bolen: 1, dusme: 1, dusmeCarpan: [1, 2, 3, 5, 5, 8, 8, 10],
      wild: 'W',
      sem: {T: g('tas'), B: g('mavitas'), O: g('turuncutas'), R: g('kirmizikalp'), G: g('yesilkalp'), P: g('morkalp'), C: g('tac'), W: {g: 'a/s/kure.webp', etiket: 'JOKER'}},
      a: {R: 20, G: 19, P: 18, B: 15, O: 14, T: 9, C: 6, W: 1.5},
      kumeKademe: [5, 7, 9, 11, 13, 15, 20],
      o: {R: [0.1, 0.3, 0.6, 1.2, 3, 8, 25], G: [0.1, 0.3, 0.6, 1.2, 3, 8, 25], P: [0.15, 0.4, 0.8, 1.5, 4, 10, 30], B: [0.2, 0.5, 1, 2, 5, 15, 40], O: [0.25, 0.6, 1.2, 2.5, 6, 20, 50], T: [0.4, 1, 2, 4, 10, 30, 100], C: [0.8, 2, 4, 8, 20, 60, 200]},
      bilgi: 'Yatay ya da dikey olarak yan yana duran 5 ya da daha fazla aynı taş küme oluşturur ve kazanır; kristal küre (joker) her kümeye katılır. Kazanan taşlar kaybolur, yenileri düşer. Her zincirleme düşüşte çarpan büyür: ×1, ×2, ×3, ×5, ×8, ×10.'},
    {id: 'korsan', ad: 'Korsan Hazinesi', alt: 'Hazine seç · 5×4 · 40 çizgi', sv: 10, tema: ['#1d3b2a', '#06120c', '#d8b25a'], tip: 'cizgi', sut: 5, sat: 4, cizgi: C5x4_40, k: 3.1879, bolen: 40,
      wild: 'W', scatter: 'S', secim: {min: 3, sandik: 9, ac: 3, deger: [[2, 30], [3, 25], [5, 20], [8, 12], [10, 8], [20, 4], [50, 1]]},
      sem: {P: g('papagan'), C: g('capa'), U: g('pusula'), K: g('kilic'), Y: g('yelkenli'), A: harf('A'), K2: harf('K'), Q: harf('Q'), J: harf('J'), W: {g: 'a/s/harita.webp', etiket: 'JOKER'}, S: {g: 'a/s/bayrak.webp', etiket: 'HAZİNE'}},
      a: {J: 17, Q: 16, K2: 15, A: 14, K: 10, U: 9, C: 8, P: 6, Y: 5, W: 2, S: 2.1},
      o: {J: [0,0,0,4,10,25], Q: [0,0,0,4,10,25], K2: [0,0,0,5,12,30], A: [0,0,0,5,12,30], K: [0,0,0,8,20,60], U: [0,0,0,10,25,80], C: [0,0,0,12,30,100], P: [0,0,0,20,60,200], Y: [0,0,0,30,100,400], W: [0,0,0,40,150,600]},
      bilgi: 'Harita (joker) her sembolün yerine geçer. Ekranın herhangi bir yerinde 3 ya da daha fazla korsan bayrağı hazine bonusunu açar: 9 sandıktan 3\'ünü seçersin; açtığın sandıklardaki değerlerin toplamı toplam bahsinin katı olarak ödenir.'},
    {id: 'okyanus', ad: 'Derin Okyanus', alt: 'Değişen makaralar · 46.656 yol', sv: 12, tema: ['#0b4f7a', '#02121f', '#7fd3ff'], tip: 'yol', sut: 6, sat: 7, degisken: [2, 7], k: 1.8071, bolen: 20,
      wild: 'W', wildMakara: [0, 1, 1, 1, 1, 0],
      sem: {B: g('balina'), K: g('kopekbaligi'), Y: g('yunus'), A: g('ahtapot'), E: g('yengec'), L: g('balik'), D: g('denizanasi'), S: g('deniz_kabugu'), W: {g: 'a/s/dalga.webp', etiket: 'JOKER'}},
      a: {S: 20, D: 18, L: 16, E: 14, A: 11, Y: 9, K: 7, B: 5, W: 2},
      o: {S: [0,0,0,0.5,1,2,4], D: [0,0,0,0.5,1,2,4], L: [0,0,0,0.6,1.2,2.5,5], E: [0,0,0,0.8,1.5,3,6], A: [0,0,0,1,2,4,10], Y: [0,0,0,1.5,3,6,15], K: [0,0,0,2,5,10,25], B: [0,0,0,3,8,20,50]},
      bilgi: 'Her çevirmede her makaranın boyu 2 ile 7 satır arasında değişir; kazanma yolu sayısı makara boylarının çarpımıdır (en çok 46.656). Soldan başlayarak art arda makaralarda aynı sembol varsa kazanırsın. Dalga (joker) 2–5. makaralarda çıkar ve her sembolün yerine geçer.'},
    {id: 'kis', ad: 'Kış Masalı', alt: 'Yapışkan joker · 5×3 · 20 çizgi', sv: 15, tema: ['#2f6fa3', '#081a2b', '#e6f6ff'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20, k: 4.8494, bolen: 20,
      wild: 'W', scatter: 'S', bedava: {min: 3, adet: 10, yapiskan: 1, tekrar: 1}, wildMakara: [0, 1, 1, 1, 1],
      sem: {N: g('kardanadam'), H: g('hediye'), C: g('cam'), E: g('eldiven'), P: g('paten'), Z: g('can2'), A: harf('A'), K: harf('K'), Q: harf('Q'), J: harf('J'), W: {g: 'a/s/kartanesi.webp', etiket: 'JOKER'}, S: {g: 'a/s/yildiz.webp', etiket: 'BEDAVA'}},
      a: {J: 17, Q: 16, K: 15, A: 14, Z: 10, P: 9, E: 8, C: 6, H: 5, N: 4, W: 1.6, S: 2.4},
      o: {J: [0,0,0,5,12,40], Q: [0,0,0,5,12,40], K: [0,0,0,6,15,50], A: [0,0,0,6,15,50], Z: [0,0,0,10,25,80], P: [0,0,0,12,30,100], E: [0,0,0,15,40,120], C: [0,0,0,20,60,200], H: [0,0,0,30,90,300], N: [0,0,0,50,150,500], S: [0,0,0,2,10,50]},
      bilgi: 'Kar tanesi (joker) 2–5. makaralarda çıkar ve her sembolün yerine geçer. Ekranın herhangi bir yerinde 3 ya da daha fazla yıldız 10 bedava çevirme verir; bedava çevirmelerde düşen her kar tanesi bonus bitene kadar yerinde kalır.'}
  ];
  // Nostalji 7'nin eski yolları düzelt
  MAKINE[0].sem = {K: g('kiraz'), L: g('limon'), U: g('uzum'), R: g('karpuz'), C: g('can'), Y: g('yonca'), E: g('elmas'), '7': {t: '7', yedi: 1}, F: {g: 'a/fy/tek.webp', etiket: 'JOKER'}};
  MAKINE[1].sem.Y = g('yonca'); MAKINE[1].sem.E = g('elmas');

  // ---------- yardımcılar ----------
  function hazirla(m) {
    if (m._l) return;
    m._l = [];
    for (let c = 0; c < m.sut; c++) {
      if (m.serit) { m._l.push(null); continue; }
      const l = [];
      for (const s in m.a) {
        if (s === m.wild && m.wildMakara && !m.wildMakara[c]) continue;
        if (s === m.bomba) continue;
        l.push([s, m.a[s]]);
      }
      m._l.push(l);
    }
  }
  function sembolCek(m, c, durum) {
    if (m.bomba && durum && durum.bedava && r01() < m.bombaAgirlik / 100) return m.bomba;
    return sec(m._l[c]);
  }
  function izgaraUret(m, durum) {
    const iz = [], boy = [];
    for (let c = 0; c < m.sut; c++) {
      if (m.serit) { const s = m.serit[c], d = tam(s.length); iz.push([0, 1, 2].map(k => s[(d + k) % s.length])); continue; }
      const n = m.degisken ? m.degisken[0] + tam(m.degisken[1] - m.degisken[0] + 1) : m.sat;
      const k = []; for (let r = 0; r < n; r++) k.push(sembolCek(m, c, durum));
      iz.push(k);
    }
    return iz;
  }
  const deger = (m, s, n) => { const o = m.o[s]; if (!o) return 0; return o[Math.min(n, o.length - 1)] || 0; };

  // çizgi: soldan (ve istenirse sağdan) art arda aynı/joker
  function cizgiDegerlendir(m, iz, carp) {
    const kaz = [];
    m.cizgi.forEach((L, li) => {
      const yonler = m.ikiYon ? [1, -1] : [1];
      let solTam = false;
      for (const y of yonler) {
        const sira = []; for (let i = 0; i < m.sut; i++) { const c = y > 0 ? i : m.sut - 1 - i; sira.push([c, L[c]]); }
        const sm = sira.map(([c, r]) => iz[c][r]);
        let t = null, n = 0, w0 = 0;
        for (const s of sm) { if (s === m.wild) { if (t === null) w0++; n++; continue; } if (s === m.scatter || s === m.bonus || s === m.bomba) break; if (t === null) { t = s; n++; continue; } if (s === t) { n++; continue; } break; }
        if (t === null) { t = m.wild; }
        let d = deger(m, t, n), kullan = n;
        if (m.wild && w0 >= 3 && deger(m, m.wild, w0) > d) { d = deger(m, m.wild, w0); kullan = w0; t = m.wild; }
        if (m.kiraz2 && !d && sm[0] !== undefined) { const a = sm[0], b = sm[1]; if ('KF'.includes(a) && 'KF'.includes(b) && (a === 'K' || b === 'K')) { d = m.kiraz2; kullan = 2; } }
        if (!d) continue;
        if (y < 0 && solTam && kullan === m.sut) continue;
        if (y > 0 && kullan === m.sut) solTam = true;
        let x = 1; const hc = sira.slice(0, kullan);
        if (carp) hc.forEach(([c, r]) => { const k = carp[H(c, r)]; if (k) x *= k; });
        x = Math.min(x, 27);
        kaz.push({h: hc, d: d * x, s: t, n: kullan, cz: li, x});
      }
    });
    return kaz;
  }
  // yollar: soldan art arda makaralarda sembol (ya da joker) sayısı çarpımı
  function yolDegerlendir(m, iz) {
    const kaz = [];
    const semboller = Object.keys(m.o).filter(s => s !== m.scatter && s !== m.wild);
    for (const s of semboller) {
      let yol = 1, n = 0; const hc = [];
      for (let c = 0; c < m.sut; c++) {
        const say = iz[c].reduce((a, x, r) => { if (x === s || x === m.wild) { hc.push([c, r]); return a + 1; } return a; }, 0);
        if (!say) break; yol *= say; n++;
      }
      while (hc.length && hc[hc.length - 1][0] >= n) hc.pop();
      const d = deger(m, s, n);
      if (d) kaz.push({h: hc, d: d * yol, s, n, yol});
    }
    return kaz;
  }
  function heryerDegerlendir(m, iz) {
    const say = {};
    iz.forEach((k, c) => k.forEach((s, r) => { (say[s] = say[s] || []).push([c, r]); }));
    const kaz = [];
    for (const s in say) {
      if (s === m.scatter || s === m.bomba) continue;
      const n = say[s].length; if (n < 8) continue;
      const kad = n >= 12 ? 2 : n >= 10 ? 1 : 0;
      kaz.push({h: say[s], d: m.o[s][kad], s, n});
    }
    return kaz;
  }
  function kumeDegerlendir(m, iz) {
    const kaz = [], W = m.sut, Hh = m.sat;
    for (const s of Object.keys(m.o)) {
      const gor = new Set();
      for (let c = 0; c < W; c++) for (let r = 0; r < Hh; r++) {
        if (iz[c][r] !== s || gor.has(H(c, r))) continue;
        const kume = [], yigin = [[c, r]], ici = new Set([H(c, r)]);
        while (yigin.length) {
          const [x, y] = yigin.pop(); kume.push([x, y]); if (iz[x][y] === s) gor.add(H(x, y));
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue;
            const k = H(nx, ny); if (ici.has(k)) continue;
            if (iz[nx][ny] === s || iz[nx][ny] === m.wild) { ici.add(k); yigin.push([nx, ny]); }
          }
        }
        if (kume.length < m.kumeKademe[0]) continue;
        let kad = 0; while (kad + 1 < m.kumeKademe.length && kume.length >= m.kumeKademe[kad + 1]) kad++;
        kaz.push({h: kume, d: m.o[s][kad], s, n: kume.length});
      }
    }
    return kaz;
  }
  function degerlendir(m, iz, carp) {
    return m.tip === 'cizgi' ? cizgiDegerlendir(m, iz, carp) : m.tip === 'yol' ? yolDegerlendir(m, iz) : m.tip === 'heryer' ? heryerDegerlendir(m, iz) : kumeDegerlendir(m, iz);
  }
  const sayi = (iz, s) => iz.reduce((a, k) => a + k.filter(x => x === s).length, 0);
  // düşme: kazanan hücreler silinir, üsttekiler kayar, üstten yenileri gelir
  function dusur(m, iz, hucreler, durum, bombalar) {
    const sil = new Set(hucreler.map(([c, r]) => H(c, r)));
    const yeni = [];
    for (let c = 0; c < m.sut; c++) {
      const kalan = [], kalanB = [];
      iz[c].forEach((s, r) => { if (!sil.has(H(c, r))) { kalan.push(s); kalanB.push(bombalar ? bombalar[H(c, r)] : 0); } });
      const eksik = iz[c].length - kalan.length, ust = [];
      for (let i = 0; i < eksik; i++) ust.push(sembolCek(m, c, durum));
      yeni.push(ust.concat(kalan));
      if (bombalar) { const yb = {}; ust.concat(kalan).forEach((s, r) => { if (s === m.bomba) yb[r] = r < eksik ? sec(m.bombaDeger) : kalanB[r - eksik]; }); for (let r = 0; r < iz[c].length; r++) delete bombalar[H(c, r)]; for (const r in yb) bombalar[H(c, +r)] = yb[r]; }
    }
    return yeni;
  }

  // ---------- bir çevirme ----------
  // durum: {bedava, bedavaTop, carpan, yapiskan:{"c,r":1}, tut:{kilit:{"c,r":deger}, kalan}, secim:{degerler}}
  function cevir(m, bahis, durumGiris) {
    hazirla(m);
    const durum = JSON.parse(JSON.stringify(durumGiris || {}));
    const adimlar = []; let top = 0; let olay = null;
    const k = m.k * bahis / (m.bolen || 1);
    // --- Tut ve Çevir tekrarı ---
    if (durum.tut) {
      const T = durum.tut, iz = [];
      let yeni = 0;
      for (let c = 0; c < m.sut; c++) { const kol = []; for (let r = 0; r < m.sat; r++) { const h = H(c, r); if (T.kilit[h] !== undefined) kol.push(m.bonus); else if (r01() < m.tutOlasilik) { T.kilit[h] = sec(m.torba); kol.push(m.bonus); yeni++; } else kol.push(' '); } iz.push(kol); }
      T.kalan = yeni ? 3 : T.kalan - 1;
      const dolu = Object.keys(T.kilit).length === m.sut * m.sat;
      const adim = {iz, tip: 'tut', degerler: Object.assign({}, T.kilit), kalan: T.kalan, yeni};
      adimlar.push(adim);
      if (T.kalan <= 0 || dolu) {
        let d = Object.values(T.kilit).reduce((a, b) => a + b, 0); if (dolu) d += m.buyukOdul;
        const kz = d * m.k * bahis; top += kz;
        adim.son = {d: kz, dolu};
        delete durum.tut; olay = 'tutBitti';
      }
      return {adimlar, kazanc: top, durum, olay};
    }
    const bedavada = durum.bedava > 0;
    let iz = izgaraUret(m, durum);
    // yapışkan jokerler
    if (durum.yapiskan) for (const h in durum.yapiskan) { const [c, r] = h.split(',').map(Number); iz[c][r] = m.wild; }
    // çarpanlı joker
    let carp = null;
    if (m.wildCarpan) { carp = {}; iz.forEach((kol, c) => kol.forEach((s, r) => { if (s === m.wild) carp[H(c, r)] = sec(m.wildCarpan); })); }
    let bombalar = null;
    if (m.bomba) { bombalar = {}; iz.forEach((kol, c) => kol.forEach((s, r) => { if (s === m.bomba) bombalar[H(c, r)] = sec(m.bombaDeger); })); }
    const xBedava = bedavada && m.bedava && m.bedava.carpan ? m.bedava.carpan : 1;
    if (m.genisle) {
      // genişleyen joker + tekrar çevirme
      let kilitli = new Set(), tur = 0;
      while (true) {
        const yeniW = []; iz.forEach((kol, c) => { if (!kilitli.has(c) && kol.includes(m.wild)) yeniW.push(c); });
        const kz = degerlendir(m, iz.map((kol, c) => (kilitli.has(c) || yeniW.includes(c)) ? kol.map(() => m.wild) : kol));
        const izG = iz.map((kol, c) => (kilitli.has(c) || yeniW.includes(c)) ? kol.map(() => m.wild) : kol);
        const d = kz.reduce((a, x) => a + x.d, 0) * k;
        adimlar.push({iz: kopya(izG), tip: tur ? 'tekrar' : 'cevir', kaz: kz.map(x => ({h: x.h, d: x.d * k, cz: x.cz})), d, genis: yeniW.slice(), kilitli: [...kilitli]});
        top += d;
        if (!yeniW.length || tur >= 3) break;
        yeniW.forEach(c => kilitli.add(c)); tur++;
        iz = izgaraUret(m, durum).map((kol, c) => kilitli.has(c) ? kol.map(() => m.wild) : kol);
      }
    } else if (m.dusme) {
      let zincir = 0, seriTop = 0;
      while (true) {
        const kz = degerlendir(m, iz);
        const x = m.dusmeCarpan ? m.dusmeCarpan[Math.min(zincir, m.dusmeCarpan.length - 1)] : 1;
        const d = kz.reduce((a, q) => a + q.d, 0) * k * x;
        adimlar.push({iz: kopya(iz), tip: zincir ? 'dus' : 'cevir', kaz: kz.map(q => ({h: q.h, d: q.d * k * x})), d, x, bomba: bombalar ? Object.assign({}, bombalar) : null});
        seriTop += d;
        if (!kz.length) break;
        const tum = []; const gor = new Set(); kz.forEach(q => q.h.forEach(([c, r]) => { if (!gor.has(H(c, r))) { gor.add(H(c, r)); tum.push([c, r]); } }));
        iz = dusur(m, iz, tum, durum, bombalar); zincir++;
      }
      // bombalar (bedava çevirmede)
      if (bombalar && bedavada && seriTop > 0) {
        const bt = Object.values(bombalar).reduce((a, b) => a + b, 0);
        if (bt > 0) { const ek = seriTop * (bt - 1); adimlar.push({iz: kopya(iz), tip: 'bomba', kaz: [], d: ek, bomba: Object.assign({}, bombalar), bt}); seriTop += ek; }
      }
      top += seriTop;
    } else {
      const kz = degerlendir(m, iz, carp);
      const d = kz.reduce((a, x) => a + x.d, 0) * k * xBedava;
      adimlar.push({iz: kopya(iz), tip: 'cevir', kaz: kz.map(x => ({h: x.h, d: x.d * k * xBedava, cz: x.cz, x: x.x})), d, carp, xBedava});
      top += d;
    }
    const sonIz = adimlar[adimlar.length - 1].iz;
    // dağınık sembol (scatter) ödemesi ve bonuslar
    if (m.scatter) {
      const ilkIz = adimlar[0].iz; const n = sayi(m.dusme ? sonIz : ilkIz, m.scatter);
      const sd = deger(m, m.scatter, n) * m.k * bahis * xBedava;
      const sh = []; (m.dusme ? sonIz : ilkIz).forEach((kol, c) => kol.forEach((s, r) => { if (s === m.scatter) sh.push([c, r]); }));
      if (sd > 0) { top += sd; adimlar[adimlar.length - 1].kaz.push({h: sh, d: sd, sc: 1}); adimlar[adimlar.length - 1].d += sd; }
      if (m.bedava && !bedavada && n >= m.bedava.min) { durum.bedava = m.bedava.adet; durum.bedavaTop = m.bedava.adet; durum.bedavaKaz = 0; if (m.bedava.yapiskan) durum.yapiskan = {}; olay = 'bedava'; adimlar[adimlar.length - 1].tetik = sh; }
      else if (m.bedava && bedavada && m.bedava.tekrar && n >= (m.bedava.tekrar === 1 ? m.bedava.min : m.bedava.tekrar)) { const ek = m.bedava.tekrarAdet || m.bedava.adet; if (durum.bedavaTop < 100) { durum.bedava += ek; durum.bedavaTop += ek; olay = 'tekrar'; adimlar[adimlar.length - 1].tetik = sh; } }
      if (m.secim && n >= m.secim.min) { const dg = []; for (let i = 0; i < m.secim.sandik; i++) dg.push(sec(m.secim.deger)); durum.secim = {degerler: dg}; olay = 'secim'; adimlar[adimlar.length - 1].tetik = sh; }
    }
    if (m.bonus && !bedavada) {
      const bh = {}; adimlar[0].iz.forEach((kol, c) => kol.forEach((s, r) => { if (s === m.bonus) bh[H(c, r)] = sec(m.torba); }));
      adimlar[0].degerler = bh;
      if (Object.keys(bh).length >= m.tutMin) { durum.tut = {kilit: bh, kalan: 3}; olay = 'tut'; adimlar[0].tetik = Object.keys(bh).map(h => h.split(',').map(Number)); }
    }
    if (m.bedava && m.bedava.yapiskan && bedavada) {
      sonIz.forEach((kol, c) => kol.forEach((s, r) => { if (s === m.wild) durum.yapiskan[H(c, r)] = 1; }));
    }
    if (bedavada) { durum.bedava--; durum.bedavaKaz = (durum.bedavaKaz || 0) + top; if (durum.bedava <= 0) { olay = olay || 'bedavaBitti'; durum.sonBedavaKaz = durum.bedavaKaz; delete durum.bedava; delete durum.bedavaTop; delete durum.yapiskan; } }
    return {adimlar, kazanc: top, durum, olay};
  }
  // seçme bonusu: oyuncunun açtığı ilk 3 sandığın değeri
  function secimOde(m, bahis, durum, acilan) {
    const d = acilan.slice(0, m.secim.ac).reduce((a, i) => a + durum.secim.degerler[i], 0);
    return d * m.k * bahis;
  }
  // simülasyon: tüm bonuslar dahil ortalama geri ödeme
  function simule(m, n) {
    let top = 0, isabet = 0, enb = 0, bonusSay = 0;
    for (let i = 0; i < n; i++) {
      let d = {}, ks = 0;
      let s = cevir(m, 1, d); ks += s.kazanc; d = s.durum;
      let koruma = 0;
      while ((d.bedava || d.tut || d.secim) && koruma++ < 400) {
        if (d.secim) { ks += secimOde(m, 1, d, [0, 1, 2]); delete d.secim; bonusSay++; continue; }
        if (koruma === 1) bonusSay++;
        s = cevir(m, 1, d); ks += s.kazanc; d = s.durum;
      }
      top += ks; if (ks > 0) isabet++; if (ks > enb) enb = ks;
    }
    return {rtp: top / n, isabet: isabet / n, enb, bonus: bonusSay / n};
  }
  const SlotMotor = {MAKINE, cevir, secimOde, simule, degerlendir, rngAyarla: f => { RNG = f; }, H};
  if (typeof module !== 'undefined' && module.exports) module.exports = SlotMotor; else kok.SlotMotor = SlotMotor;
})(typeof window !== 'undefined' ? window : globalThis);
