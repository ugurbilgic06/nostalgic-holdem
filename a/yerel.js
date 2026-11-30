/* Nostalgic Texas Hold'em — tarayıcı içi masa motoru.
 * Motor.java + Sunucu.java'nın birebir JavaScript karşılığı. iOS (WKWebView) ve PWA sürümünde
 * yerel Java köprüsü yokken masayı aynı cihazda çalıştırır; sayfa aynı /api uçlarını çağırır.
 * Android'de yerel köprü (window.Kopru) zaten var olduğundan bu dosya hiçbir şey yapmaz. */
(function (G) {
  'use strict';
  const KOLTUK_MAX = 9, RAKE_YUZDE = 5, RAKE_TAVAN_BB = 3, SNG_KASA_YUZDE = 10;
  const ZAMAN = {INSAN_NORMAL: 15000, INSAN_HIZLI: 8000, KOSU_ARA: 1600, KART_ARA: 140, DAGITIM_ARA: 500,
    TOPLAMA_ARA: 800, FLOP_ARA: 1200, SOKAK_ARA: 800, EL_ARASI_GOSTER: 5500, EL_ARASI_KISA: 3500, KOPMA: 20000, TEST_CARPAN: 1};
  const BOT_ADLARI = ['Selin', 'Kemal', 'Rıza', 'Leyla', 'Ece', 'Mert', 'Tayfun', 'Cem'];
  const BOT_AVATAR = ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08'];
  const EL_ADI = ['Yüksek Kart', 'Per', 'Döper', 'Üçlü', 'Kent', 'Renk', 'Ful', 'Kare', 'Sıralı Renk'];
  const T_KOR = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300],
    [200, 400], [300, 600], [500, 1000], [750, 1500], [1000, 2000], [1500, 3000], [2500, 5000]];
  const T_EL = 6, T_YIGIN = 1500;
  const HEDIYE_ID = ['cay','kahve','bira','misir','sosisli','dondurma','kokteyl','martini','hamburger','pizza','gul','pasta','sarap','biralar','kadeh','yonca','dpasta','buket','ayicik','gozluk','silindir','sampanya','madalya','kupa','kese','yuzuk','elmas','tac','araba','yat','ucak','ev','sato','roket','ada'];
  const HEDIYE_AD = ['Çay','Kahve','Bira','Patlamış mısır','Sosisli','Dondurma','Kokteyl','Martini','Hamburger','Pizza','Gül','Pasta','Şarap','Bira tokuşturma','Kadeh kaldırma','Dört yapraklı yonca','Doğum günü pastası','Çiçek buketi','Oyuncak ayı','Güneş gözlüğü','Silindir şapka','Şampanya','Altın madalya','Kupa','Fasulye kesesi','Pırlanta yüzük','Elmas','Taç','Yarış arabası','Yat','Özel jet','Bahçeli villa','Şato','Roket','Özel ada'];
  const hediyeNo = e => HEDIYE_ID.indexOf(e);

  // ---- güvenli rastgele (SecureRandom karşılığı) ----
  const kripto = G.crypto && G.crypto.getRandomValues ? G.crypto : null;
  function u32() { if (kripto) { const a = new Uint32Array(1); kripto.getRandomValues(a); return a[0]; } return Math.floor(Math.random() * 4294967296); }
  const rnd = {
    nextInt(n) { const sinir = 4294967296 - (4294967296 % n); let x; do { x = u32(); } while (x >= sinir); return x % n; },
    nextDouble() { return (u32() * 2097152 + (u32() >>> 11)) / 9007199254740992; },
    hex() { return u32().toString(16) + u32().toString(16); }
  };

  function kisa(x) {
    const trim = d => { const s = d.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s; };
    if (x >= 1000000) return trim(x / 1e6) + 'M';
    if (x >= 1000) return trim(x / 1e3) + 'K';
    return String(x);
  }
  function temizle(s, max, yedek) {
    if (s == null) return yedek;
    s = String(s).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').trim();
    if (s.length > max) s = s.slice(0, max);
    return s ? s : yedek;
  }
  function yonelme(ad) {
    const kucukAd = ad.toLocaleLowerCase('tr');
    let son = 'e', unluyleBiter = false;
    for (let i = kucukAd.length - 1; i >= 0; i--) {
      const c = kucukAd[i];
      if ('aeıioöuü'.indexOf(c) >= 0) { son = c; unluyleBiter = i === kucukAd.length - 1; break; }
    }
    const kalin = 'aıou'.indexOf(son) >= 0;
    return ad + "'" + (unluyleBiter ? 'y' : '') + (kalin ? 'a' : 'e');
  }
  const koltukGecerli = n => (n === 2 || n === 3 || n === 5 || n === 9 ? n : 6);

  // ---- el değerlendirme ----
  const TABAN = 759375; // 15^5
  function skor5(c) {
    const r = new Array(5); let renk = true;
    for (let i = 0; i < 5; i++) { r[i] = c[i] % 13 + 2; if (Math.floor(c[i] / 13) !== Math.floor(c[0] / 13)) renk = false; }
    r.sort((a, b) => b - a);
    const say = new Array(15).fill(0);
    for (const x of r) say[x]++;
    let farkli = 0; for (const x of say) if (x > 0) farkli++;
    let kent = 0;
    if (farkli === 5) {
      if (r[0] - r[4] === 4) kent = r[0];
      else if (r[0] === 14 && r[1] === 5 && r[4] === 2) kent = 5;
    }
    const gr = [0, 0, 0, 0, 0], gs = [0, 0, 0, 0, 0]; let n = 0;
    for (let adet = 4; adet >= 1; adet--) for (let v = 14; v >= 2; v--) if (say[v] === adet) { gr[n] = v; gs[n] = adet; n++; }
    let kat;
    if (renk && kent > 0) kat = 8;
    else if (gs[0] === 4) kat = 7;
    else if (gs[0] === 3 && gs[1] === 2) kat = 6;
    else if (renk) kat = 5;
    else if (kent > 0) kat = 4;
    else if (gs[0] === 3) kat = 3;
    else if (gs[0] === 2 && gs[1] === 2) kat = 2;
    else if (gs[0] === 2) kat = 1;
    else kat = 0;
    let v = kat;
    if (kent > 0 && (kat === 4 || kat === 8)) { v = v * 15 + kent; for (let i = 1; i < 5; i++) v *= 15; return v; }
    for (let i = 0; i < 5; i++) v = v * 15 + (i < n ? gr[i] : 0);
    return v;
  }
  function enIyi(c, n) {
    const b = [0, 0, 0, 0, 0]; let en = 0;
    for (let a0 = 0; a0 < n; a0++) for (let a1 = a0 + 1; a1 < n; a1++) for (let a2 = a1 + 1; a2 < n; a2++)
      for (let a3 = a2 + 1; a3 < n; a3++) for (let a4 = a3 + 1; a4 < n; a4++) {
        b[0] = c[a0]; b[1] = c[a1]; b[2] = c[a2]; b[3] = c[a3]; b[4] = c[a4];
        en = Math.max(en, skor5(b));
      }
    return en;
  }
  function omahaEnIyi(el, orta, ortaSay) {
    const b = [0, 0, 0, 0, 0]; let en = 0;
    for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++)
      for (let x = 0; x < ortaSay; x++) for (let y = x + 1; y < ortaSay; y++) for (let z = y + 1; z < ortaSay; z++) {
        b[0] = el[a]; b[1] = el[c]; b[2] = orta[x]; b[3] = orta[y]; b[4] = orta[z];
        en = Math.max(en, skor5(b));
      }
    return en;
  }
  function elAdi(skor) {
    const kat = Math.floor(skor / TABAN);
    if (kat === 8 && Math.floor(skor / (TABAN / 15)) % 15 === 14) return 'Royal Floş';
    return EL_ADI[kat];
  }
  function kategori(c, n) {
    if (n >= 5) return Math.floor(enIyi(c, n) / TABAN);
    const say = new Array(13).fill(0);
    for (let i = 0; i < n; i++) say[c[i] % 13]++;
    let ikili = 0, ucl = 0, dort = 0;
    for (const x of say) { if (x === 2) ikili++; if (x === 3) ucl++; if (x === 4) dort++; }
    if (dort > 0) return 7;
    if (ucl > 0 && ikili > 0) return 6;
    if (ucl > 0) return 3;
    if (ikili >= 2) return 2;
    if (ikili === 1) return 1;
    return 0;
  }
  function odulOranlari(n) {
    if (n >= 5) return [0.5, 0.3, 0.2];
    if (n >= 3) return [0.65, 0.35];
    return [1.0];
  }

  function yeniOyuncu() {
    return {ad: '', avatar: '', token: '', bot: false, ayrilacak: false, uzakta: false, yigin: 0, buTur: 0, toplam: 0, kazandi: 0,
      katildi: false, cekildi: false, hepsi: false, hareketEtti: false, goster: false, kart: [0, 0, 0, 0], sonHamle: '', elAdi: '',
      zamanAsimi: 0, sv: 1, derece: 0, gorulme: 0, odul: 0, girisUcret: 0, elendi: false, hediye: ''};
  }

  class Motor {
    constructor(masaAdi, kucuk, buyuk, koltuk, omaha, turnuvaGiris) {
      const turnuva = turnuvaGiris != null;
      this.masaAdi = masaAdi;
      this.turnuva = turnuva;
      this.tGiris = turnuva ? turnuvaGiris : 0;
      this.kucuk = turnuva ? T_KOR[0][0] : kucuk;
      this.buyuk = turnuva ? T_KOR[0][1] : buyuk;
      this.KOLTUK = turnuva ? (koltuk === 9 ? 9 : 6) : koltukGecerli(koltuk);
      this.k = new Array(this.KOLTUK).fill(null);
      this.omaha = !turnuva && !!omaha;
      this.kartSay = this.omaha ? 4 : 2;
      this.kasa = 0; this.sonKesinti = 0;
      this.tBasladi = false; this.tBitti = false; this.tElSayac = 0; this.tSeviye = 0; this.tKatilan = 0; this.tHavuz = 0;
      this.tSonuc = []; this.sohbet = [];
      this.insanSure = ZAMAN.INSAN_NORMAL; this.botHiz = 1.0; this.hizli = false; this.botTur = null; this.botHedef = 0;
      this.dagitici = -1; this.sira = -1; this.sokak = 0; this.masaSay = 0; this.surum = 0; this.botSayac = 0;
      this.deste = new Array(52).fill(0); this.masa = [0, 0, 0, 0, 0]; this.desteUc = 0;
      this.elVar = false; this.kosu = false; this.siraDuyuruldu = false;
      this.enYuksek = 0; this.sonArtis = 0; this.siraBitis = 0; this.botZamani = 0; this.kosuZamani = 0; this.sonrakiEl = 0; this.sokakBekle = 0; this.siraAcilis = 0;
      this.olay = turnuva ? 'Turnuva masası. Koltuklar dolunca başlar.' : 'Masa açıldı. Oyuncular bekleniyor…';
      this.girisMinBB = 20; this.girisMaxBB = 200;
      this.sifre = null;
    }
    static turnuvaMasasi(ad, giris, koltuk) { return new Motor(ad, 0, 0, koltuk, false, giris); }

    netHavuz() { return this.tGiris > 0 ? this.tHavuz - Math.floor(this.tHavuz * SNG_KASA_YUZDE / 100) : this.tHavuz; }
    hizliYap() { this.hizAyarla(true); }
    hizAyarla(h) { this.hizli = h; this.insanSure = h ? ZAMAN.INSAN_HIZLI : ZAMAN.INSAN_NORMAL; this.botHiz = h ? 0.55 : 1.0; }
    oturan() { let n = 0; for (const o of this.k) if (o) n++; return n; }
    doluysaBaslat() { if (this.turnuva && !this.tBasladi && this.oturan() === this.KOLTUK) this.turnuvaBaslat(); }
    turnuvaBaslat() {
      if (!this.turnuva || this.tBasladi || this.oturan() < 2) return false;
      this.tBasladi = true;
      this.tKatilan = this.oturan();
      this.olay = 'Turnuva başladı! ' + this.tKatilan + ' oyuncu · ödül havuzu ' + kisa(this.tHavuz);
      this.sonrakiEl = this.simdi() + 2500;
      this.surum++;
      return true;
    }
    simdi() { return Date.now(); }
    girisAraligi(min, max) { if (min >= 10 && max > min && max <= 1000) { this.girisMinBB = min; this.girisMaxBB = max; } }
    girisMin() { return this.buyuk * this.girisMinBB; }
    girisMax() { return this.buyuk * this.girisMaxBB; }
    sifreUyar(s) { return this.sifre == null || this.sifre === s; }

    katil(ad, avatar, giris, sv, tercih) {
      if (tercih == null) tercih = -1;
      const k = this.k, KOLTUK = this.KOLTUK;
      if (this.turnuva && this.tBasladi) return '!Turnuva başladı; bir sonrakine katılabilirsin.';
      if (!this.turnuva && giris < this.buyuk) return '!Yetersiz giriş';
      let bos = -1;
      if (tercih >= 0 && tercih < KOLTUK && k[tercih] == null) bos = tercih;
      if (bos < 0) for (let i = 0; i < KOLTUK; i++) if (k[i] == null) { bos = i; break; }
      if (bos < 0) {
        for (let i = 0; i < KOLTUK; i++) if (k[i] && k[i].bot && !k[i].katildi && !(this.turnuva && this.tBasladi)) {
          if (this.turnuva) this.tHavuz -= k[i].girisUcret;
          k[i] = null; bos = i; break;
        }
      }
      if (bos < 0) {
        for (let i = 0; i < KOLTUK; i++) if (k[i] && k[i].bot) { k[i].ayrilacak = true; break; }
        return '!Masa dolu. El bitince tekrar dene.';
      }
      const p = yeniOyuncu();
      p.ad = temizle(ad, 16, 'Oyuncu');
      p.avatar = temizle(avatar, 8, 'p09');
      p.yigin = this.turnuva ? T_YIGIN : Math.min(giris, this.girisMax());
      p.sv = Math.max(1, Math.min(99, sv));
      if (this.turnuva) { p.girisUcret = this.tGiris; this.tHavuz += this.tGiris; }
      p.token = rnd.hex() + rnd.hex();
      p.gorulme = this.simdi();
      k[bos] = p;
      this.olay = p.ad + ' masaya oturdu.';
      this.surum++;
      if (!this.elVar && this.sonrakiEl < this.simdi() + 1500) this.sonrakiEl = this.simdi() + 1500;
      this.doluysaBaslat();
      return p.token;
    }

    ayril(token) {
      const k = this.k, i = this.bul(token);
      if (i < 0) return 0;
      const p = k[i];
      let kalan = p.yigin;
      this.olay = p.ad + ' masadan kalktı.';
      if (this.turnuva) {
        if (!this.tBasladi) { this.tHavuz -= p.girisUcret; k[i] = null; this.surum++; return p.girisUcret; }
        if (this.tBitti || p.elendi) { const o = p.odul; k[i] = null; this.surum++; return o; }
        kalan = 0;
        let kalanSay = 0;
        for (const o of k) if (o && !o.elendi && o !== p) kalanSay++;
        p.elendi = true;
        p.derece = kalanSay + 1;
        this.tSonuc.push([String(p.derece), p.ad, '0']);
        if (!(p.katildi && this.elVar)) { k[i] = null; this.surum++; if (!this.elVar) this.elemeKontrol(); return 0; }
      }
      if (p.katildi && this.elVar) {
        if (this.sira === i && !p.cekildi) this.hamle(token, 'fold', 0);
        p.cekildi = true;
        p.ayrilacak = true;
        p.yigin = 0;
        p.token = 'cikti-' + rnd.hex();
        p.sonHamle = 'Kalktı';
        this.ilerleKontrol();
      } else {
        k[i] = null;
      }
      this.surum++;
      return kalan;
    }

    botEkle() {
      const k = this.k;
      for (let i = 0; i < this.KOLTUK; i++) if (k[i] == null) {
        const b = yeniOyuncu();
        const n = this.botSayac++ % BOT_ADLARI.length;
        b.ad = BOT_ADLARI[n];
        b.avatar = BOT_AVATAR[n];
        b.bot = true;
        if (this.turnuva && this.tBasladi) return false;
        b.yigin = this.turnuva ? T_YIGIN : this.buyuk * 100;
        b.sv = 3 + rnd.nextInt(35);
        if (this.turnuva) { b.girisUcret = this.tGiris; this.tHavuz += this.tGiris; }
        b.token = 'bot' + this.botSayac;
        k[i] = b;
        this.olay = b.ad + ' (bot) masaya oturdu.';
        this.surum++;
        if (!this.elVar && this.sonrakiEl < this.simdi() + 1500) this.sonrakiEl = this.simdi() + 1500;
        this.doluysaBaslat();
        return true;
      }
      return false;
    }

    botCikar() {
      const k = this.k;
      if (this.turnuva && this.tBasladi) return false;
      for (let i = this.KOLTUK - 1; i >= 0; i--) if (k[i] && k[i].bot) {
        if (this.turnuva) this.tHavuz -= k[i].girisUcret;
        if (k[i].katildi && this.elVar) { k[i].ayrilacak = true; this.olay = k[i].ad + ' el bitince kalkacak.'; }
        else { this.olay = k[i].ad + ' masadan kalktı.'; k[i] = null; }
        this.surum++;
        return true;
      }
      return false;
    }

    yukle(token, miktar) {
      const i = this.bul(token);
      if (i < 0 || miktar <= 0) return false;
      const p = this.k[i];
      if (this.turnuva || p.katildi && this.elVar) return false;
      p.yigin = Math.min(p.yigin + miktar, this.girisMax());
      p.uzakta = false;
      this.surum++;
      return true;
    }
    geriDon(token) { const i = this.bul(token); if (i >= 0) { this.k[i].uzakta = false; this.k[i].zamanAsimi = 0; this.surum++; } }
    yaz(token, m) {
      const i = this.bul(token);
      if (i < 0) return;
      m = temizle(m, 120, '');
      if (!m) return;
      this.sohbet.push([this.k[i].ad, m]);
      while (this.sohbet.length > 30) this.sohbet.shift();
      this.surum++;
    }
    hediye(token, kime, e, sessiz) {
      const k = this.k, i = this.bul(token), no = hediyeNo(e);
      if (i < 0 || no < 0 || kime >= this.KOLTUK || sessiz && kime !== i) return 0;
      let n = 0;
      for (let j = 0; j < this.KOLTUK; j++) {
        if (k[j] == null || j === i && kime < 0) continue;
        if (kime >= 0 && j !== kime) continue;
        k[j].hediye = e;
        n++;
      }
      if (n === 0) return 0;
      const ne = HEDIYE_AD[no].toLocaleLowerCase('tr');
      if (sessiz) { this.surum++; return n; }
      if (kime === i) this.sohbet.push(['🎁', k[i].ad + ' kendine ' + ne + ' aldı']);
      else this.sohbet.push(['🎁', k[i].ad + ', ' + (kime >= 0 ? yonelme(k[kime].ad) : 'masadaki herkese') + ' ' + ne + ' ısmarladı']);
      while (this.sohbet.length > 30) this.sohbet.shift();
      this.surum++;
      return n;
    }
    bul(token) {
      if (token == null) return -1;
      for (let i = 0; i < this.KOLTUK; i++) if (this.k[i] && token === this.k[i].token) return i;
      return -1;
    }

    // ---------- zamanlayıcı ----------
    tik() {
      const k = this.k, t = this.simdi();
      for (let i = 0; i < this.KOLTUK; i++) {
        const p = k[i];
        if (p == null || p.bot || p.ayrilacak) continue;
        if (t - p.gorulme > ZAMAN.KOPMA) {
          p.ayrilacak = true;
          this.olay = p.ad + ' bağlantıyı kaybetti.';
          if (!(p.katildi && this.elVar)) k[i] = null;
          else if (this.sira !== i) p.cekildi = true;
          this.surum++;
          if (this.elVar) this.ilerleKontrol();
        }
      }
      if (!this.elVar) {
        if (this.turnuva && (!this.tBasladi || this.tBitti)) return;
        if (t >= this.sonrakiEl && this.oynayabilen() >= 2) this.yeniEl();
        return;
      }
      if (this.sira >= 0 && !this.siraDuyuruldu && t >= this.siraAcilis) { this.siraDuyuruldu = true; this.surum++; }
      if (this.sokakBekle > 0) {
        if (t >= this.sokakBekle) { this.sokakBekle = 0; this.sonrakiSokak(); }
        return;
      }
      if (this.kosu) {
        if (t >= this.kosuZamani) this.sonrakiSokak();
        return;
      }
      if (this.sira < 0) return;
      const p = k[this.sira];
      if (p == null) { this.ilerleKontrol(); return; }
      if (p.bot) {
        if (t >= this.botZamani) this.botOyna(p);
      } else if (t >= this.siraBitis || p.ayrilacak) {
        p.zamanAsimi++;
        if (p.zamanAsimi >= 2) p.uzakta = true;
        this.hamle(p.token, this.enYuksek - p.buTur > 0 ? 'fold' : 'check', 0);
      }
    }
    oynayabilen() {
      let n = 0;
      for (const p of this.k) if (p && p.yigin > 0 && !p.ayrilacak && (this.turnuva || !p.uzakta)) n++;
      return n;
    }

    // ---------- el akışı ----------
    yeniEl() {
      const k = this.k, KOLTUK = this.KOLTUK;
      let korMesaj = null;
      if (this.turnuva) {
        this.tElSayac++;
        const sv = Math.min(Math.floor((this.tElSayac - 1) / T_EL), T_KOR.length - 1);
        if (sv !== this.tSeviye || this.tElSayac === 1) {
          this.tSeviye = sv;
          this.kucuk = T_KOR[sv][0];
          this.buyuk = T_KOR[sv][1];
          if (this.tElSayac > 1) korMesaj = 'Körler yükseldi: ' + kisa(this.kucuk) + '/' + kisa(this.buyuk);
        }
      }
      for (let i = 0; i < KOLTUK; i++) {
        const p = k[i];
        if (p == null) continue;
        if (!this.turnuva && p.bot && p.yigin < this.buyuk * 20) p.yigin = this.buyuk * 100;
        p.katildi = p.yigin > 0 && !p.ayrilacak && !p.elendi && (this.turnuva || !p.uzakta);
        p.cekildi = p.hepsi = p.hareketEtti = p.goster = false;
        p.buTur = p.toplam = p.kazandi = 0;
        p.sonHamle = p.elAdi = '';
      }
      for (let i = 0; i < 52; i++) this.deste[i] = i;
      for (let i = 51; i > 0; i--) { const j = rnd.nextInt(i + 1); const x = this.deste[i]; this.deste[i] = this.deste[j]; this.deste[j] = x; }
      this.desteUc = 0;
      this.masaSay = 0;
      this.sokak = 0;
      this.kosu = false;
      this.sokakBekle = 0;
      this.elVar = true;
      this.dagitici = this.sonrakiKatilan(this.dagitici);
      let n = 0;
      for (const p of k) if (p && p.katildi) n++;
      const kb = n === 2 ? this.dagitici : this.sonrakiKatilan(this.dagitici);
      const bb = this.sonrakiKatilan(kb);
      this.kor(kb, this.kucuk, 'Küçük kör');
      this.kor(bb, this.buyuk, 'Büyük kör');
      for (let r = 0; r < this.kartSay; r++)
        for (let s = 1; s <= KOLTUK; s++) {
          const i = (this.dagitici + s) % KOLTUK;
          if (k[i] && k[i].katildi) k[i].kart[r] = this.deste[this.desteUc++];
        }
      this.enYuksek = this.buyuk;
      this.sonArtis = this.buyuk;
      this.olay = korMesaj != null ? korMesaj : 'Yeni el. Kartlar dağıtıldı.';
      this.surum++;
      this.siraVer(this.sonrakiHareketci(bb));
      this.gecikmeEkle(n * 2 * ZAMAN.KART_ARA + ZAMAN.DAGITIM_ARA);
    }
    kor(i, m, ad) {
      const p = this.k[i];
      const a = Math.min(m, p.yigin);
      this.ode(p, a);
      p.sonHamle = ad;
      if (p.yigin === 0) p.hepsi = true;
    }
    ode(p, a) { p.yigin -= a; p.buTur += a; p.toplam += a; }
    sonrakiKatilan(i) {
      const K = this.KOLTUK;
      for (let s = 1; s <= K; s++) {
        const j = ((i < 0 ? -1 : i) + s + K) % K;
        if (this.k[j] && this.k[j].katildi) return j;
      }
      return -1;
    }
    aktif(p) { return p != null && p.katildi && !p.cekildi && !p.hepsi; }
    sonrakiHareketci(i) {
      const K = this.KOLTUK;
      for (let s = 1; s <= K; s++) {
        const j = (i + s) % K, p = this.k[j];
        if (this.aktif(p) && (!p.hareketEtti || p.buTur < this.enYuksek)) return j;
      }
      return -1;
    }
    gecikmeEkle(ms) { if (this.sira >= 0) { this.botZamani += ms; this.siraBitis += ms; this.siraAcilis += ms; } }
    siraVer(i) {
      if (i < 0) { this.turBitti(); return; }
      this.sira = i;
      const t = this.simdi();
      this.siraBitis = t + this.insanSure;
      this.siraAcilis = t;
      this.siraDuyuruldu = false;
      this.botTur = null;
      if (this.k[i] && this.k[i].bot) {
        this.botKarar(this.k[i]);
        this.botZamani = t + this.botGecikme();
      }
      this.surum++;
    }

    hamle(token, tur, hedef) {
      const k = this.k, i = this.bul(token);
      if (!this.elVar || i < 0 || i !== this.sira || this.kosu) return 'Sıra sende değil';
      if (!k[i].bot && this.simdi() < this.siraAcilis) return 'Kartlar dağıtılıyor';
      const p = k[i];
      const borc = this.enYuksek - p.buTur;
      if (tur === 'check' && borc > 0) tur = 'call';
      if (tur === 'fold') {
        p.cekildi = true;
        p.sonHamle = 'Çekildi';
      } else if (tur === 'check') {
        p.sonHamle = 'Pas';
      } else if (tur === 'call') {
        const a = Math.min(borc, p.yigin);
        this.ode(p, a);
        p.sonHamle = a === 0 ? 'Pas' : (p.yigin === 0 ? 'Hepsi!' : 'Gördü');
      } else if (tur === 'raise') {
        const enAz = this.enYuksek === 0 ? this.buyuk : this.enYuksek + this.sonArtis;
        const enCok = p.buTur + p.yigin;
        if (enCok <= this.enYuksek) {
          this.ode(p, p.yigin);
          p.sonHamle = 'Hepsi!';
        } else {
          let h = Math.max(hedef, enAz);
          if (this.omaha) h = Math.min(h, Math.max(enAz, this.potLimit(p)));
          if (h > enCok) h = enCok;
          const artis = h - this.enYuksek;
          this.ode(p, h - p.buTur);
          if (artis >= this.sonArtis) {
            this.sonArtis = artis;
            for (const o of k) if (o && o !== p) o.hareketEtti = false;
          }
          p.sonHamle = p.yigin === 0 ? 'Hepsi!' : (this.enYuksek === 0 ? 'Bahis' : 'Artırdı');
          this.enYuksek = Math.max(this.enYuksek, h);
        }
      } else return 'Bilinmeyen hamle';
      p.hareketEtti = true;
      if (p.yigin === 0 && !p.cekildi) p.hepsi = true;
      this.olay = p.ad + ': ' + p.sonHamle + (p.sonHamle === 'Çekildi' || p.sonHamle === 'Pas' ? '' : ' · ' + kisa(p.buTur));
      this.surum++;
      if (!p.bot && this.siraBitis > this.simdi() && tur !== 'fold') p.zamanAsimi = 0;
      this.sira = -1;
      let canli = 0;
      for (const o of k) if (o && o.katildi && !o.cekildi) canli++;
      if (canli === 1) { this.elBitir(false); return null; }
      this.siraVer(this.sonrakiHareketci(i));
      return null;
    }
    potLimit(p) {
      let pot = 0;
      for (const o of this.k) if (o) pot += o.toplam;
      const borc = Math.max(0, this.enYuksek - p.buTur);
      return this.enYuksek + pot + borc;
    }
    ilerleKontrol() {
      if (!this.elVar) return;
      let canli = 0;
      for (const o of this.k) if (o && o.katildi && !o.cekildi) canli++;
      if (canli <= 1) { this.elBitir(false); return; }
      if (this.kosu || this.sokakBekle > 0) return;
      if (this.sira >= 0 && this.aktif(this.k[this.sira])) return;
      this.siraVer(this.sonrakiHareketci(this.sira < 0 ? this.dagitici : this.sira));
    }
    fisleriTopla() { for (const o of this.k) if (o) o.buTur = 0; }
    turBitti() {
      this.sira = -1;
      let akt = 0;
      for (const o of this.k) if (this.aktif(o)) akt++;
      this.fisleriTopla();
      if (akt >= 2) { this.sokakBekle = this.simdi() + ZAMAN.TOPLAMA_ARA; this.surum++; return; }
      this.kosu = true;
      this.kosuZamani = this.simdi() + ZAMAN.KOSU_ARA;
      for (const o of this.k) if (o && o.katildi && !o.cekildi) o.goster = true;
      this.surum++;
    }
    sonrakiSokak() {
      const k = this.k;
      for (const o of k) if (o) { o.buTur = 0; o.hareketEtti = false; if (!o.cekildi && !o.hepsi) o.sonHamle = ''; }
      this.enYuksek = 0;
      this.sonArtis = this.buyuk;
      if (this.sokak >= 3) { this.elBitir(true); return; }
      this.sokak++;
      this.desteUc++; // yakılan kart
      const adet = this.sokak === 1 ? 3 : 1;
      for (let i = 0; i < adet; i++) this.masa[this.masaSay++] = this.deste[this.desteUc++];
      this.olay = this.sokak === 1 ? 'Flop açıldı.' : this.sokak === 2 ? 'Turn açıldı.' : 'River açıldı.';
      this.surum++;
      if (this.kosu) { this.kosuZamani = this.simdi() + ZAMAN.KOSU_ARA; return; }
      let ilk = -1;
      for (let s = 1; s <= this.KOLTUK; s++) { const j = (this.dagitici + s) % this.KOLTUK; if (this.aktif(k[j])) { ilk = j; break; } }
      if (ilk < 0) { this.turBitti(); return; }
      this.siraVer(ilk);
      this.gecikmeEkle(this.sokak === 1 ? ZAMAN.FLOP_ARA : ZAMAN.SOKAK_ARA);
    }
    elBitir(gosterim) {
      const k = this.k, KOLTUK = this.KOLTUK;
      this.sira = -1;
      this.kosu = false;
      this.sokakBekle = 0;
      const canli = [];
      for (let i = 0; i < KOLTUK; i++) if (k[i] && k[i].katildi && !k[i].cekildi) canli.push(i);
      let toplamPot = 0;
      for (const o of k) if (o) toplamPot += o.toplam;
      const parcalar = [];
      let kesinti = !this.turnuva && this.masaSay >= 3 ? Math.min(Math.floor(toplamPot * RAKE_YUZDE / 100), RAKE_TAVAN_BB * this.buyuk) : 0;
      this.sonKesinti = kesinti;
      this.kasa += kesinti;
      if (!gosterim || canli.length === 1) {
        const w = k[canli[0]];
        w.yigin += toplamPot - kesinti;
        w.kazandi = toplamPot - kesinti;
        parcalar.push(w.ad + ' potu aldı · ' + kisa(toplamPot - kesinti));
      } else {
        const skor = new Array(KOLTUK).fill(0), yedi = new Array(7).fill(0);
        for (const i of canli) {
          if (this.omaha) skor[i] = omahaEnIyi(k[i].kart, this.masa, 5);
          else {
            yedi[0] = k[i].kart[0]; yedi[1] = k[i].kart[1];
            for (let j = 0; j < 5; j++) yedi[2 + j] = this.masa[j];
            skor[i] = enIyi(yedi, 7);
          }
          k[i].goster = true;
          k[i].elAdi = elAdi(skor[i]);
        }
        const seviye = [...new Set(k.filter(o => o && o.toplam > 0).map(o => o.toplam))].sort((a, b) => a - b);
        let onceki = 0;
        for (const sv of seviye) {
          let pot = 0;
          for (const o of k) if (o) pot += Math.min(o.toplam, sv) - Math.min(o.toplam, onceki);
          onceki = sv;
          const al = Math.min(kesinti, pot);
          pot -= al;
          kesinti -= al;
          if (pot === 0) continue;
          let hak = canli.filter(i => k[i].toplam >= sv);
          if (!hak.length) hak = canli.slice();
          let iyi = -1;
          for (const i of hak) iyi = Math.max(iyi, skor[i]);
          const kaz = [];
          for (let s = 1; s <= KOLTUK; s++) { const i = (this.dagitici + s) % KOLTUK; if (hak.includes(i) && skor[i] === iyi) kaz.push(i); }
          const pay = Math.floor(pot / kaz.length), artan = pot % kaz.length;
          for (let n = 0; n < kaz.length; n++) {
            const m = pay + (n < artan ? 1 : 0);
            k[kaz[n]].yigin += m;
            k[kaz[n]].kazandi += m;
          }
        }
        for (const i of canli) if (k[i].kazandi > 0) parcalar.push(k[i].ad + ' ' + k[i].elAdi + ' ile ' + kisa(k[i].kazandi) + ' kazandı');
      }
      this.olay = parcalar.join(' · ');
      for (const o of k) if (o) o.buTur = 0;
      this.elVar = false;
      this.sonrakiEl = this.simdi() + (gosterim ? ZAMAN.EL_ARASI_GOSTER : ZAMAN.EL_ARASI_KISA);
      if (this.turnuva) this.elemeKontrol();
      for (let i = 0; i < KOLTUK; i++) { if (k[i] && k[i].ayrilacak) k[i] = null; }
      this.surum++;
    }
    elemeKontrol() {
      const dusen = [];
      let kalan = 0;
      for (const o of this.k) {
        if (o == null || o.elendi) continue;
        if (o.yigin === 0 || o.ayrilacak) dusen.push(o); else kalan++;
      }
      dusen.sort((a, b) => b.toplam - a.toplam);
      let d = kalan + 1;
      for (const o of dusen) { o.elendi = true; o.derece = d++; this.tSonuc.push([String(o.derece), o.ad, '0']); }
      if (dusen.length && kalan > 1) this.olay = this.olay + ' · ' + dusen[dusen.length - 1].ad + ' elendi (' + (kalan + dusen.length) + '.)';
      if (kalan <= 1) {
        for (const o of this.k) if (o && !o.elendi) { o.elendi = true; o.derece = 1; this.tSonuc.push(['1', o.ad, '0']); }
        this.tBitti = true;
        this.odulDagit();
      }
    }
    odulDagit() {
      const oran = odulOranlari(this.tKatilan);
      let dagitilan = 0, birinci = '';
      for (const r of this.tSonuc) {
        const d = parseInt(r[0], 10);
        const o = d <= oran.length ? (d === 1 ? 0 : Math.floor(this.netHavuz() * oran[d - 1])) : 0;
        r[2] = String(o);
        dagitilan += o;
      }
      for (const r of this.tSonuc) if (r[0] === '1') { r[2] = String(this.netHavuz() - dagitilan); birinci = r[1]; }
      for (const p of this.k) {
        if (p == null) continue;
        for (const r of this.tSonuc) if (r[1] === p.ad && parseInt(r[0], 10) === p.derece) p.odul = parseInt(r[2], 10);
      }
      this.tSonuc.sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10));
      this.olay = this.tHavuz === 0 ? '🏆 ' + birinci + ' aşamayı kazandı!' : '🏆 ' + birinci + ' turnuvayı kazandı! Ödül ' + kisa(parseInt(this.tSonuc[0][2], 10));
    }

    // ---------- botlar ----------
    botOyna(p) {
      if (this.botTur == null) this.botKarar(p);
      const tur = this.botTur;
      this.botTur = null;
      this.hamle(p.token, tur, this.botHedef);
    }
    botGecikme() {
      let ms;
      if (this.botTur === 'fold') ms = 900 + rnd.nextInt(1300);
      else if (this.botTur === 'check') ms = 800 + rnd.nextInt(1200);
      else if (this.botTur === 'call') ms = 1400 + rnd.nextInt(1800);
      else ms = 2200 + rnd.nextInt(2600);
      if (rnd.nextDouble() < 0.12) ms += 2000 + rnd.nextInt(2500);
      return Math.floor(ms * this.botHiz * ZAMAN.TEST_CARPAN);
    }
    botKarar(p) {
      const borc = this.enYuksek - p.buTur;
      let pot = 0;
      for (const o of this.k) if (o) pot += o.toplam;
      const guc = this.botGucu(p);
      const oran = borc === 0 ? 0 : borc / (pot + borc);
      const r = rnd.nextDouble();
      if (guc > 0.78 && r < 0.75 || guc > 0.55 && borc === 0 && r < 0.3 || borc === 0 && r < 0.07) {
        const boy = Math.max(this.buyuk, Math.floor(pot * (0.5 + rnd.nextDouble() * 0.6)));
        let hedef = (this.enYuksek === 0 ? 0 : this.enYuksek) + boy;
        if (guc > 0.95 && r < 0.3) hedef = p.buTur + p.yigin;
        this.botTur = 'raise'; this.botHedef = hedef;
      } else if (borc === 0) {
        this.botTur = 'check'; this.botHedef = 0;
      } else if (guc > oran + 0.08 || borc <= this.buyuk && r < 0.45 || r < 0.06) {
        this.botTur = 'call'; this.botHedef = 0;
      } else {
        this.botTur = 'fold'; this.botHedef = 0;
      }
    }
    botGucu(p) {
      if (this.omaha) return this.omahaGucu(p);
      const a = p.kart[0] % 13, b = p.kart[1] % 13;
      if (this.masaSay === 0) {
        const yuk = Math.max(a, b), dus = Math.min(a, b);
        let g = (yuk + dus) / 24.0 * 0.55;
        if (a === b) g = 0.55 + a / 12.0 * 0.45;
        if (Math.floor(p.kart[0] / 13) === Math.floor(p.kart[1] / 13)) g += 0.06;
        if (yuk - dus === 1) g += 0.04;
        return Math.min(1, g);
      }
      const eller = [p.kart[0], p.kart[1]].concat(this.masa.slice(0, this.masaSay));
      const kat = kategori(eller, eller.length), masaKat = kategori(this.masa, this.masaSay);
      const tablo = [0.14, 0.45, 0.64, 0.74, 0.82, 0.86, 0.93, 0.98, 1.0];
      let g = tablo[kat];
      if (kat <= masaKat) g = 0.2;
      if (kat === 1 && Math.max(a, b) >= 10) g += 0.08;
      return g;
    }
    omahaGucu(p) {
      if (this.masaSay === 0) {
        let en = 0;
        for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) {
          const a = p.kart[x] % 13, b = p.kart[y] % 13, yuk = Math.max(a, b), dus = Math.min(a, b);
          let g = (yuk + dus) / 24.0 * 0.5;
          if (a === b) g = 0.5 + a / 12.0 * 0.4;
          if (Math.floor(p.kart[x] / 13) === Math.floor(p.kart[y] / 13)) g += 0.07;
          if (yuk - dus <= 2) g += 0.04;
          en = Math.max(en, g);
        }
        return Math.min(1, en - 0.04);
      }
      const kat = Math.floor(omahaEnIyi(p.kart, this.masa, this.masaSay) / TABAN);
      const masaKat = kategori(this.masa, this.masaSay);
      const tablo = [0.08, 0.3, 0.5, 0.64, 0.74, 0.8, 0.9, 0.97, 1.0];
      let g = tablo[kat];
      if (kat <= masaKat) g = 0.15;
      return g;
    }

    // ---------- görünüm ----------
    durum(token, evSahibi) {
      const k = this.k, ben = this.bul(token), t = this.simdi();
      if (ben >= 0) k[ben].gorulme = t;
      let pot = 0;
      for (const o of k) if (o) pot += o.toplam;
      const s = {s: this.surum, masa: this.masaAdi, kucuk: this.kucuk, buyuk: this.buyuk, hizli: this.hizli, ozel: this.sifre != null,
        gmin: this.girisMin(), gmax: this.girisMax(), el: this.elVar, sokak: this.sokak, pot: pot, dagitici: this.dagitici,
        sira: t < this.siraAcilis ? -1 : this.sira, ben: ben, ev: evSahibi, sure: this.insanSure,
        kalan: this.sira >= 0 && k[this.sira] && t >= this.siraAcilis ? Math.max(0, this.siraBitis - t) : -1,
        olay: this.olay, omaha: this.omaha, kartSay: this.kartSay, kartlar: this.masa.slice(0, this.masaSay)};
      if (ben >= 0) {
        const p = k[ben], borc = Math.max(0, this.enYuksek - p.buTur);
        const enAz = this.enYuksek === 0 ? this.buyuk : this.enYuksek + this.sonArtis;
        s.borc = Math.min(borc, p.yigin);
        s.minHedef = Math.min(enAz, p.buTur + p.yigin);
        s.maxHedef = this.omaha ? Math.min(p.buTur + p.yigin, Math.max(enAz, this.potLimit(p))) : p.buTur + p.yigin;
        s.buTur = p.buTur;
        s.uzakta = p.uzakta;
      }
      if (this.turnuva) {
        const kalanEl = this.tElSayac === 0 ? T_EL : T_EL - ((this.tElSayac - 1) % T_EL);
        const sonraki = Math.min(this.tSeviye + 1, T_KOR.length - 1);
        s.tur = {giris: this.tGiris, havuz: this.netHavuz(), kasaYuzde: this.tGiris > 0 ? SNG_KASA_YUZDE : 0,
          basladi: this.tBasladi, bitti: this.tBitti, seviye: this.tSeviye + 1, kalanEl: kalanEl,
          sonrakiKor: kisa(T_KOR[sonraki][0]) + '/' + kisa(T_KOR[sonraki][1]), yigin: T_YIGIN,
          oranlar: odulOranlari(this.tBasladi ? this.tKatilan : this.oturan()),
          sonuc: this.tSonuc.map(r => [parseInt(r[0], 10), r[1], this.tBitti ? parseInt(r[2], 10) : 0])};
        if (ben >= 0) { s.tur.derece = k[ben].derece; s.tur.odul = this.tBitti ? k[ben].odul : 0; }
      }
      s.koltuk = k.map((p, i) => {
        if (p == null) return null;
        const o = {ad: p.ad, av: p.avatar, yigin: p.yigin, bet: p.buTur, bot: p.bot, el: p.katildi && this.elVar || p.goster,
          cek: p.cekildi, hepsi: p.hepsi, uzak: p.uzakta, hamle: p.sonHamle, kaz: p.kazandi, elAdi: p.elAdi,
          sv: p.sv, hd: p.hediye, elendi: p.elendi, derece: p.derece};
        const gor = (i === ben || p.goster) && (p.katildi || p.goster) && !(p.cekildi && i !== ben);
        if (gor && (this.elVar || p.goster || i === ben) && (p.toplam > 0 || p.katildi)) o.kart = p.kart.slice(0, this.kartSay);
        return o;
      });
      s.sohbet = this.sohbet.map(x => [x[0], x[1]]);
      return JSON.stringify(s);
    }
    bilgi() {
      const n = this.oturan();
      const tur = (this.omaha ? 'Omaha · ' : '') + (this.turnuva ? (this.tGiris === 0 ? 'Turnuva aşaması' : 'Sit & Go · giriş ' + kisa(this.tGiris)) + (this.tBasladi ? ' · başladı' : '') : kisa(this.kucuk) + '/' + kisa(this.buyuk)) + (this.hizli ? ' · Hızlı' : '');
      return this.masaAdi + '|' + tur + '|' + n + '/' + this.KOLTUK + '|' + (this.sifre != null ? '1' : '0');
    }
  }

  // ---- Sunucu.yanitla karşılığı: aynı /api uçları ----
  const sayi = s => { const x = parseInt(String(s == null ? '' : s).trim(), 10); return isNaN(x) ? 0 : x; };
  function ayristir(s) {
    const m = {};
    if (!s) return m;
    for (const parca of s.split('&')) {
      const e = parca.indexOf('=');
      if (e > 0) try { m[decodeURIComponent(parca.slice(0, e).replace(/\+/g, ' '))] = decodeURIComponent(parca.slice(e + 1).replace(/\+/g, ' ')); } catch (x) {}
    }
    return m;
  }
  function yanitla(motor, yontem, yol, a, ev) {
    const t = a.t;
    let j;
    if (yol === '/api/bilgi') j = {bilgi: motor.bilgi()};
    else if (yol === '/api/durum') {
      if (!ev && motor.bul(t) < 0 && !motor.sifreUyar(a.sf)) j = {kilitli: true, masa: motor.masaAdi};
      else return [200, motor.durum(t, ev)];
    } else if (yontem !== 'POST') return [405, JSON.stringify({hata: 'POST gerekir'})];
    else if (yol === '/api/katil') {
      const giris = motor.turnuva ? motor.tGiris : sayi(a.giris);
      if (!ev && !motor.sifreUyar(a.sf)) j = {hata: 'Şifre yanlış', kilitli: true};
      else if (!motor.turnuva && giris < motor.girisMin()) j = {hata: 'Bu masa için en az ' + motor.girisMin() + ' fasulye gerekir.'};
      else {
        const tk = a.k;
        const tok = motor.katil(a.ad, a.av, giris, sayi(a.sv), tk == null || tk === '' ? -1 : sayi(tk));
        j = tok.startsWith('!') ? {hata: tok.slice(1)} : {t: tok, giris: motor.turnuva ? giris : Math.min(giris, motor.girisMax()), turnuva: motor.turnuva};
      }
    } else if (yol === '/api/hamle') {
      const h = motor.hamle(t, a.tur, sayi(a.hedef));
      j = h == null ? {ok: true} : {hata: h};
    } else if (yol === '/api/ayril') j = {yigin: motor.ayril(t)};
    else if (yol === '/api/yukle') j = {ok: motor.yukle(t, sayi(a.miktar))};
    else if (yol === '/api/geri') { motor.geriDon(t); j = {ok: true}; }
    else if (yol === '/api/yaz') { motor.yaz(t, a.m); j = {ok: true}; }
    else if (yol === '/api/hediye') j = {n: motor.hediye(t, sayi(a.kime), a.e, a.s === '1')};
    else if (yol === '/api/baslat') j = ev ? {ok: motor.turnuvaBaslat()} : {hata: 'Yalnızca masa sahibi'};
    else if (yol === '/api/hiz') {
      if (!ev) j = {hata: 'Yalnızca masa sahibi'};
      else { motor.hizAyarla(a.h === '1'); j = {ok: true, hizli: motor.hizli}; }
    } else if (yol === '/api/bot') j = !ev ? {hata: 'Yalnızca masa sahibi'} : {ok: a.ekle === '1' ? motor.botEkle() : motor.botCikar()};
    else return [404, JSON.stringify({hata: 'yok'})];
    return [200, JSON.stringify(j)];
  }

  // ---- Kopru karşılığı ----
  const YEREL_PORT = 8765;
  let motor = null, saat = null;
  function masaKapat() { if (saat) clearInterval(saat); saat = null; motor = null; }
  function masaKur2(ad, kucuk, buyuk, bot, turnuvaGiris, hiz, ayar) {
    masaKapat();
    try {
      const k = parseInt(kucuk, 10), bb = parseInt(buyuk, 10), tg = parseInt(turnuvaGiris, 10);
      const ay = ayar || '';
      let koltuk = 6;
      const km = /koltuk=(\d)/.exec(ay);
      if (km) koltuk = koltukGecerli(parseInt(km[1], 10));
      const omaha = ay.indexOf('oyun=omaha') >= 0, shootout = ay.indexOf('oyun=shootout') >= 0;
      if (shootout || tg > 0) koltuk = koltuk === 9 ? 9 : 6;
      const sm = /sifre=([0-9]{4,8})/.exec(ay);
      const sifre = sm ? sm[1] : null;
      if (!(tg > 0) && !shootout && (!(k > 0) || bb < k)) return JSON.stringify({hata: 'Geçersiz kör'});
      const m = shootout ? Motor.turnuvaMasasi(temizle(ad, 24, 'Shootout'), 0, koltuk)
        : tg > 0 ? Motor.turnuvaMasasi(temizle(ad, 20, 'Sit & Go'), tg, koltuk)
        : new Motor(temizle(ad, 24, 'Masa'), k, bb, koltuk, omaha);
      if (hiz === '1') m.hizliYap();
      m.sifre = sifre;
      const gm = /giris=(\d{2,4})-(\d{2,4})/.exec(ay);
      if (gm && !(tg > 0)) m.girisAraligi(parseInt(gm[1], 10), parseInt(gm[2], 10));
      const n = Math.max(0, Math.min(koltuk - 1, parseInt(bot, 10) || 0));
      for (let i = 0; i < n; i++) m.botEkle();
      motor = m;
      saat = setInterval(() => { try { motor && motor.tik(); } catch (e) { console.error(e); } }, 200);
      return JSON.stringify({port: YEREL_PORT, adresler: []});
    } catch (e) {
      masaKapat();
      return JSON.stringify({hata: 'Masa açılamadı: ' + e.message});
    }
  }
  function cevapla(id, kod, metin) { setTimeout(() => G.__kopruCevap && G.__kopruCevap(id, kod, metin), 0); }
  function istek(id, yontem, adres, govde) {
    let u;
    try { u = new URL(adres); } catch (e) { cevapla(id, 0, ''); return; }
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') {
      if (!motor) { cevapla(id, 0, ''); return; }
      const a = ayristir(u.search.slice(1));
      Object.assign(a, ayristir(govde || ''));
      let r;
      try { r = yanitla(motor, yontem === 'POST' ? 'POST' : 'GET', u.pathname, a, true); } catch (e) { console.error(e); r = [500, '{}']; }
      cevapla(id, r[0], r[1]);
      return;
    }
    // başka bir telefondaki (Android) masa: doğrudan HTTP
    const ctl = G.AbortController ? new AbortController() : null;
    const zs = ctl ? setTimeout(() => ctl.abort(), 5000) : 0;
    fetch(adres, {method: yontem === 'POST' ? 'POST' : 'GET', body: yontem === 'POST' ? govde : undefined, cache: 'no-store',
      headers: yontem === 'POST' ? {'Content-Type': 'application/x-www-form-urlencoded'} : undefined, signal: ctl ? ctl.signal : undefined})
      .then(r => r.text().then(x => cevapla(id, r.status, x)))
      .catch(() => cevapla(id, 0, ''))
      .finally(() => clearTimeout(zs));
  }
  // Yerel ağ taraması tarayıcıda yapılamaz; iOS uygulaması varsa yerel tarafa sorar.
  function ara(id) {
    const n = G.webkit && G.webkit.messageHandlers && G.webkit.messageHandlers.ara;
    if (n) { try { n.postMessage(id); return; } catch (e) {} }
    setTimeout(() => G.__aramaCevap && G.__aramaCevap(id, ''), 1200);
  }

  G.YerelMotor = {Motor, yanitla, skor5, enIyi, omahaEnIyi, kategori, elAdi, ZAMAN, rnd};
  const yerelMod = !G.Kopru && (G.location.protocol !== 'http:' || /[?&]yerel=1\b/.test(G.location.search));
  if (yerelMod) {
    G.Kopru = {masaKur: (a, b, c, d, e, f) => masaKur2(a, b, c, d, e, f, ''), masaKur2, masaKapat, istek, ara, yerel: true};
  }
})(window);
