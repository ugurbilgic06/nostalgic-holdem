/* Nostalgic Texas Hold'em — slot motoru ve 20 makine (3 nostaljik, 17 yeni nesil).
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
    {id: 'nostalji7', onizle: ['7', 'K', 'C'], ad: 'Nostalji 7', alt: 'Klasik meyve · 3 makara · 5 çizgi', sv: 1, tema: ['#7a1418', '#22030a', '#d4af37'], tip: 'cizgi', sut: 3, sat: 3, cizgi: C3x3_5, k: 0.9749,
      serit: ['KUYKRLUELCR7KRLYLFRUYCKUKULEUCKKCLR', 'ULLLCCKRU7YYKLERRUFKRUYULEKKRLKCCU', 'ECLYLUKURFKRRLLCEUK77CKRUULKRYKLUCY'], wild: 'F', kiraz2: 3,
      sem: {K: g('../s/kiraz'), L: g('../s/limon'), U: g('../s/uzum'), R: g('../s/karpuz'), C: g('../s/can'), Y: g('../s/yonca'), E: g('n7_zar'), '7': {t: '7', yedi: 1}, F: {g: 'a/s/n7_yildiz.webp', etiket: 'JOKER'}},
      o: {K: [0,0,0,10], L: [0,0,0,15], U: [0,0,0,18], R: [0,0,0,25], C: [0,0,0,40], Y: [0,0,0,60], E: [0,0,0,100], '7': [0,0,0,200], F: [0,0,0,500]}, bolen: 5,
      bilgi: 'Bir çizgide soldan sağa üç aynı sembol kazandırır. Fasulye (JOKER) her sembolün yerine geçer. Soldan ilk iki makarada kiraz da kazandırır.'},
    {id: 'altinfasulye', ad: 'Altın Fasulye', alt: 'Tut ve Çevir · 5×3 · 20 çizgi', sv: 2, tema: ['#6b4a0c', '#1e1203', '#ffd54a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20, k: 1.7979, bolen: 20,
      wild: 'W', bonus: 'B', tutMin: 6, tutOlasilik: 0.055, torba: [[1, 40], [2, 25], [3, 15], [5, 10], [10, 6], [25, 3], [50, 1]], buyukOdul: 200,
      sem: {A: g('af_balta'), K: g('af_cizme'), Q: g('af_sulama'), J: g('af_tohum'), Y: g('af_arp'), Z: g('yuzuk'), T: g('af_sato'), E: g('af_kaz'), W: {g: 'a/fy/tek.webp', etiket: 'JOKER'}, B: {g: 'a/fy/5.webp', torba: 1}},
      a: {A: 14, K: 15, Q: 16, J: 17, Y: 10, Z: 8, T: 6, E: 4, W: 2.2, B: 13.67},
      o: {J: [0,0,0,5,15,50], Q: [0,0,0,5,15,50], K: [0,0,0,8,20,75], A: [0,0,0,8,20,75], Y: [0,0,0,12,40,120], Z: [0,0,0,15,50,150], T: [0,0,0,25,80,250], E: [0,0,0,40,150,500], W: [0,0,0,50,200,1000]},
      bilgi: 'Fasulye torbaları tek tek ödemez. 6 ya da daha fazla torba gelirse Tut ve Çevir bonusu başlar: torbalar kilitlenir, 3 tekrar çevirme hakkın olur; her yeni torba hakkı 3\'e tamamlar. Bonus bitince torbalardaki tüm değerler ödenir; 15 hücrenin hepsi dolarsa büyük ödül de eklenir.'},
    {id: 'istanbul', ad: 'İstanbul Nostaljisi', alt: 'Çarpanlı nazar · 5×3 · 25 çizgi', sv: 3, tema: ['#0f4c75', '#071b2b', '#e8c85a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_25, k: 1.2192, bolen: 25,
      wild: 'W', wildCarpan: [[2, 70], [3, 30]], scatter: null,
      sem: {L: g('lale'), C: g('cay'), S: g('simit'), K: g('kedi'), V: g('vapur'), T: g('tramvay'), H: g('kahve'), W: {g: 'a/s/nazar.webp', etiket: 'NAZAR'}},
      a: {S: 22, H: 20, C: 18, L: 14, K: 11, T: 8, V: 6, W: 2.6},
      wildMakara: [0, 1, 1, 1, 0],
      o: {S: [0,0,0,5,15,40], H: [0,0,0,6,18,50], C: [0,0,0,8,25,70], L: [0,0,0,12,35,100], K: [0,0,0,18,60,180], T: [0,0,0,25,90,300], V: [0,0,0,40,150,600]},
      bilgi: 'Nazar boncuğu (joker) yalnızca orta üç makarada çıkar ve her sembolün yerine geçer. Her nazar kazancı ×2 ya da ×3 katlar; bir çizgide birden fazla nazar varsa çarpanlar çarpılır.'},
    {id: 'uzay', ad: 'Uzay Yolu', alt: 'Genişleyen yıldız · iki yönlü 10 çizgi', sv: 4, tema: ['#2b1a5e', '#06031a', '#9ad7ff'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20.slice(0, 10), ikiYon: 1, k: 0.5561, bolen: 10,
      wild: 'W', genisle: 1, wildMakara: [0, 1, 1, 1, 0],
      sem: {R: g('roket'), P: g('gezegen'), U: g('uzayli'), F: g('ufo'), K: g('kuyruklu'), H: g('hilal'), G: g('gunes'), W: {g: 'a/s/parlakyildiz.webp', etiket: 'YILDIZ'}},
      a: {H: 22, G: 20, K: 18, F: 14, U: 11, P: 8, R: 6, W: 1.5},
      o: {H: [0,0,0,5,10,25], G: [0,0,0,6,12,30], K: [0,0,0,8,16,40], F: [0,0,0,10,25,60], U: [0,0,0,15,40,100], P: [0,0,0,25,60,200], R: [0,0,0,50,120,250]},
      bilgi: 'Yıldız (joker) yalnızca 2, 3 ve 4. makarada çıkar. Gelince tüm makarayı kaplar, yerinde kalır ve diğer makaralar bir kez daha döner; yeni yıldız gelirse tekrar (en çok 3 kez). Çizgiler soldan sağa ve sağdan sola öder.'},
    {id: 'safari', ad: 'Safari', alt: '243 yol · ×3 bedava çevirme', sv: 5, tema: ['#8a5a12', '#2a1a05', '#ffcf6b'], tip: 'yol', sut: 5, sat: 3, k: 7.4006, bolen: 25,
      scatter: 'S', bedava: {min: 3, adet: 8, carpan: 3, tekrar: 1},
      sem: {L: g('aslan'), E: g('fil'), Z: g('zurafa'), B: g('zebra'), M: g('maymun'), G: g('gergedan'), A: g('sf_akasya'), K: g('sf_davul'), Q: g('sf_durbun'), J: g('sf_sapka'), S: {g: 'a/s/gundogumu.webp', etiket: 'BEDAVA'}},
      a: {J: 16, Q: 16, K: 14, A: 14, M: 10, B: 9, Z: 8, G: 7, E: 6, L: 4, S: 2.91},
      o: {J: [0,0,0,2,5,10], Q: [0,0,0,2,5,10], K: [0,0,0,3,6,12], A: [0,0,0,3,6,12], M: [0,0,0,4,10,25], B: [0,0,0,5,12,30], Z: [0,0,0,6,15,40], G: [0,0,0,8,20,50], E: [0,0,0,10,30,80], L: [0,0,0,15,50,150], S: [0,0,0,2,10,50]},
      bilgi: 'Çizgi yok: soldan başlayarak art arda makaralarda aynı sembol varsa kazanırsın; her olası birleşim ayrı ödenir (243 yol). 3 ya da daha fazla gün doğumu 8 bedava çevirme verir; bedava çevirmelerde tüm kazançlar ×3. Bedavada yeniden 3 gün doğumu +8 çevirme.'},
    {id: 'seker', ad: 'Şeker Diyarı', alt: 'Her yerde öder · patlayan şekerler', sv: 6, tema: ['#c2185b', '#3d0820', '#ffb3d9'], tip: 'heryer', sut: 6, sat: 5, k: 1.941, bolen: 1, dusme: 1,
      scatter: 'S', bedava: {min: 4, adet: 10, tekrar: 3, tekrarAdet: 5}, bomba: 'X', bombaDeger: [[2, 40], [3, 25], [5, 15], [10, 10], [25, 6], [50, 3], [100, 1]], bombaAgirlik: 1.4,
      sem: {D: g('donut'), K: g('kek'), I: g('dondurma'), R: g('kurabiye'), C: g('cikolata'), P: g('pasta'), M: g('karpuz2'), Y: g('seker'), S: {g: 'a/s/lolipop.webp', etiket: 'BEDAVA'}, X: {g: 'a/s/bomba.webp', bomba: 1}},
      a: {D: 18, K: 17, I: 16, R: 15, C: 13, P: 11, M: 9, Y: 7, S: 2.17},
      o: {D: [0.25, 0.75, 2], K: [0.4, 0.9, 4], I: [0.5, 1, 5], R: [0.8, 1.2, 8], C: [1, 1.5, 10], P: [1.5, 2, 12], M: [2, 5, 15], Y: [2.5, 10, 25], S: [0, 0, 0, 0, 3, 5, 100]},
      bilgi: 'Aynı şekerden ekranın herhangi bir yerinde 8 ya da daha fazla olursa kazanırsın (8–9, 10–11, 12+). Kazanan şekerler patlar, yenileri yukarıdan düşer ve yeni kazançlar oluşabilir. 4 ya da daha fazla lolipop 10 bedava çevirme verir. Bedava çevirmelerde bombalar düşer: bir düşme dizisi kazançla biterse ekrandaki bombaların değerleri toplanıp kazanç bu kadar katlanır.'},
    {id: 'mucevher', ad: 'Mücevher Madeni', alt: 'Kümeler · 7×7 · büyüyen çarpan', sv: 8, tema: ['#155e63', '#03191b', '#7ff0e6'], tip: 'kume', sut: 7, sat: 7, k: 4.4459, bolen: 1, dusme: 1, dusmeCarpan: [1, 2, 3, 5, 5, 8, 8, 10],
      wild: 'W',
      sem: {T: g('tas'), B: g('mavitas'), O: g('turuncutas'), R: g('kirmizikalp'), G: g('yesilkalp'), P: g('morkalp'), C: g('tac'), W: {g: 'a/s/kure.webp', etiket: 'JOKER'}},
      a: {R: 20, G: 19, P: 18, B: 15, O: 14, T: 9, C: 6, W: 1.5},
      kumeKademe: [5, 7, 9, 11, 13, 15, 20],
      o: {R: [0.1, 0.3, 0.6, 1.2, 3, 8, 25], G: [0.1, 0.3, 0.6, 1.2, 3, 8, 25], P: [0.15, 0.4, 0.8, 1.5, 4, 10, 30], B: [0.2, 0.5, 1, 2, 5, 15, 40], O: [0.25, 0.6, 1.2, 2.5, 6, 20, 50], T: [0.4, 1, 2, 4, 10, 30, 100], C: [0.8, 2, 4, 8, 20, 60, 200]},
      bilgi: 'Yatay ya da dikey olarak yan yana duran 5 ya da daha fazla aynı taş küme oluşturur ve kazanır; kristal küre (joker) her kümeye katılır. Kazanan taşlar kaybolur, yenileri düşer. Her zincirleme düşüşte çarpan büyür: ×1, ×2, ×3, ×5, ×8, ×10.'},
    {id: 'korsan', ad: 'Korsan Hazinesi', alt: 'Hazine seç · 5×4 · 40 çizgi', sv: 10, tema: ['#1d3b2a', '#06120c', '#d8b25a'], tip: 'cizgi', sut: 5, sat: 4, cizgi: C5x4_40, k: 3.131, bolen: 40,
      wild: 'W', scatter: 'S', secim: {min: 3, sandik: 9, ac: 3, deger: [[2, 30], [3, 25], [5, 20], [8, 12], [10, 8], [20, 4], [50, 1]]},
      sem: {P: g('papagan'), C: g('capa'), U: g('pusula'), K: g('kilic'), Y: g('yelkenli'), A: g('kr_parsomen'), K2: g('kr_dumen'), Q: g('kr_rom'), J: g('kr_top'), W: {g: 'a/s/harita.webp', etiket: 'JOKER'}, S: {g: 'a/s/bayrak.webp', etiket: 'HAZİNE'}},
      a: {J: 17, Q: 16, K2: 15, A: 14, K: 10, U: 9, C: 8, P: 6, Y: 5, W: 2, S: 2.1},
      o: {J: [0,0,0,4,10,25], Q: [0,0,0,4,10,25], K2: [0,0,0,5,12,30], A: [0,0,0,5,12,30], K: [0,0,0,8,20,60], U: [0,0,0,10,25,80], C: [0,0,0,12,30,100], P: [0,0,0,20,60,200], Y: [0,0,0,30,100,400], W: [0,0,0,40,150,600]},
      bilgi: 'Harita (joker) her sembolün yerine geçer. Ekranın herhangi bir yerinde 3 ya da daha fazla korsan bayrağı hazine bonusunu açar: 9 sandıktan 3\'ünü seçersin; açtığın sandıklardaki değerlerin toplamı toplam bahsinin katı olarak ödenir.'},
    {id: 'okyanus', ad: 'Derin Okyanus', alt: 'Değişen makaralar · 46.656 yol', sv: 12, tema: ['#0b4f7a', '#02121f', '#7fd3ff'], tip: 'yol', sut: 6, sat: 7, degisken: [2, 7], k: 1.7582, bolen: 20,
      wild: 'W', wildMakara: [0, 1, 1, 1, 1, 0],
      sem: {B: g('balina'), K: g('kopekbaligi'), Y: g('yunus'), A: g('ahtapot'), E: g('yengec'), L: g('balik'), D: g('denizanasi'), S: g('deniz_kabugu'), W: {g: 'a/s/dalga.webp', etiket: 'JOKER'}},
      a: {S: 20, D: 18, L: 16, E: 14, A: 11, Y: 9, K: 7, B: 5, W: 2},
      o: {S: [0,0,0,0.5,1,2,4], D: [0,0,0,0.5,1,2,4], L: [0,0,0,0.6,1.2,2.5,5], E: [0,0,0,0.8,1.5,3,6], A: [0,0,0,1,2,4,10], Y: [0,0,0,1.5,3,6,15], K: [0,0,0,2,5,10,25], B: [0,0,0,3,8,20,50]},
      bilgi: 'Her çevirmede her makaranın boyu 2 ile 7 satır arasında değişir; kazanma yolu sayısı makara boylarının çarpımıdır (en çok 46.656). Soldan başlayarak art arda makaralarda aynı sembol varsa kazanırsın. Dalga (joker) 2–5. makaralarda çıkar ve her sembolün yerine geçer.'},
    {id: 'kis', ad: 'Kış Masalı', alt: 'Yapışkan joker · 5×3 · 20 çizgi', sv: 15, tema: ['#2f6fa3', '#081a2b', '#e6f6ff'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20, k: 3.9119, bolen: 20,
      wild: 'W', scatter: 'S', bedava: {min: 3, adet: 10, yapiskan: 1, tekrar: 1}, wildMakara: [0, 1, 1, 1, 1],
      sem: {N: g('kardanadam'), H: g('hediye'), C: g('cam'), E: g('eldiven'), P: g('paten'), Z: g('can2'), A: g('ks_agac'), K: g('ks_baston'), Q: g('ks_kizak'), J: g('ks_kakao'), W: {g: 'a/s/kartanesi.webp', etiket: 'JOKER'}, S: {g: 'a/s/yildiz.webp', etiket: 'BEDAVA'}},
      a: {J: 17, Q: 16, K: 15, A: 14, Z: 10, P: 9, E: 8, C: 6, H: 5, N: 4, W: 1.6, S: 3.06},
      o: {J: [0,0,0,5,12,40], Q: [0,0,0,5,12,40], K: [0,0,0,6,15,50], A: [0,0,0,6,15,50], Z: [0,0,0,10,25,80], P: [0,0,0,12,30,100], E: [0,0,0,15,40,120], C: [0,0,0,20,60,200], H: [0,0,0,30,90,300], N: [0,0,0,50,150,500], S: [0,0,0,2,10,50]},
      bilgi: 'Kar tanesi (joker) 2–5. makaralarda çıkar ve her sembolün yerine geçer. Ekranın herhangi bir yerinde 3 ya da daha fazla yıldız 10 bedava çevirme verir; bedava çevirmelerde düşen her kar tanesi bonus bitene kadar yerinde kalır.'},
    // ---- 1.25: nostaljik makineler ----
    {id: 'meyve', bolum: 'nostalji', onizle: ['K', 'L', 'R'], ad: 'Kahvehane Meyvecisi', alt: 'Eski usul · 3 makara · tek çizgi · TUT', sv: 1, tema: ['#5a1a0c', '#1a0603', '#ffb347'], tip: 'cizgi', sut: 3, sat: 3, cizgi: [[1, 1, 1]], k: 0.9222, bolen: 1,
      serit: ['KLPUZRK7LPKUBLRPKZLUPKRLBPUKLZ', 'LKPRUZLKBPRLUK7PLZKURPLBKUPLRZ', 'PLKUBRZLPK7ULRPKZBLUPKRLUZPKLR'], kiraz1: 1, kiraz2: 3, tutOlasi: .34, tutEn: 2,
      sem: {K: g('my_cilek'), L: g('my_armut'), P: g('portakal'), U: g('my_elma'), R: g('my_seftali'), Z: g('my_cay'), B: g('my_zil'), '7': g('my_yedi')},
      o: {K: [0, 0, 0, 10], L: [0, 0, 0, 14], P: [0, 0, 0, 18], U: [0, 0, 0, 24], R: [0, 0, 0, 40], Z: [0, 0, 0, 70], B: [0, 0, 0, 120], '7': [0, 0, 0, 300]},
      bilgi: 'Eski kahvehane makineleri gibi: yalnızca ortadaki çizgi öder; üç aynı meyve kazandırır. İlk makarada tek kiraz bahsi geri verir, ilk iki makarada iki kiraz ×3 öder. Kazanmadığın bir çevirmeden sonra bazen <b>TUT</b> ışıkları yanar: en çok 2 makarayı tutarsın, diğerleri bir kez daha döner.'},
    {id: 'elmasbar', bolum: 'nostalji', onizle: ['3', '7', 'E'], ad: 'Elmas Bar', alt: 'Klasik BAR · ×2 elmas · 5 çizgi', sv: 3, tema: ['#1d2f5e', '#060a1a', '#9fd3ff'], tip: 'cizgi', sut: 3, sat: 3, cizgi: C3x3_5, k: 0.8908, bolen: 5,
      serit: ['-1-2-7-3-1-E-2-1-3-7-1-2-E-1-3-2-', '-2-1-3-E-1-7-2-3-1-2-E-1-7-3-2-1-', '-3-1-2-7-E-2-1-3-1-2-7-1-E-3-2-1-'], wild: 'E', wildCarpan: [[2, 1]], grup: {X: '123'},
      sem: {'1': {bar: 1}, '2': {bar: 2}, '3': {bar: 3}, '7': g('eb_yedi'), E: {g: 'a/s/elmas.webp', etiket: '×2'}, X: {bar: 0}, '-': {bos: 1}},
      o: {X: [0, 0, 0, 2], '1': [0, 0, 0, 5], '2': [0, 0, 0, 12], '3': [0, 0, 0, 25], '7': [0, 0, 0, 60], E: [0, 0, 0, 100]},
      bilgi: 'Klasik üç makara, beş çizgi. Üç aynı BAR ya da üç 7 kazandırır; karışık üç BAR da öder. Elmas her sembolün yerine geçer ve kazancı ×2 yapar; iki elmas ×4, üç elmas en büyük ödül. Boşluklar ödemez.'},
    // ---- 1.25: yeni nesil, biriktiren makineler ----
    {id: 'kumbara', bolum: 'yeni', biriktir: 1, onizle: ['W', 'C', 'T'], ad: 'Altın Kumbara', alt: 'Biriktiren kumbara · 5×3 · 20 çizgi', sv: 7, tema: ['#7a4a0a', '#1e1002', '#ffd54a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20, k: 3.2712, bolen: 20,
      wild: 'W', wildMakara: [0, 1, 1, 1, 1], para: 'C', paraDeger: [[.2, 40], [.5, 30], [1, 17], [2, 8], [5, 3.5], [10, 1.2], [25, .3]], kumbaraHedef: 30,
      sem: {B: g('banknot'), P: g('para_kesesi'), N: g('anahtar'), Z: g('kb_saat'), T: g('kb_kutu'), A: g('kb_cuzdan'), K: g('kb_sikke'), Q: g('kb_abakus'), J: g('kb_kilit'), W: {g: 'a/s/domuz.webp', etiket: 'JOKER'}, C: {g: 'a/s/altin_para.webp', para: 1}},
      a: {J: 17, Q: 16, K: 15, A: 14, B: 10, N: 9, P: 7, Z: 6, T: 4, W: 2.2, C: 1.6},
      o: {J: [0, 0, 0, 5, 12, 40], Q: [0, 0, 0, 5, 12, 40], K: [0, 0, 0, 6, 15, 50], A: [0, 0, 0, 6, 15, 50], B: [0, 0, 0, 10, 30, 100], N: [0, 0, 0, 12, 40, 120], P: [0, 0, 0, 15, 50, 150], Z: [0, 0, 0, 25, 80, 250], T: [0, 0, 0, 40, 150, 500], W: [0, 0, 0, 50, 200, 1000]},
      bilgi: 'Altın paralar hemen ödemez: her biri üzerindeki değerle kumbaraya düşer. Kumbara her bahis tutarı için ayrı biriktirir ve uygulamayı kapatsan da kaybolmaz. 30 para toplanınca kumbara kırılır ve içindeki her şey ödenir. Domuz (joker) 2–5. makaralarda çıkar ve her sembolün yerine geçer.'},
    {id: 'ejder', bolum: 'yeni', biriktir: 1, onizle: ['D', 'B', 'Z'], ad: 'Ejder Ateşi', alt: 'Büyüyen 4 büyük ödül · Tut ve Çevir', sv: 9, tema: ['#7a0d12', '#1c0203', '#ffcc4d'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_25, k: 2.4636, bolen: 25,
      wild: 'W', wildMakara: [0, 1, 1, 1, 1], bonus: 'B', tutMin: 6, tutOlasilik: 0.06, buyukOdul: 0,
      torba: [[1, 38], [2, 24], [3, 14], [5, 9], [8, 5], [10, 4], [15, 2], ['MINI', 2.4], ['MINOR', .7], ['MAJOR', .12]],
      jp: {MINI: [10, 0], MINOR: [25, .0025], MAJOR: [100, .006], GRAND: [1000, .012]},
      sem: {D: g('ejder'), Z: g('kirmizi_zarf'), F: g('fener'), S: g('sans_kurabiye'), H: g('havai_fisek'), A: g('ej_kulce'), K: g('ej_yelpaze'), Q: g('ej_davul'), J: g('ej_bambu'), W: {g: 'a/s/ej_kedi.webp', etiket: 'JOKER'}, B: {g: 'a/s/ates.webp', torba: 1}},
      a: {J: 17, Q: 16, K: 15, A: 14, H: 10, S: 9, F: 7, Z: 6, D: 4, W: 2.2, B: 14.37},
      o: {J: [0, 0, 0, 5, 12, 40], Q: [0, 0, 0, 5, 12, 40], K: [0, 0, 0, 6, 15, 50], A: [0, 0, 0, 6, 15, 50], H: [0, 0, 0, 10, 30, 100], S: [0, 0, 0, 12, 40, 120], F: [0, 0, 0, 15, 50, 150], Z: [0, 0, 0, 25, 80, 250], D: [0, 0, 0, 40, 150, 600], W: [0, 0, 0, 50, 200, 1000]},
      bilgi: 'Ateş topları tek tek ödemez. 6 ya da daha fazla ateş topu gelirse Tut ve Çevir başlar: toplar kilitlenir, 3 tekrar çevirme hakkın olur; her yeni top hakkı 3\'e tamamlar. Bonus bitince toplardaki değerler ödenir. Bazı toplarda MINI, MINOR ya da MAJOR büyük ödülü vardır; 15 hücrenin hepsi dolarsa GRAND kazanırsın. MINOR, MAJOR ve GRAND her çevirmede büyür ve her bahis tutarı için ayrı birikir; kazanılınca başlangıç değerine döner.'},
    {id: 'olta', bolum: 'yeni', biriktir: 1, onizle: ['W', 'F', 'S'], ad: 'Büyük Av', alt: 'Balıkları topla · seviye atlayan çarpan', sv: 11, tema: ['#0c5a73', '#021820', '#9ff0ff'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20.slice(0, 10), k: 2.4534, bolen: 10,
      wild: 'W', wildMakara: [0, 1, 1, 1, 1], scatter: 'S', bedava: {min: 3, adet: 10, tekrar: 0}, bedavaAdet: [0, 0, 0, 10, 15, 20],
      balik: 'F', balikDeger: [[2, 30], [5, 26], [10, 18], [15, 10], [20, 7], [25, 4], [50, 2.5], [100, .6], [250, .15]], toplaSeviye: [1, 2, 3, 10], toplaHedef: 4, balikBirim: .1,
      sem: {F: {g: 'a/s/balik2.webp', para: 1}, T: g('tropik_balik'), L: g('balon_balik'), Y: g('ot_istakoz'), A: g('ot_makara'), K: g('ot_sinek'), Q: g('ot_samandira'), J: g('ot_sapka'), '10': g('ot_kova'), W: {g: 'a/s/olta.webp', etiket: 'TOPLA'}, S: {g: 'a/s/surat_tekne.webp', etiket: 'BEDAVA'}},
      a: {'10': 16, J: 15, Q: 14, K: 13, A: 12, Y: 9, L: 8, T: 7, F: 8, W: 1.6, S: 2.97},
      aBedava: {'10': 14, J: 13, Q: 12, K: 11, A: 10, Y: 8, L: 7, T: 6, F: 13, W: 3.1, S: 1.6},
      o: {'10': [0, 0, 0, 5, 10, 25], J: [0, 0, 0, 5, 10, 25], Q: [0, 0, 0, 6, 12, 30], K: [0, 0, 0, 6, 12, 30], A: [0, 0, 0, 8, 15, 40], Y: [0, 0, 0, 10, 25, 80], L: [0, 0, 0, 12, 30, 100], T: [0, 0, 0, 15, 50, 150], F: [0, 0, 0, 8, 20, 60], W: [0, 0, 0, 20, 100, 400], S: [0, 0, 0, 2, 20, 200]},
      bilgi: '3, 4 ya da 5 tekne 10, 15 ya da 20 bedava çevirme verir. Bedava çevirmelerde balıkların üzerinde para değeri vardır; olta (joker) gelince ekrandaki bütün balıkların değerini toplar, birden fazla olta varsa her biri ayrı toplar. Toplanan her 4 olta +10 bedava çevirme verir ve toplama çarpanını büyütür: ×2, ×3, ×10. Olta 2–5. makaralarda çıkar ve her sembolün yerine geçer.'},
    // ---- 1.37: yeni nesil dört makine ----
    {id: 'olimpos', bolum: 'yeni', onizle: ['Y', 'X', 'S'], ad: 'Olimpos Şimşeği', alt: 'Her yerde öder · 6×5 · çarpan küreleri', sv: 6, tema: ['#3b2a8c', '#0b0624', '#ffd76a'], tip: 'heryer', sut: 6, sat: 5, k: 1.7992, bolen: 1, dusme: 1,
      scatter: 'S', bedava: {min: 4, adet: 15, tekrar: 3, tekrarAdet: 5}, bomba: 'X', bombaAd: 'ÇARPAN KÜRELERİ', bombaHer: .45, bombaAgirlik: 1.8,
      bombaDeger: [[2, 35], [3, 25], [4, 12], [5, 10], [8, 6], [10, 5], [15, 3], [25, 2], [50, 1], [100, .3]],
      sem: {Y: g('ol_simsek'), L: g('ol_defne'), M: g('ol_amfora'), H: g('ol_migfer'), R: g('ol_lir'), K: g('ol_kupa'), '1': g('ol_yakut'), '2': g('ol_zumrut'), '3': g('ol_ametist'), S: {g: 'a/s/ol_tapinak.webp', etiket: 'BEDAVA'}, X: {g: 'a/s/ol_kure.webp', bomba: 1}},
      a: {'3': 18, '2': 17, '1': 16, K: 15, R: 13, M: 11, L: 9, H: 7, Y: 5, S: 2.34},
      o: {'3': [0.25, 0.75, 2], '2': [0.4, 0.9, 4], '1': [0.5, 1, 5], K: [0.8, 1.2, 8], R: [1, 1.5, 10], M: [1.5, 2, 12], L: [2, 5, 15], H: [2.5, 10, 25], Y: [5, 15, 50], S: [0, 0, 0, 0, 3, 5, 100]},
      bilgi: 'Aynı sembolden ekranın herhangi bir yerinde 8 ya da daha fazla olursa kazanırsın (8–9, 10–11, 12+). Kazananlar patlar, yenileri yukarıdan düşer. Mor çarpan küreleri her çevirmede düşebilir: bir düşme dizisi kazançla biterse ekrandaki kürelerin değerleri toplanır ve kazanç bu kadar katlanır. 4 ya da daha fazla tapınak 15 bedava çevirme verir; bedavada küreler çok daha sık düşer, 3 tapınak +5 çevirme.'},
    {id: 'altinas', bolum: 'yeni', onizle: ['a', 'W', 'P'], ad: 'Altın As', alt: '1.024 yol · altın kartlar · büyüyen kombo', sv: 2, tema: ['#0f5132', '#03140c', '#ffd54a'], tip: 'yol', sut: 5, sat: 4, k: 0.558, bolen: 20, dusme: 1,
      dusmeCarpan: [1, 2, 3, 5], dusmeCarpanB: [2, 4, 6, 10], wild: 'W', altin: {a: 'A', k: 'K', q: 'Q', j: 'J'}, altinMakara: [0, 1, 1, 1, 0],
      scatter: 'S', bedava: {min: 3, adet: 10, tekrar: 1},
      sem: {'10': harf('10'), J: harf('J'), Q: harf('Q'), K: harf('K'), A: harf('A'), a: {t: 'A', altin: 1}, k: {t: 'K', altin: 1}, q: {t: 'Q', altin: 1}, j: {t: 'J', altin: 1},
        C: g('as_sinek'), D: g('as_karo'), H: g('as_kupa'), P: g('as_maca'), W: {g: 'a/s/as_joker.webp', etiket: 'JOKER'}, S: {g: 'a/s/as_fis.webp', etiket: 'BEDAVA'}},
      a: {'10': 16, J: 15, Q: 14, K: 13, A: 12, C: 9, D: 8, H: 7, P: 6, a: 1.6, k: 1.8, q: 2, j: 2, S: 2.2},
      o: {'10': [0, 0, 0, 2, 4, 8], J: [0, 0, 0, 2, 4, 8], Q: [0, 0, 0, 2, 5, 10], K: [0, 0, 0, 3, 6, 12], A: [0, 0, 0, 3, 8, 15], C: [0, 0, 0, 4, 10, 25], D: [0, 0, 0, 5, 12, 30], H: [0, 0, 0, 6, 15, 40], P: [0, 0, 0, 8, 25, 60], S: [0, 0, 0, 2, 10, 50]},
      bilgi: 'Çizgi yok: soldan başlayarak art arda makaralarda aynı sembol varsa kazanırsın (4 satır, 1.024 yol). Kazanan kartlar patlar, yenileri düşer; her düşüşte kombo çarpanı büyür: ×1, ×2, ×3, ×5. 2–4. makaralardaki altın kenarlı kartlar kazanınca patlamaz, JOKER\'e döner. 3 ya da daha fazla altın fiş 10 bedava çevirme verir; bedavada kombo ×2, ×4, ×6, ×10 diye büyür.'},
    {id: 'parayagmuru', bolum: 'yeni', biriktir: 1, onizle: ['B', 'G', 'V'], ad: 'Para Yağmuru', alt: 'Tut ve Çevir · 4 büyük ödül · 25 çizgi', sv: 8, tema: ['#14532d', '#04150b', '#ffd54a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_25, k: 2.5462, bolen: 25,
      wild: 'W', wildMakara: [0, 1, 1, 1, 1], bonus: 'B', bonusAd: 'para', tutMin: 6, tutOlasilik: 0.06, buyukOdul: 0,
      torba: [[1, 38], [2, 24], [3, 14], [5, 9], [8, 5], [10, 4], [15, 2], ['MINI', 2.4], ['MINOR', .7], ['MAJOR', .12]],
      jp: {MINI: [10, 0], MINOR: [25, .0025], MAJOR: [100, .006], GRAND: [1000, .012]},
      sem: {G: g('py_kulce'), V: g('py_kasa'), N: g('py_deste'), U: g('py_nal'), E: g('py_agac'), A: g('py_anahtar'), K: g('py_canta'), Q: g('py_kart'), J: g('py_cek'), W: {g: 'a/s/py_sandik.webp', etiket: 'JOKER'}, B: {g: 'a/s/py_para.webp', torba: 1}},
      a: {J: 17, Q: 16, K: 15, A: 14, U: 10, E: 9, N: 7, V: 6, G: 4, W: 2.2, B: 14.37},
      o: {J: [0, 0, 0, 5, 12, 40], Q: [0, 0, 0, 5, 12, 40], K: [0, 0, 0, 6, 15, 50], A: [0, 0, 0, 6, 15, 50], U: [0, 0, 0, 10, 30, 100], E: [0, 0, 0, 12, 40, 120], N: [0, 0, 0, 15, 50, 150], V: [0, 0, 0, 25, 80, 250], G: [0, 0, 0, 40, 150, 600], W: [0, 0, 0, 50, 200, 1000]},
      bilgi: 'Altın paralar tek tek ödemez. 6 ya da daha fazla para gelirse Tut ve Çevir başlar: paralar kilitlenir, 3 tekrar çevirme hakkın olur; her yeni para hakkı 3\'e tamamlar. Bonus bitince paralardaki değerler ödenir. Bazı paralarda MINI, MINOR ya da MAJOR vardır; 15 hücrenin hepsi dolarsa GRAND kazanırsın. MINOR, MAJOR ve GRAND her çevirmede büyür ve her bahis tutarı için ayrı birikir. Hazine sandığı (joker) 2–5. makaralarda çıkar.'},
    {id: 'firavun', bolum: 'yeni', onizle: ['X', 'M', 'N'], ad: 'Firavunun Kitabı', alt: 'Büyüyen özel sembol · 10 çizgi', sv: 4, tema: ['#7a5410', '#1a1003', '#ffe08a'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20.slice(0, 10), k: 1.7018, bolen: 10,
      wild: 'X', scatter: 'X', bedava: {min: 3, adet: 10, tekrar: 1},
      ozel: [['M', 1], ['N', 1.5], ['B', 2], ['H', 2.5], ['G', 2.5], ['A', 3], ['K', 3], ['Q', 3], ['J', 3], ['10', 3]],
      sem: {M: g('fr_maske'), N: g('fr_anubis'), B: g('fr_bocek'), H: g('fr_ankh'), G: g('fr_goz'), A: g('fr_piramit'), K: g('fr_sfenks'), Q: g('fr_obelisk'), J: g('fr_papirus'), '10': g('fr_lotus'), X: {g: 'a/s/fr_kitap.webp', etiket: 'KİTAP'}},
      a: {'10': 16, J: 15, Q: 14, K: 13, A: 12, G: 9, H: 9, B: 7, N: 5, M: 3.5, X: 2.99},
      o: {M: [0, 0, 5, 40, 150, 500], N: [0, 0, 3, 30, 100, 300], B: [0, 0, 0, 20, 60, 200], H: [0, 0, 0, 15, 40, 150], G: [0, 0, 0, 15, 40, 150], A: [0, 0, 0, 5, 20, 100], K: [0, 0, 0, 5, 20, 100], Q: [0, 0, 0, 5, 15, 80], J: [0, 0, 0, 5, 15, 80], '10': [0, 0, 0, 5, 15, 80], X: [0, 0, 0, 2, 20, 200]},
      bilgi: 'Kitap hem joker hem bedava sembolüdür: çizgide her sembolün yerine geçer, ekranın herhangi bir yerinde 3 ya da daha fazla kitap toplam bahsin katını öder ve 10 bedava çevirme verir. Bedava çevirmeler başlarken bir özel sembol seçilir. Özel sembol yeterince makarada çıkarsa makaralarını baştan aşağı kaplar ve yan yana olmasa bile 10 çizginin hepsinde öder. Bedavada yeniden 3 kitap +10 çevirme.'},
    {id: 'atesli7', bolum: 'yeni', biriktir: 1, onizle: ['R', 'W', 'B'], ad: 'Ateşli 7', alt: 'Kaplayan ateş jokeri · Tut ve Çevir · 4 büyük ödül', sv: 7, tema: ['#8a1208', '#1a0302', '#ffb347'], tip: 'cizgi', sut: 5, sat: 3, cizgi: C5x3_20, k: 0.8325, bolen: 20,
      wild: 'W', genisle: 1, wildMakara: [0, 1, 1, 1, 0], bonus: 'B', tutMin: 6, tutOlasilik: 0.06, buyukOdul: 0,
      torba: [[1, 38], [2, 24], [3, 14], [5, 9], [8, 5], [10, 4], [15, 2], ['MINI', 2.4], ['MINOR', .7], ['MAJOR', .12]],
      jp: {MINI: [10, 0], MINOR: [25, .0025], MAJOR: [100, .006], GRAND: [1000, .012]},
      sem: {R: g('a7_kirmizi'), M: g('a7_mavi'), G: g('a7_altin'), '3': g('a7_bar3'), '2': g('a7_bar2'), '1': g('a7_bar1'), Z: g('a7_zil'), W: {g: 'a/s/a7_joker.webp', etiket: 'JOKER'}, B: {g: 'a/s/a7_ates.webp', torba: 1}},
      a: {Z: 17, '1': 16, '2': 14, '3': 12, G: 9, M: 7, R: 4, W: 1.6, B: 11.72},
      o: {Z: [0, 0, 0, 5, 12, 40], '1': [0, 0, 0, 5, 12, 40], '2': [0, 0, 0, 6, 15, 50], '3': [0, 0, 0, 10, 30, 100], G: [0, 0, 0, 15, 50, 150], M: [0, 0, 0, 25, 80, 250], R: [0, 0, 0, 40, 150, 600]},
      bilgi: 'Ateş jokeri yalnızca 2, 3 ve 4. makarada çıkar; gelince bütün makarayı kaplar, yerinde kalır ve diğer makaralar bir kez daha döner (yeni joker gelirse tekrar, en çok 3 kez). Ateş topları tek tek ödemez: 6 ya da daha fazla ateş topu gelirse Tut ve Çevir başlar, toplar kilitlenir, 3 tekrar çevirme hakkın olur ve her yeni top hakkı 3\'e tamamlar. Bazı toplarda MINI, MINOR ya da MAJOR vardır; 15 hücrenin hepsi dolarsa GRAND kazanırsın. MINOR, MAJOR ve GRAND her çevirmede büyür ve her bahis tutarı için ayrı birikir.'},
  ];
  // Nostalji 7'nin eski yolları düzelt
  MAKINE[0].sem = {K: g('kiraz'), L: g('limon'), U: g('uzum'), R: g('karpuz'), C: g('can'), Y: g('yonca'), E: g('n7_zar'), '7': {t: '7', yedi: 1}, F: {g: 'a/s/n7_yildiz.webp', etiket: 'JOKER'}};

  // ---------- yardımcılar ----------
  function hazirla(m) {
    if (m._l) return;
    const liste = a => { const L = []; for (let c = 0; c < m.sut; c++) {
      if (m.serit) { L.push(null); continue; }
      const l = [];
      for (const s in a) {
        if (s === m.wild && m.wildMakara && !m.wildMakara[c]) continue;
        if (s === m.bomba) continue;
        if (m.altin && m.altin[s] && m.altinMakara && !m.altinMakara[c]) continue;
        l.push([s, a[s]]);
      }
      L.push(l);
    } return L; };
    m._l = liste(m.a);
    m._lB = m.aBedava ? liste(m.aBedava) : m._l;
  }
  function sembolCek(m, c, durum) {
    if (m.bomba && durum && (durum.bedava || m.bombaHer) && r01() < (durum.bedava ? m.bombaAgirlik : m.bombaHer) / 100) return m.bomba;
    return sec(durum && durum.bedava ? m._lB[c] : m._l[c]);
  }
  function izgaraUret(m, durum) {
    const iz = [], boy = [];
    for (let c = 0; c < m.sut; c++) {
      if (m.serit) {
        const s = m.serit[c], tut = durum && durum.tutulan && durum.tutulan[c] && durum.konum;
        const d = tut ? durum.konum[c] : tam(s.length);
        if (durum) { durum.konum = durum.konum || []; durum.konum[c] = d; }
        iz.push([0, 1, 2].map(k => s[(d + k) % s.length])); continue;
      }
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
        if (t === m.scatter) d = 0;
        if (m.wild && m.wild !== m.scatter && w0 >= 3 && deger(m, m.wild, w0) > d) { d = deger(m, m.wild, w0); kullan = w0; t = m.wild; }
        if (m.kiraz2 && !d && sm[0] !== undefined) { const a = sm[0], b = sm[1]; if ('KF'.includes(a) && 'KF'.includes(b) && (a === 'K' || b === 'K')) { d = m.kiraz2; kullan = 2; } }
        if (m.kiraz1 && !d && sm[0] === 'K') { d = m.kiraz1; kullan = 1; }
        if (m.grup && !d) for (const gk in m.grup) {
          let gn = 0; for (const x of sm) { if (x === m.wild || m.grup[gk].includes(x)) gn++; else break; }
          if (gn && sm.slice(0, gn).some(x => x !== m.wild)) { const gd = deger(m, gk, gn); if (gd) { d = gd; kullan = gn; t = gk; break; } }
        }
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
        const say = iz[c].reduce((a, x, r) => { if (x === s || x === m.wild || (m.altin && m.altin[x] === s)) { hc.push([c, r]); return a + 1; } return a; }, 0);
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
    const k = m.k * bahis / (m.bolen || 1), bk = String(bahis);
    const jpAl = kod => { durum.jp = durum.jp || {}; const j = durum.jp[bk] = durum.jp[bk] || jpTohum(m); const v = j[kod]; j[kod] = m.jp[kod][0]; return v; };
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
        let d = 0, jpK = 0; const jpL = [];
        for (const x of Object.values(T.kilit)) { if (typeof x === 'number') d += x; else { const j = jpAl(x); jpK += j; jpL.push([x, j * bahis]); } }
        if (dolu && m.jp) { const j = jpAl('GRAND'); jpK += j; jpL.push(['GRAND', j * bahis]); } else if (dolu) d += m.buyukOdul;
        const kz = d * m.k * bahis + jpK * bahis; top += kz;
        adim.son = {d: kz, dolu, jp: jpL};
        delete durum.tut; olay = 'tutBitti';
      }
      return {adimlar, kazanc: top, durum, olay};
    }
    const bedavada = durum.bedava > 0;
    // büyüyen büyük ödüller: her ücretli çevirmede biraz büyür (her bahis tutarı için ayrı)
    if (m.jp && !bedavada) { durum.jp = durum.jp || {}; const j = durum.jp[bk] = durum.jp[bk] || jpTohum(m); for (const a in m.jp) j[a] = Math.round((j[a] + m.jp[a][1]) * 1e4) / 1e4; }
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
        const dc = bedavada && m.dusmeCarpanB ? m.dusmeCarpanB : m.dusmeCarpan;
        const x = dc ? dc[Math.min(zincir, dc.length - 1)] : 1;
        const d = kz.reduce((a, q) => a + q.d, 0) * k * x;
        adimlar.push({iz: kopya(iz), tip: zincir ? 'dus' : 'cevir', kaz: kz.map(q => ({h: q.h, d: q.d * k * x})), d, x, bomba: bombalar ? Object.assign({}, bombalar) : null});
        seriTop += d;
        if (!kz.length) break;
        const tum = []; const gor = new Set(); kz.forEach(q => q.h.forEach(([c, r]) => { if (!gor.has(H(c, r))) { gor.add(H(c, r)); tum.push([c, r]); } }));
        let silinecek = tum;
        if (m.altin) { const don = []; silinecek = tum.filter(([c, r]) => { if (m.altin[iz[c][r]]) { don.push([c, r]); return false; } return true; }); iz = kopya(iz); don.forEach(([c, r]) => { iz[c][r] = m.wild; }); if (don.length) adimlar[adimlar.length - 1].donen = don; }
        iz = dusur(m, iz, silinecek, durum, bombalar); zincir++;
      }
      // bombalar (bedava çevirmede)
      if (bombalar && (bedavada || m.bombaHer) && seriTop > 0) {
        const bt = Object.values(bombalar).reduce((a, b) => a + b, 0);
        if (bt > 0) { const ek = seriTop * (bt - 1); adimlar.push({iz: kopya(iz), tip: 'bomba', kaz: [], d: ek, bomba: Object.assign({}, bombalar), bt}); seriTop += ek; }
      }
      top += seriTop;
    } else {
      const kz = degerlendir(m, iz, carp);
      const d = kz.reduce((a, x) => a + x.d, 0) * k * xBedava;
      adimlar.push({iz: kopya(iz), tip: 'cevir', kaz: kz.map(x => ({h: x.h, d: x.d * k * xBedava, cz: x.cz, x: x.x})), d, carp, xBedava});
      top += d;
      if (m.ozel && bedavada && durum.ozel) {
        const oz = durum.ozel, sut = []; iz.forEach((kol, c) => { if (kol.includes(oz)) sut.push(c); });
        const od = deger(m, oz, sut.length);
        if (od) {
          const izG = iz.map((kol, c) => sut.includes(c) ? kol.map(() => oz) : kol.slice());
          const dd = od * m.cizgi.length * k; top += dd;
          adimlar.push({iz: izG, tip: 'ozel', genis: sut, ozel: oz, kaz: [{h: sut.flatMap(c => izG[c].map((_, r) => [c, r])), d: dd}], d: dd});
        }
      }
    }
    const sonIz = adimlar[adimlar.length - 1].iz, sonA = adimlar[adimlar.length - 1];
    // altın para → kumbara (her bahis tutarı için ayrı ve kalıcı)
    if (m.para) {
      const pm = {}; let pn = 0, pt = 0;
      sonIz.forEach((kol, c) => kol.forEach((x, r) => { if (x === m.para) { const v = sec(m.paraDeger); pm[H(c, r)] = v; pn++; pt += v; } }));
      sonA.para = pm;
      durum.kb = durum.kb || {}; const kb = durum.kb[bk] = durum.kb[bk] || {n: 0, t: 0};
      kb.n += pn; kb.t = Math.round((kb.t + pt) * 100) / 100;
      sonA.kumbara = {n: Math.min(kb.n, m.kumbaraHedef), t: kb.t, yeni: pn};
      if (kb.n >= m.kumbaraHedef) { const kz = kb.t * bahis; top += kz; sonA.kumbaraKir = kz; durum.kb[bk] = {n: 0, t: 0}; olay = 'kumbara'; }
    }
    // balık toplama: bedava çevirmede olta ekrandaki balıkların değerini toplar
    if (m.balik && bedavada) {
      const pm = {}; let bt = 0, w = 0;
      sonIz.forEach((kol, c) => kol.forEach((x, r) => { if (x === m.balik) { const v = sec(m.balikDeger); pm[H(c, r)] = v; bt += v; } if (x === m.wild) w++; }));
      sonA.para = pm;
      const ol = durum.olta = durum.olta || {n: 0, sev: 0};
      if (w && bt) { const kz = bt * w * m.toplaSeviye[ol.sev] * bahis * m.balikBirim; top += kz; sonA.d += kz; sonA.topla = {w, bt, x: m.toplaSeviye[ol.sev], d: kz}; }
      if (w) {
        ol.n += w;
        while (ol.sev < m.toplaSeviye.length - 1 && ol.n >= (ol.sev + 1) * m.toplaHedef) { ol.sev++; durum.bedava += 10; durum.bedavaTop += 10; sonA.seviye = ol.sev; olay = 'seviye'; }
      }
      sonA.olta = {n: ol.n, sev: ol.sev};
    }
    // dağınık sembol (scatter) ödemesi ve bonuslar
    if (m.scatter) {
      const ilkIz = adimlar[0].iz; const n = sayi(m.dusme ? sonIz : ilkIz, m.scatter);
      const sd = deger(m, m.scatter, n) * m.k * bahis * xBedava;
      const sh = []; (m.dusme ? sonIz : ilkIz).forEach((kol, c) => kol.forEach((s, r) => { if (s === m.scatter) sh.push([c, r]); }));
      if (sd > 0) { top += sd; adimlar[adimlar.length - 1].kaz.push({h: sh, d: sd, sc: 1}); adimlar[adimlar.length - 1].d += sd; }
      if (m.bedava && !bedavada && n >= m.bedava.min) { const ad = m.bedavaAdet ? m.bedavaAdet[Math.min(n, m.bedavaAdet.length - 1)] : m.bedava.adet; durum.bedava = ad; durum.bedavaTop = ad; if (m.balik) durum.olta = {n: 0, sev: 0}; durum.bedavaKaz = 0; if (m.bedava.yapiskan) durum.yapiskan = {}; if (m.ozel) durum.ozel = sec(m.ozel); olay = 'bedava'; adimlar[adimlar.length - 1].tetik = sh; }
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
    if (bedavada) { durum.bedava--; durum.bedavaKaz = (durum.bedavaKaz || 0) + top; if (durum.bedava <= 0) { olay = olay || 'bedavaBitti'; durum.sonBedavaKaz = durum.bedavaKaz; delete durum.bedava; delete durum.bedavaTop; delete durum.yapiskan; delete durum.olta; delete durum.ozel; } }
    // eski usul TUT: kazanmayan çevirmeden sonra bazen yanar, sıradaki çevirmede makara tutulabilir
    if (m.tutOlasi) {
      const tutuldu = durum.tutulan && durum.tutulan.some(Boolean); delete durum.tutulan;
      if (!tutuldu && top === 0 && r01() < m.tutOlasi) { durum.tutTeklif = 1; olay = olay || 'tutTeklif'; } else delete durum.tutTeklif;
    }
    return {adimlar, kazanc: top, durum, olay};
  }
  function jpTohum(m) { const j = {}; for (const a in m.jp) j[a] = m.jp[a][0]; return j; }
  // TUT için basit oyuncu stratejisi (simülasyon ve oto çevirme): ortadaki çift/üçlüyü, yoksa 7 ya da BAR'ı tut
  function tutOner(m, iz) {
    const orta = iz.map(k => k[1]), say = {}; orta.forEach(x => { say[x] = (say[x] || 0) + 1; });
    const deg = x => (m.o[x] ? m.o[x][3] : 0);
    let en = null; for (const x in say) if (say[x] >= 2 && (!en || deg(x) > deg(en))) en = x;
    if (en) { let n = 0; return orta.map(x => x === en && n++ < m.tutEn); }
    const tek = orta.map(x => x === '7' || x === 'B'); let n = 0; return tek.map(b => b && n++ < 1);
  }
  // seçme bonusu: oyuncunun açtığı ilk 3 sandığın değeri
  function secimOde(m, bahis, durum, acilan) {
    const d = acilan.slice(0, m.secim.ac).reduce((a, i) => a + durum.secim.degerler[i], 0);
    return d * m.k * bahis;
  }
  // simülasyon: tüm bonuslar dahil ortalama geri ödeme
  function simule(m, n) {
    let top = 0, isabet = 0, enb = 0, bonusSay = 0, kal = {};
    for (let i = 0; i < n; i++) {
      let d = Object.assign({}, kal), ks = 0;
      let s = cevir(m, 1, d); ks += s.kazanc; d = s.durum;
      let koruma = 0;
      while ((d.bedava || d.tut || d.secim) && koruma++ < 400) {
        if (d.secim) { ks += secimOde(m, 1, d, [0, 1, 2]); delete d.secim; bonusSay++; continue; }
        if (koruma === 1) bonusSay++;
        s = cevir(m, 1, d); ks += s.kazanc; d = s.durum;
      }
      top += ks; if (ks > 0) isabet++; if (ks > enb) enb = ks;
      kal = {kb: d.kb, jp: d.jp, konum: d.konum};
      if (d.tutTeklif) { kal.tutulan = tutOner(m, s.adimlar[s.adimlar.length - 1].iz); }
    }
    return {rtp: top / n, isabet: isabet / n, enb, bonus: bonusSay / n};
  }
  const SlotMotor = {MAKINE, cevir, secimOde, simule, degerlendir, tutOner, jpTohum, rngAyarla: f => { RNG = f; }, H};
  if (typeof module !== 'undefined' && module.exports) module.exports = SlotMotor; else kok.SlotMotor = SlotMotor;
})(typeof window !== 'undefined' ? window : globalThis);
