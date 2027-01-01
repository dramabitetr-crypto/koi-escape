// Gerçek Android'de (öykünücü) deneme: açılış, dokunma, Google'ın test reklamları (öykünücü kendiliğinden test cihazıdır)
const { _android: android } = require('playwright'); const fs = require('fs'), { execSync } = require('child_process');
const OYUN = process.env.OYUN, PKG = process.env.PAKET, C = 'cikti'; fs.mkdirSync(C, { recursive: true });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), sh = (k) => { try { return execSync('adb ' + k, { maxBuffer: 6e7 }).toString(); } catch (e) { return 'HATA ' + e.message.slice(0, 300); } };
let n = 0; const rapor = []; const yaz = (...a) => { const s = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); console.log(s); rapor.push(s); fs.writeFileSync(C + '/rapor.txt', rapor.join('\n')); };
const cek = async (ad) => { execSync(`adb exec-out screencap -p > ${C}/${String(++n).padStart(2, '0')}_${ad}.png`); };
const ustte = () => sh('shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').trim().slice(0, 170);
const kapat = async (ad) => {
  for (let i = 0; i < 16; i++) {
    const ust = ustte(); if (!/AdActivity|\.ads\./i.test(ust)) return yaz(ad, 'kapandı', i);
    sh('shell uiautomator dump /sdcard/u.xml'); const x = sh('shell cat /sdcard/u.xml'); const ds = [...x.matchAll(/<node[^>]*?>/g)].map((m) => m[0]);
    const h = ds.find((d) => /(text|content-desc)="(Close|close|Interstitial close button|Skip|X|✕|×|Continue|Close ad|Dismiss)[^"]*"|resource-id="[^"]*(close|dismiss)[^"]*"/i.test(d) && /bounds=/.test(d));
    if (h) { const [, a, b, c, d] = h.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).map(Number); yaz(ad, 'dokun', (a + c) / 2, (b + d) / 2); sh(`shell input tap ${(a + c) / 2} ${(b + d) / 2}`); } else if (i > 8) sh('shell input keyevent 4');
    await bekle(5000);
  }
  yaz(ad, 'KAPANMADI');
};
(async () => {
  const [d] = await android.devices(); yaz('cihaz', d.model(), sh('shell getprop ro.build.version.release').trim(), sh('shell wm size').trim());
  yaz('sürüm', (sh(`shell dumpsys package ${PKG}`).match(/versionName=[^\n]*/) || [])[0], 'izinler', (sh(`shell dumpsys package ${PKG}`).match(/(android\.permission\.(VIBRATE|INTERNET)|com\.google\.android\.gms\.permission\.AD_ID)(?=[:\s])/g) || []).filter((x, i, a) => a.indexOf(x) === i));
  sh('logcat -G 8M'); sh('logcat -c'); require('child_process').spawn('sh', ['-c', `adb logcat -b events -v time | grep --line-buffered -E 'am_kill|am_proc_died|am_crash|am_anr' > ${C}/olaylar.txt`], { detached: true, stdio: 'ignore' }).unref(); const t0 = Date.now(); yaz(sh(`shell am start -W -n ${PKG}/.MainActivity`).replace(/\n/g, ' ')); await bekle(9000); await cek('acilis');
  let s; for (let i = 0; i < 12 && !s; i++) { for (const x of d.webViews()) { if (x.pkg() !== PKG) continue; try { const p0 = await x.page(); for (const p of p0.context().pages()) if (/^https?:\/\/localhost/.test(p.url())) s = p; } catch (e) {} } if (!s) await bekle(2500); } if (!s) { yaz('SAYFA YOK', ustte()); fs.writeFileSync(C + '/logcat_ilk.txt', sh('logcat -d')); sh(`shell am start -n ${PKG}/.MainActivity`); await bekle(9000); for (const x of d.webViews()) { if (x.pkg() !== PKG) continue; try { const p0 = await x.page(); for (const q of p0.context().pages()) if (/^https?:\/\/localhost/.test(q.url())) s = q; } catch (e) {} } } if (!s) throw new Error('uygulama sayfası bulunamadı');
  s.on('pageerror', (e) => yaz('SAYFA HATASI', e.message)); s.on('console', (m) => m.type() === 'error' && yaz('KONSOL', m.text().slice(0, 300)));
  const E = (f, a) => s.evaluate(f, a);
  sh('shell uiautomator dump /sdcard/u.xml'); const wb = (sh('shell cat /sdcard/u.xml').match(/class="android.webkit.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/) || [0, 0, 0, 0, 0]).slice(1).map(Number), webUst = wb[1]; yaz('web alanı', wb, 'ekran', await E(() => [innerWidth, innerHeight, devicePixelRatio, kayit.dil, navigator.userAgent.match(/Chrome\/[\d.]+/)[0]]));
  const dokun = async (q) => { const k = await E((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2, devicePixelRatio] : null; }, q); if (!k) return yaz('YOK', q); sh(`shell input tap ${Math.round(k[0] * k[2])} ${Math.round(k[1] * k[2] + webUst)}`); await bekle(1300); };
  const reklamH = () => E(() => getComputedStyle(document.documentElement).getPropertyValue('--reklam').trim());
  const ustuste = (q) => E((q) => { const b = innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--reklam')) || 0); return [...document.querySelectorAll(q)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => { const r = e.getBoundingClientRect(); return r.height && r.bottom > b + 1; }).map((e) => e.id || e.className); }, q);
  for (let i = 0; i < 15 && !(parseFloat(await reklamH()) > 0); i++) await bekle(2000);
  await cek('ana_reklamli'); yaz('banner yüksekliği', await reklamH(), 'reklamın altında kalan düğme', await ustuste('#ana .btn'), 'ödüllü hazır', await E(() => odulluHazir()));
  await E(() => { window.__tik = []; for (const t of ['touchstart','touchend','click']) document.addEventListener(t, (e) => __tik.push([t, e.target.id || e.target.className || e.target.tagName, Math.round(performance.now())]), true); });
  for (let k = 1; k <= 6; k++) {
    for (let i = 0; i < 25 && !(await E(() => odulluHazir())); i++) await bekle(2000);
    await E((b) => { __tik.length = 0; kayit.seviye = b; bolumBaslat(b); kayit.altin = 0; canlar = 0; bitti = true; kaybet(); }, 20 + k); await bekle(k % 2 ? 900 : 2500);
    const once = await E(() => [odulluHazir(), document.querySelector('#devamBtn').textContent, getComputedStyle(document.querySelector('#kaybetOrtu .kart')).transform]);
    await dokun('#devamBtn'); await bekle(5000); const u = ustte(); await cek('odullu' + k); yaz('deneme', k, 'bekleme', k % 2 ? 900 : 2500, 'önce', once, 'açıldı', /AdActivity/.test(u));
    if (/AdActivity/.test(u)) { await bekle(32000); await kapat('ödüllü'); await bekle(1500); }
    yaz('sonuç', await E(() => [canlar, oyunda, document.querySelectorAll('.ortu.acik').length, odulluHazir(), __tik])); await cek('sonra' + k);
  }
  const l = sh('logcat -d'); fs.writeFileSync(C + '/logcat.txt', l); yaz('çökme', (l.match(/FATAL EXCEPTION[\s\S]{0,400}?Process: [^\n]*/g) || []).map((x) => x.split('Process: ').pop().slice(0, 80)).join(' ; ') || 0, (l.match(/ANR in[^\n]*/g) || []).map((x) => x.slice(0, 140)).join(' ; ') || 0); yaz('konsol', (l.match(/Capacitor\/Console[^\n]*(?:Error|error)[^\n]*/g) || []).slice(0, 12)); yaz('reklam hatası', (l.match(/[^\n]*(?:Ad failed to load|onAdFailedToLoad|INVALID_REQUEST|No fill)[^\n]*/g) || []).slice(0, 6).map((x) => x.slice(0, 220))); yaz('süre', Date.now() - t0);
  await d.close(); process.exit(0);
})().catch(async (e) => { yaz('TEST HATASI', e.stack.slice(0, 800)); try { await cek('hata'); fs.writeFileSync(C + '/logcat.txt', sh('logcat -d')); } catch (x) {} process.exit(1); });
