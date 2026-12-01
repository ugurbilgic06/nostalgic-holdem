/* Nostalgic Texas Hold'em — çevrim içi hesap ve bulut kayıt (Firebase, REST; SDK gerekmez).
 * FB.apiKey ve FB.projectId boşsa hesap bölümü görünmez, oyun eskisi gibi cihazda çalışır. */
(function () {
  'use strict';
  const FB = {apiKey: '', projectId: ''};
  const HAZIR = !!(FB.apiKey && FB.projectId);
  const KIMLIK = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const DB = () => 'https://firestore.googleapis.com/v1/projects/' + FB.projectId + '/databases/(default)/documents/';
  const ALANLAR = ['ad', 'av', 'foto', 'cuzdan', 'hediye', 'xp', 'bas', 'ark', 'ist', 'gorev', 'lig', 'koz', 'rehber', 'ses', 'sesAyar', 'hiz', 'hediyem', 'sut', 'yasal'];
  const HATA = {EMAIL_EXISTS: 'Bu e-posta ile zaten bir hesap var. Giriş yap.', EMAIL_NOT_FOUND: 'E-posta ya da şifre yanlış.', INVALID_PASSWORD: 'E-posta ya da şifre yanlış.',
    INVALID_LOGIN_CREDENTIALS: 'E-posta ya da şifre yanlış.', INVALID_EMAIL: 'E-posta adresi geçersiz.', MISSING_PASSWORD: 'Şifreni yaz.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.', USER_DISABLED: 'Bu hesap kapatılmış.', TOKEN_EXPIRED: 'Oturumun sona erdi, tekrar giriş yap.',
    CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Güvenlik için tekrar giriş yapman gerekiyor.'};
  const hataMetni = m => { m = String(m || ''); for (const k in HATA) if (m.indexOf(k) === 0) return HATA[k]; if (m.indexOf('WEAK_PASSWORD') === 0) return 'Şifre en az 6 karakter olmalı.'; return 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.'; };

  async function istekJ(url, yontem, govde, belirtec) {
    const h = {'Content-Type': 'application/json'};
    if (belirtec) h.Authorization = 'Bearer ' + belirtec;
    const r = await fetch(url, {method: yontem, headers: h, body: govde ? JSON.stringify(govde) : undefined, cache: 'no-store'});
    const t = await r.text();
    let j = {};
    try { j = t ? JSON.parse(t) : {}; } catch (e) {}
    if (!r.ok) { const e = new Error((j.error && (j.error.message || j.error.status)) || ('HTTP ' + r.status)); e.kod = r.status; throw e; }
    return j;
  }
  const hesap = () => v.hesap || null;
  function oturumKaydet(j) {
    v.hesap = Object.assign(v.hesap || {}, {uid: j.localId || j.user_id, email: j.email || (v.hesap && v.hesap.email), idToken: j.idToken || j.id_token,
      yenile: j.refreshToken || j.refresh_token, bitis: Date.now() + (parseInt(j.expiresIn || j.expires_in, 10) || 3600) * 1000});
    kaydet();
  }
  async function belirtec() {
    const h = hesap();
    if (!h) throw new Error('TOKEN_EXPIRED');
    if (h.bitis - Date.now() > 60000) return h.idToken;
    const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + FB.apiKey, {method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(h.yenile)});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 400) { cikis(true); } throw new Error((j.error && j.error.message) || 'TOKEN_EXPIRED'); }
    oturumKaydet(j);
    return v.hesap.idToken;
  }

  // ---- bulut kayıt ----
  function paket() { const o = {}; for (const k of ALANLAR) if (v[k] !== undefined) o[k] = v[k]; return o; }
  let sonYazilan = '';
  async function bulutYaz(zorla) {
    const h = hesap();
    if (!h || !HAZIR) return;
    const veri = JSON.stringify(paket());
    if (!zorla && veri === sonYazilan) return;
    const t = await belirtec();
    await istekJ(DB() + 'users/' + h.uid + '?key=' + FB.apiKey, 'PATCH', {fields: {
      veri: {stringValue: veri}, guncel: {integerValue: String(Date.now())}, ad: {stringValue: v.ad || ''}, kad: {stringValue: h.kad || ''}, sv: {integerValue: String(sv(v.xp))}}}, t);
    sonYazilan = veri;
    h.sonSenk = Date.now();
    kaydet();
    hesapCiz();
  }
  async function bulutOku() {
    const h = hesap(), t = await belirtec();
    try {
      const d = await istekJ(DB() + 'users/' + h.uid + '?key=' + FB.apiKey, 'GET', null, t);
      if (d.fields && d.fields.kad && d.fields.kad.stringValue && !h.kad) { h.kad = d.fields.kad.stringValue; kaydet(); }
      return d.fields && d.fields.veri ? JSON.parse(d.fields.veri.stringValue) : null;
    } catch (e) { if (e.kod === 404) return null; throw e; }
  }
  function bulutUygula(o) {
    const h = v.hesap;
    for (const k of ALANLAR) if (o[k] !== undefined) v[k] = o[k];
    v.hesap = h;
    kaydet();
    sonYazilan = JSON.stringify(paket());
    try { ustGuncelle(); kozUygula(); } catch (e) {}
  }
  const ozet = o => 'Seviye ' + sv(o.xp || 0) + ' · ' + tamSayi((o.cuzdan || 0)) + ' fasulye';
  async function girisSonrasi(yeni) {
    const bulut = yeni ? null : await bulutOku();
    if (!bulut) { await bulutYaz(true); tost('Hesabın hazır. İlerlemen artık bulutta saklanıyor.'); return; }
    const yerelBos = !(v.ist && v.ist.el) && !v.xp;
    if (yerelBos) { bulutUygula(bulut); tost('Hoş geldin! Kayıtlı ilerlemen yüklendi.'); return; }
    if (JSON.stringify(bulut) === JSON.stringify(paket())) { sonYazilan = JSON.stringify(bulut); return; }
    secim('Hangi kayıt kullanılsın?',
      'Hesabında kayıtlı: ' + ozet(bulut) + '.\nBu cihazda: ' + ozet(v) + '.\nSeçmediğin kayıt silinir.',
      'Hesaptakini yükle', () => { bulutUygula(bulut); tost('Hesabındaki ilerleme yüklendi.'); },
      'Bu cihazdakini sakla', () => { bulutYaz(true).then(() => tost('Bu cihazdaki ilerleme hesabına kaydedildi.')).catch(e => tost(hataMetni(e.message))); });
  }

  // ---- giriş / kayıt / çıkış / silme ----
  async function kayitOl(email, sifre, kad) {
    const kAnahtar = encodeURIComponent(kad.toLocaleLowerCase('tr'));
    const var_ = await istekJ(DB() + 'usernames/' + kAnahtar + '?key=' + FB.apiKey, 'GET').then(() => true, e => { if (e.kod === 404) return false; throw e; });
    if (var_) throw new Error('KAD_ALINMIS');
    const j = await istekJ(KIMLIK + 'signUp?key=' + FB.apiKey, 'POST', {email, password: sifre, returnSecureToken: true});
    oturumKaydet(j);
    try {
      await istekJ(DB() + 'usernames?documentId=' + kAnahtar + '&key=' + FB.apiKey, 'POST',
        {fields: {uid: {stringValue: j.localId}, ad: {stringValue: kad}}}, j.idToken);
    } catch (e) {
      await istekJ(KIMLIK + 'delete?key=' + FB.apiKey, 'POST', {idToken: j.idToken}).catch(() => {});
      v.hesap = null; kaydet();
      throw new Error(e.kod === 409 ? 'KAD_ALINMIS' : e.message);
    }
    v.hesap.kad = kad;
    v.ad = kad;
    kaydet();
    await girisSonrasi(true);
  }
  async function girisYap(email, sifre) {
    const j = await istekJ(KIMLIK + 'signInWithPassword?key=' + FB.apiKey, 'POST', {email, password: sifre, returnSecureToken: true});
    oturumKaydet(j);
    await girisSonrasi(false);
  }
  function cikis(sessiz) {
    v.hesap = null; kaydet(); sonYazilan = ''; hesapCiz();
    if (!sessiz) tost('Hesabından çıkış yaptın. İlerlemen bu cihazda kalıyor.');
  }
  async function hesapSil() {
    const h = hesap(), t = await belirtec();
    await istekJ(DB() + 'users/' + h.uid + '?key=' + FB.apiKey, 'DELETE', null, t).catch(() => {});
    if (h.kad) await istekJ(DB() + 'usernames/' + encodeURIComponent(h.kad.toLocaleLowerCase('tr')) + '?key=' + FB.apiKey, 'DELETE', null, t).catch(() => {});
    await istekJ(KIMLIK + 'delete?key=' + FB.apiKey, 'POST', {idToken: t});
    cikis(true);
    tost('Hesabın ve bulut kaydın silindi.');
  }

  // ---- arayüz ----
  function secim(baslik, metin, aEt, aFn, bEt, bFn) {
    $('secimBaslik').textContent = baslik; $('secimMetin').textContent = metin;
    $('secimA').textContent = aEt; $('secimB').textContent = bEt;
    $('secimA').onclick = () => { $('secimModal').hidden = true; aFn(); };
    $('secimB').onclick = () => { $('secimModal').hidden = true; bFn(); };
    $('secimModal').hidden = false;
  }
  function hesapCiz() {
    const A = $('hesapAlan');
    if (!A) return;
    A.hidden = !HAZIR;
    if (!HAZIR) return;
    const h = hesap();
    if (!h) {
      A.innerHTML = '<div class="hesapKutu"><b>Hesap</b><span>İlerlemeni kaybetmemek ve başka cihazda devam etmek için hesap aç.</span></div>';
      const b = document.createElement('button'); b.className = 'b sari tam'; b.textContent = 'Giriş yap / Hesap aç'; b.onclick = () => hesapAc('giris'); A.appendChild(b);
      return;
    }
    const ne = h.sonSenk ? new Date(h.sonSenk).toLocaleString('tr-TR', {hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short'}) : 'henüz yok';
    A.innerHTML = '<div class="hesapKutu"><b>' + esc(h.kad || v.ad || 'Hesabın') + '</b><span>' + esc(h.email || '') + '<br>Son bulut kaydı: ' + esc(ne) + '</span></div>' +
      '<div class="hesapDug"><button class="b gri" id="hsSenk">Şimdi kaydet</button><button class="b gri" id="hsCikis">Çıkış yap</button></div>' +
      '<button class="hesapSilLink" id="hsSil">Hesabımı sil</button>';
    $('hsSenk').onclick = () => bulutYaz(true).then(() => tost('İlerlemen buluta kaydedildi.')).catch(e => tost(hataMetni(e.message)));
    $('hsCikis').onclick = () => onay('<img src="a/ik3/ayarlar.webp" alt="" style="width:64px">', 'Çıkış yapılsın mı?', 'İlerlemen bu cihazda kalır; tekrar giriş yapınca eşitlenir.', 'Çıkış yap', () => bulutYaz(true).catch(() => {}).finally(() => cikis()));
    $('hsSil').onclick = () => onay('<img src="a/ik3/ayarlar.webp" alt="" style="width:64px">', 'Hesabın silinsin mi?', 'Hesabın, kullanıcı adın ve buluttaki tüm ilerlemen kalıcı olarak silinir. Bu cihazdaki ilerleme kalır. Bu işlem geri alınamaz.', 'Kalıcı olarak sil',
      () => hesapSil().catch(e => tost(hataMetni(e.message))));
  }
  let sekme = 'giris';
  function hesapAc(s) {
    sekme = s || sekme;
    secimCiz($('hesapSekme'), ['Giriş yap', 'Hesap aç'], sekme === 'giris' ? 0 : 1, i => hesapAc(i ? 'kayit' : 'giris'));
    $('hsKadSatir').hidden = sekme === 'giris'; $('hsOnaySatir').hidden = sekme === 'giris'; $('hsUnut').hidden = sekme !== 'giris';
    $('hsGonder').textContent = sekme === 'giris' ? 'Giriş yap' : 'Hesap aç';
    $('hsSifre').autocomplete = sekme === 'giris' ? 'current-password' : 'new-password';
    $('hsHata').textContent = ''; $('hsHata').classList.remove('ok');
    if (sekme === 'kayit' && !$('hsKad').value) $('hsKad').value = v.ad || '';
    $('hesapModal').hidden = false;
  }
  function kurulum() {
    if (!$('hesapModal')) return;
    $('hsGonder').onclick = async () => {
      const email = $('hsEposta').value.trim(), sifre = $('hsSifre').value, kad = $('hsKad').value.trim(), H = $('hsHata');
      H.textContent = '';
      if (sekme === 'kayit') {
        if (!/^[\p{L}\p{N}_.]{3,16}$/u.test(kad)) { H.textContent = 'Kullanıcı adı 3-16 harf ya da rakam olmalı (boşluk olmadan).'; return; }
        if (!$('hsOnay').checked) { H.textContent = 'Devam etmek için gizlilik bilgilendirmesini onayla.'; return; }
      }
      const b = $('hsGonder'); b.disabled = true; const eski = b.textContent; b.textContent = 'Bekle…';
      try {
        if (sekme === 'kayit') await kayitOl(email, sifre, kad); else await girisYap(email, sifre);
        $('hesapModal').hidden = true; $('hsSifre').value = ''; hesapCiz();
      } catch (e) { H.textContent = e.message === 'KAD_ALINMIS' ? 'Bu kullanıcı adı alınmış, başka bir ad dene.' : hataMetni(e.message); }
      finally { b.disabled = false; b.textContent = eski; }
    };
    $('hsUnut').onclick = async () => {
      const email = $('hsEposta').value.trim();
      if (!email) { $('hsHata').textContent = 'Önce e-posta adresini yaz.'; return; }
      try { await istekJ(KIMLIK + 'sendOobCode?key=' + FB.apiKey, 'POST', {requestType: 'PASSWORD_RESET', email}); $('hsHata').textContent = 'Şifre yenileme bağlantısı e-postana gönderildi.'; $('hsHata').classList.add('ok'); }
      catch (e) { $('hsHata').textContent = hataMetni(e.message); }
    };
    $('hsGizlilik').onclick = e => { e.preventDefault(); bilgiAc('gizlilik'); };
    hesapCiz();
    if (!HAZIR) return;
    try {
      YASAL.gizlilik[1] = YASAL.gizlilik[1].replace(/<p><b>Hesap açman gerekmez[^<]*<\/b><\/p>\s*<p>[^<]*<\/p>/,
        '<p><b>Hesap açmak isteğe bağlıdır.</b> Hesapsız oynarsan adın, avatarın, fasulye bakiyen, seviyen ve ayarların yalnızca kendi cihazında saklanır; uygulamayı silince bunlar da silinir.</p>' +
        '<p><b>Hesap açarsan:</b> e-posta adresin, kullanıcı adın, şifren (yalnızca şifrelenmiş olarak) ve oyun ilerlemen (ad, avatar, fasulye, seviye, istatistikler, görevler, lig ve ayarlar) Google Firebase hizmetinde saklanır. Bu sunucular yurt dışında olabilir; bu aktarım hesap açarken verdiğin açık rızaya dayanır. Bu veriler yalnızca hesabını çalıştırmak ve ilerlemeni cihazlar arasında taşımak için kullanılır; satılmaz, reklam için kullanılmaz.</p>' +
        '<p><b>Hesabını silmek:</b> Profil → Hesabımı sil ile hesabını, kullanıcı adını ve buluttaki tüm kaydını istediğin an kalıcı olarak silebilirsin. Rızanı geri almak da budur.</p>')
        .replace('Oyunda reklam, analiz, takip ya da üçüncü taraf hizmeti yoktur.', 'Oyunda reklam, analiz ya da takip yoktur. Kullanılan tek üçüncü taraf hizmet, yalnızca hesap açarsan devreye giren Google Firebase\'dir.');
      YASAL.kosul[1] = YASAL.kosul[1].replace('fasulyeli bir cihazı/profili', 'fasulyeli bir cihazı, profili ya da hesabı')
        .replace('Fasulye ve ilerleme cihazında tutulur; uygulama silinirse ya da cihaz değişirse geri getirilemeyebilir.', 'Hesap açmadıysan fasulye ve ilerleme yalnızca cihazında tutulur; uygulama silinirse ya da cihaz değişirse geri getirilemeyebilir. Hesap açtıysan ilerlemen bulutta da saklanır. Hesap kişiseldir; başkasına devredilemez, satılamaz.');
    } catch (e) {}
    setInterval(() => { if (hesap() && !document.hidden) bulutYaz(false).catch(() => {}); }, 45000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && hesap()) bulutYaz(false).catch(() => {}); });
    if (hesap()) bulutOku().then(b => { if (b) sonYazilan = JSON.stringify(b); }).catch(() => {});
  }
  window.Hesap = {hazir: HAZIR, ciz: hesapCiz, ac: hesapAc, yaz: bulutYaz};
  kurulum();
})();
