/* مقاسات الواجهات — تطبيق ويب (PWA) بالعربي. كل الحساب على الجهاز، بدون إنترنت أو خدمات مدفوعة. */
(function () {
  'use strict';
  var M = window.Measure;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $('#app');
  var S = { photos: [], cur: null, client: '', stack: [] };
  var settings = load('wj_settings', { name: '', phone: '', refLen: 1000, markerSide: 200 });

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v || d; } catch (e) { return d; } }
  function saveSettings() { try { localStorage.setItem('wj_settings', JSON.stringify(settings)); } catch (e) {} }
  function saveProject() { try { localStorage.setItem('wj_project', JSON.stringify({ photos: S.photos, client: S.client })); } catch (e) {} }
  (function restore() { var p = load('wj_project', null); if (p && p.photos) { S.photos = p.photos; S.client = p.client || ''; } })();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { e.classList.remove('on'); }, 2600); }
  function nf(n, d) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d || 0 }); }
  function cm(mm) { return nf(mm / 10, 0); }
  function m2(mm2) { return nf(mm2 / 1e6, 2); }
  function today() { var d = new Date(); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  var GRADE = { good: 'جيد', ok: 'مقبول', poor: 'ضعيف' };

  // ---------- التنقل ----------
  function go(view, arg, noPush) {
    if (!noPush && S.view) S.stack.push([S.view, S.arg]);
    S.view = view; S.arg = arg;
    var tt = $('#toast'); if (tt) tt.classList.remove('on');
    var titles = { home: 'مقاسات الواجهات', settings: 'بيانات الشغل', guide: 'إزاي تصوّر', mark: 'تحديد المقاسات', results: 'النتائج', export: 'التصدير' };
    $('#title').textContent = titles[view] || '';
    $('#backBtn').style.visibility = view === 'home' ? 'hidden' : 'visible';
    window.scrollTo(0, 0);
    views[view](arg);
  }
  $('#backBtn').onclick = function () { var p = S.stack.pop(); if (p) go(p[0], p[1], true); else go('home', null, true); };
  $('#menuBtn').onclick = function () { go('settings'); };

  var DISCLAIMER = 'المقاسات تقديرية من الصورة، وكل رقم معه هامش خطأ. مش مقاسات مساحة هندسية. أي حاجة هتتقص أو تتطلب لازم تتأكد بمتر أو ليزر.';

  // ---------- الشاشات ----------
  var views = {};

  views.home = function () {
    var ready = settings.name && settings.phone;
    var h = '';
    if (!ready) h += '<div class="warn">ابدأ بإدخال اسم صاحب الشغل ورقم تليفونه. هيظهروا على كل تقرير.</div><button class="btn" data-act="settings">بيانات الشغل</button>';
    h += '<div class="card"><h2>مشروع الواجهة</h2><label>اسم العميل أو الموقع (اختياري)</label><input id="client" value="' + esc(S.client) + '" placeholder="مثال: عمارة الحي الثالث"></div>';
    h += '<div class="card"><h2>١. الصور</h2>';
    h += '<button class="btn" data-act="guide"' + (ready ? '' : ' disabled') + '>طريقة التصوير (اقرأها مرة)</button>';
    h += '<div class="row"><button class="btn" data-act="cam-whole"' + (ready ? '' : ' disabled') + '>📷 صورة الواجهة كاملة</button><button class="btn sec" data-act="cam-close"' + (ready ? '' : ' disabled') + '>📷 لقطة قريبة</button></div>';
    h += '<button class="btn sec" data-act="pick">اختيار صورة من المعرض</button><input id="file" type="file" accept="image/*" hidden>';
    h += '<div class="photos">' + S.photos.map(function (p, i) { return '<img src="' + p.src + '" data-act="open" data-i="' + i + '" alt="صورة ' + (i + 1) + '">'; }).join('') + '</div>';
    if (S.photos.length) h += '<div class="note">دوس على صورة عشان تحدد عليها المقاسات.</div>';
    h += '</div>';
    if (S.photos.length) {
      h += '<div class="card"><h2>٢. النتائج والتصدير</h2><button class="btn" data-act="results">عرض الفتحات والمساحات</button><button class="btn sec" data-act="export">PDF ورسالة واتساب</button><button class="btn danger" data-act="reset">مشروع جديد (مسح الصور)</button></div>';
    }
    h += '<p class="note">' + DISCLAIMER + '</p>';
    app.innerHTML = h;
    var c = $('#client'); if (c) c.oninput = function () { S.client = c.value; saveProject(); };
  };

  views.settings = function () {
    app.innerHTML = '<div class="card"><h2>بيانات صاحب الشغل</h2><label>الاسم (هيظهر على التقرير)</label><input id="sn" value="' + esc(settings.name) + '" placeholder="الاسم">' +
      '<label>رقم التليفون / واتساب</label><input id="sp" type="tel" inputmode="tel" value="' + esc(settings.phone) + '" placeholder="01XXXXXXXXX"></div>' +
      '<div class="card"><h2>مقاسات المرجع</h2><label>طول الشريط أو العصاية المقاسة (مم)</label><input id="rl" type="number" inputmode="numeric" value="' + settings.refLen + '">' +
      '<label>ضلع المربع المطبوع / الماركر (مم)</label><input id="ms" type="number" inputmode="numeric" value="' + settings.markerSide + '">' +
      '<p class="note">ورقة A4 مقاسها 210×297 مم ومش محتاجة إدخال.</p></div>' +
      '<button class="btn" data-act="save-settings">حفظ</button>';
  };

  views.guide = function () {
    app.innerHTML = '<div class="card"><h2>خطوات التصوير</h2><ol class="steps">' +
      '<li><b>حط مرجع على الحيطة.</b> ورقة A4 أو مربع مطبوع أو عصاية مقاسة، مسطح على نفس مستوى الحيطة وقريب من الفتحات. مش على الأرض ولا بارز عن الحيطة.</li>' +
      '<li><b>قف قدام الحيطة بالظبط</b> مش بزاوية. على بعد حوالي ١٫٥ إلى ٢ مرة عرض الواجهة.</li>' +
      '<li><b>صوّر الواجهة كلها</b> مع هامش حواليها. خلّي الموبايل مستقيم، المؤشر الأخضر في الكاميرا بيقولك.</li>' +
      '<li><b>بعدين لقطة قريبة لكل دور</b> أو لكل مجموعة فتحات، والمرجع ظاهر فيها. اخلي كل لقطة تغطي جزء من اللي قبلها.</li>' +
      '<li><b>حدد على الصورة:</b> أركان المرجع الأربعة، بعدين أركان كل فتحة، وخط الأرضية لو عايز منسوب العتبة.</li></ol></div>' +
      '<div class="warn">أفضل دقة بتيجي من اللقطات القريبة. المرجع الصغير على واجهة كبيرة بيدي هامش خطأ كبير، والتطبيق هيحذرك.</div>' +
      '<button class="btn" data-act="cam-whole">ابدأ تصوير الواجهة كاملة</button>';
  };

  // ---------- الكاميرا ----------
  var cam = { stream: null, kind: 'whole', lvl: null, haveSensor: false };
  function openCam(kind) {
    cam.kind = kind;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('الكاميرا مش متاحة هنا. اختار صورة من المعرض.'); return pickFile(); }
    var d = document.createElement('div'); d.id = 'cam';
    d.innerHTML = '<div id="camTop"><button class="ghost" id="camX" aria-label="إغلاق">✕</button><span class="pill" id="camKind"></span></div><video id="vid" autoplay playsinline muted></video><div class="grid3"></div>' +
      '<div class="lvl"><div class="h" id="lvH"></div><div class="ring"></div><div class="dot" id="lvD"></div></div>' +
      '<div id="camBot"><div id="camMsg"></div><button class="shutter" id="shut" aria-label="التقاط"></button></div>';
    document.body.appendChild(d);
    $('#camKind').textContent = kind === 'whole' ? 'الواجهة كاملة' : 'لقطة قريبة';
    $('#camMsg').textContent = kind === 'whole' ? 'قف قدام الحيطة بالظبط. خلي الواجهة كلها وحواليها هامش، والمرجع ظاهر.' : 'قرّب على دور أو مجموعة فتحات والمرجع ظاهر جنبها.';
    $('#camX').onclick = closeCam;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }).then(function (st) {
      cam.stream = st; $('#vid').srcObject = st;
    }).catch(function () { closeCam(); toast('مفيش إذن للكاميرا. اسمح بالكاميرا أو اختار صورة من المعرض.'); });
    cam.haveSensor = false; cam.lvl = null;
    window.addEventListener('deviceorientation', onOri);
    cam.t0 = setTimeout(function () { if (!cam.haveSensor && $('#shut')) { $('#camMsg').textContent = 'حساس الميل مش شغال. التقط وهتتحسب هامش أكبر. اضبط الموبايل بعينك.'; } }, 1800);
    $('#shut').onclick = shoot;
  }
  function closeCam() {
    window.removeEventListener('deviceorientation', onOri); clearTimeout(cam.t0);
    if (cam.stream) cam.stream.getTracks().forEach(function (t) { t.stop(); }); cam.stream = null;
    var d = $('#cam'); if (d) d.remove();
  }
  function onOri(e) {
    if (e.beta == null) return;
    cam.haveSensor = true;
    var ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0, pitch, roll;
    if (ang === 0 || ang === 180) { pitch = e.beta - 90; roll = e.gamma; } else { pitch = Math.abs(e.gamma) - 90; roll = e.beta; }
    cam.lvl = Math.max(Math.abs(pitch), Math.abs(roll));
    var H = $('#lvH'), D = $('#lvD'), sh = $('#shut'), msg = $('#camMsg'); if (!H) return;
    H.style.transform = 'rotate(' + (-roll).toFixed(1) + 'deg)';
    D.style.transform = 'translate(' + Math.max(-60, Math.min(60, roll * 6)).toFixed(0) + 'px,' + Math.max(-60, Math.min(60, pitch * 6)).toFixed(0) + 'px)';
    var col = cam.lvl < 3 ? '#22c55e' : cam.lvl < 8 ? '#fbbf24' : '#ef4444';
    D.style.background = col; H.style.background = col;
    sh.disabled = cam.lvl >= 8;
    if (cam.lvl >= 8) msg.textContent = 'الموبايل مايل ' + cam.lvl.toFixed(0) + '°. اعدله لحد ما النقطة تبقى خضرا.';
    else if (cam.lvl >= 3) msg.textContent = 'ميل ' + cam.lvl.toFixed(0) + '°. تقدر تصوّر بس الهامش هيزيد. الأفضل تعدله.';
    else msg.textContent = 'مستقيم. صوّر.';
  }
  function shoot() {
    var v = $('#vid'); if (!v || !v.videoWidth) return;
    var c = document.createElement('canvas'), s = Math.min(1, 2000 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    var lv = cam.lvl; closeCam();
    addPhoto(c, cam.kind, lv, 'camera');
  }
  function pickFile() { var f = $('#file'); if (!f) { f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'file'; f.hidden = true; document.body.appendChild(f); } f.onchange = function () { if (f.files[0]) fromFile(f.files[0]); f.value = ''; }; f.click(); }
  function fromFile(file) {
    var img = new Image(); img.onload = function () {
      var s = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      addPhoto(c, S.photos.length ? 'close' : 'whole', null, 'gallery');
    }; img.src = URL.createObjectURL(file);
  }
  function addPhoto(canvas, kind, lv, source) {
    var p = { id: 'p' + Date.now(), src: canvas.toDataURL('image/jpeg', 0.85), w: canvas.width, h: canvas.height, kind: kind, levelDev: lv, source: source,
      refType: 'a4p', ref: [], base: [], facade: [], ops: [], pending: {} };
    S.photos.push(p); saveProject(); go('mark', S.photos.length - 1);
  }

  // ---------- التحديد على الصورة ----------
  var markState = { mode: 'ref', drag: null, img: null, zoom: 1 };
  var MODES = { ref: 'المرجع', base: 'الأرضية', facade: 'الواجهة', op: 'فتحة' };

  function orderQuad(q) {
    var s = q.slice().sort(function (a, b) { return a[1] - b[1]; });
    var top = s.slice(0, 2).sort(function (a, b) { return a[0] - b[0]; });
    var bot = s.slice(2).sort(function (a, b) { return a[0] - b[0]; });
    return [top[0], top[1], bot[1], bot[0]];
  }
  function need(p, mode) { return mode === 'ref' ? (p.refType === 'stick' ? 2 : 4) : mode === 'base' ? 2 : 4; }
  function refMm(p) {
    if (p.refType === 'a4p') return [210, 297];
    if (p.refType === 'a4l') return [297, 210];
    if (p.refType === 'marker') return [p.refLen || settings.markerSide, p.refLen || settings.markerSide];
    return [p.refLen || settings.refLen, 0];
  }
  function instruction(p, mode) {
    var n = (p.pending[mode] || []).length, t = need(p, mode);
    var text = {
      ref: p.refType === 'stick' ? 'دوس على أول وآخر نقطة في العصاية المقاسة.' : 'دوس على أركان المرجع الأربعة (أي ترتيب).',
      base: 'دوس على نقطتين على خط الأرضية (أو الرصيف) علشان منسوب العتبة. ده اختياري.',
      facade: 'دوس على أركان الواجهة الأربعة علشان المساحة الصافية. اختياري.',
      op: 'دوس على أركان الفتحة الأربعة (حرف الفتحة من جوه).'
    }[mode];
    return text + ' (' + n + '/' + t + ')';
  }

  views.mark = function (i) {
    var p = S.photos[i]; if (!p) return go('home', null, true);
    S.cur = i; markState.mode = markState.mode || 'ref';
    var done = { ref: p.ref.length >= need(p, 'ref'), base: p.base.length === 2, facade: p.facade.length === 4 };
    if (!done.ref) markState.mode = 'ref';
    var h = '<div class="card"><div class="row"><div><label>نوع المرجع</label><select id="rt"><option value="a4p"' + (p.refType === 'a4p' ? ' selected' : '') + '>A4 طولي (٢١٠×٢٩٧)</option><option value="a4l"' + (p.refType === 'a4l' ? ' selected' : '') + '>A4 عرضي (٢٩٧×٢١٠)</option><option value="marker"' + (p.refType === 'marker' ? ' selected' : '') + '>مربع مطبوع</option><option value="stick"' + (p.refType === 'stick' ? ' selected' : '') + '>عصاية / شريط</option></select></div>';
    if (p.refType === 'marker' || p.refType === 'stick') h += '<div><label>الطول (مم)</label><input id="rl" type="number" inputmode="numeric" value="' + (p.refLen || (p.refType === 'marker' ? settings.markerSide : settings.refLen)) + '"></div>';
    h += '</div></div>';
    h += '<div class="row" id="modes">' + ['ref', 'base', 'facade', 'op'].map(function (m) { return '<button class="btn ' + (markState.mode === m ? '' : 'sec') + '" style="padding:10px 4px;font-size:14px" data-act="mode" data-m="' + m + '">' + MODES[m] + '</button>'; }).join('') + '</div>';
    h += '<div class="row" style="margin-bottom:6px"><button class="btn sec" style="padding:8px;margin:0" data-act="zoom" data-z="1">تكبير ×١</button><button class="btn sec" style="padding:8px;margin:0" data-act="zoom" data-z="2">×٢</button><button class="btn sec" style="padding:8px;margin:0" data-act="zoom" data-z="3">×٣</button></div><div class="stage" id="stage" style="' + (markState.zoom > 1 ? 'overflow:auto;max-height:68vh;touch-action:pan-x pan-y' : '') + '"><canvas id="cv" width="' + p.w + '" height="' + p.h + '" style="width:' + (100 * (markState.zoom || 1)) + '%"></canvas><canvas id="loupe" width="110" height="110"></canvas></div>';
    h += '<div class="note" id="ins" style="margin:8px 0;font-size:14px;color:#f3f4f6"></div>';
    h += '<div class="row"><button class="btn sec" data-act="undo">تراجع</button><button class="btn sec" data-act="skipmode">تخطي</button><button class="btn danger" data-act="delphoto">حذف الصورة</button></div>';
    h += '<div class="note">الأركان ممكن تتحرك: اسحب أي نقطة لتظبيطها. ' + (p.ops.length ? 'الفتحات المحددة: ' + p.ops.length + '.' : '') + '</div>';
    h += '<button class="btn" data-act="results">عرض النتائج</button>';
    app.innerHTML = h;
    markState.img = new Image(); markState.img.onload = function () { draw(); }; markState.img.src = p.src;
    $('#ins').textContent = instruction(p, markState.mode);
    bindStage(p);
    $('#rt').onchange = function () { p.refType = this.value; p.ref = []; p.pending.ref = []; markState.mode = 'ref'; saveProject(); views.mark(i); };
    var rl = $('#rl'); if (rl) rl.onchange = function () { p.refLen = parseFloat(this.value) || 0; saveProject(); };
  };

  function allPoints(p) {
    var out = [];
    p.ref.forEach(function (q, k) { out.push([p.ref, k]); });
    p.base.forEach(function (q, k) { out.push([p.base, k]); });
    p.facade.forEach(function (q, k) { out.push([p.facade, k]); });
    p.ops.forEach(function (o) { o.quad.forEach(function (q, k) { out.push([o.quad, k]); }); });
    Object.keys(p.pending).forEach(function (m) { p.pending[m].forEach(function (q, k) { out.push([p.pending[m], k]); }); });
    return out;
  }
  function draw() {
    var p = S.photos[S.cur], cv = $('#cv'); if (!p || !cv || !markState.img.complete) return;
    paintAnnotated(cv.getContext('2d'), markState.img, p, true);
  }
  // يرسم الصورة بالعلامات. forEdit = يرسم النقاط المعلقة
  function paintAnnotated(ctx, img, p, forEdit) {
    var sc = p.w / 360, lw = Math.max(2, sc * 1.3), r = Math.max(5, sc * 3.4);
    ctx.drawImage(img, 0, 0, p.w, p.h);
    function poly(q, col, fill) { if (q.length < 2) return; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (var k = 1; k < q.length; k++) ctx.lineTo(q[k][0], q[k][1]); if (q.length > 2) ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); }
    function dots(q, col) { q.forEach(function (pt) { ctx.beginPath(); ctx.arc(pt[0], pt[1], r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke(); }); }
    function label(t, pt) { ctx.font = 'bold ' + Math.round(sc * 9) + 'px sans-serif'; ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.lineWidth = sc * 2.5; ctx.strokeStyle = '#000'; ctx.strokeText(t, pt[0], pt[1]); ctx.fillStyle = '#fde047'; ctx.fillText(t, pt[0], pt[1]); }
    if (p.facade.length === 4) poly(p.facade, '#fb923c');
    if (p.ref.length >= 2) poly(p.ref, '#22d3ee', 'rgba(34,211,238,.18)');
    if (p.base.length === 2) poly(p.base, '#4ade80');
    p.ops.forEach(function (o, k) {
      poly(o.quad, '#fde047', 'rgba(253,224,71,.18)');
      var cx = (o.quad[0][0] + o.quad[1][0] + o.quad[2][0] + o.quad[3][0]) / 4, cy = (o.quad[0][1] + o.quad[1][1] + o.quad[2][1] + o.quad[3][1]) / 4;
      label(String(k + 1), [cx, cy + sc * 3]);
    });
    if (forEdit) {
      dots(p.ref, '#22d3ee'); dots(p.base, '#4ade80'); dots(p.facade, '#fb923c');
      p.ops.forEach(function (o) { dots(o.quad, '#fde047'); });
      Object.keys(p.pending).forEach(function (m) { poly(p.pending[m], '#f87171'); dots(p.pending[m], '#f87171'); });
    }
  }
  function bindStage(p) {
    var st = $('#stage'), cv = $('#cv'), lp = $('#loupe');
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * p.w / r.width, (e.clientY - r.top) * p.h / r.height, p.w / r.width]; }
    function showLoupe(pt) {
      var c = lp.getContext('2d'), z = 3, half = 55 / z * (p.w / cv.getBoundingClientRect().width);
      lp.style.display = 'block'; c.fillStyle = '#000'; c.fillRect(0, 0, 110, 110);
      c.drawImage(cv, pt[0] - half, pt[1] - half, half * 2, half * 2, 0, 0, 110, 110);
      c.strokeStyle = '#f5b700'; c.lineWidth = 1; c.beginPath(); c.moveTo(55, 0); c.lineTo(55, 110); c.moveTo(0, 55); c.lineTo(110, 55); c.stroke();
    }
    var z = markState.zoom || 1, down = null;
    st.onpointerdown = function (e) {
      var pt = pos(e);
      if (z > 1) { down = [e.clientX, e.clientY]; return; }
      e.preventDefault(); st.setPointerCapture(e.pointerId);
      beginAt(pt);
    };
    function beginAt(pt) {
      var m = markState.mode, pd = p.pending[m] || [], collecting = pd.length > 0 && pd.length < need(p, m), best = null, bd = (collecting ? 10 : 18) * pt[2];
      (collecting ? pd.map(function (q, k) { return [pd, k]; }) : allPoints(p)).forEach(function (a) { var d = Math.hypot(a[0][a[1]][0] - pt[0], a[0][a[1]][1] - pt[1]); if (d < bd) { bd = d; best = a; } });
      if (best) { markState.drag = best; showLoupe(pt); return; }
      p.pending[m] = p.pending[m] || [];
      p.pending[m].push([pt[0], pt[1]]); markState.drag = [p.pending[m], p.pending[m].length - 1];
      draw(); showLoupe(pt);
    }
    st.onpointermove = function (e) {
      if (!markState.drag) return; var pt = pos(e), a = markState.drag; a[0][a[1]] = [Math.max(0, Math.min(p.w, pt[0])), Math.max(0, Math.min(p.h, pt[1]))]; draw(); showLoupe(a[0][a[1]]);
    };
    function end() {
      if (!markState.drag) return; markState.drag = null; lp.style.display = 'none'; markState.fresh = false;
      commit(p); draw(); saveProject();
    }
    st.onpointerup = function (e) {
      if (z > 1) { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) { beginAt(pos(e)); end(); } down = null; return; }
      end();
    };
    st.onpointercancel = function () { down = null; if (z === 1) end(); };
  }
  function commit(p) {
    var m = markState.mode, pend = p.pending[m] || [], n = need(p, m);
    if (pend.length >= n) {
      var q = pend.slice(0, n);
      if (m === 'ref') p.ref = n === 4 ? orderQuad(q) : q;
      else if (m === 'base') p.base = q;
      else if (m === 'facade') p.facade = orderQuad(q);
      else if (m === 'op') p.ops.push({ quad: orderQuad(q), ov: {} });
      p.pending[m] = [];
      if (m === 'ref') { markState.mode = 'op'; toast('المرجع اتحدد. دلوقتي حدد الفتحات.'); refreshMark(p); }
      else if (m === 'op') toast('فتحة ' + p.ops.length + ' اتضافت. كمّل أو دوس عرض النتائج.');
      else if (m === 'base') { markState.mode = 'op'; refreshMark(p); }
      else if (m === 'facade') { markState.mode = 'op'; refreshMark(p); }
    }
    var ins = $('#ins'); if (ins) ins.textContent = instruction(p, markState.mode);
  }
  function refreshMark(p) { var y = window.scrollY; views.mark(S.cur); window.scrollTo(0, y); }

  // ---------- الحساب ----------
  function compute(p) {
    var res = { ok: false, ops: [], facadeArea: null };
    var need4 = p.refType !== 'stick';
    if (need4 ? p.ref.length !== 4 : p.ref.length !== 2) return res;
    var dims = refMm(p), H = null, k = 0, refPx, rtype = p.refType === 'marker' ? 'marker' : p.refType === 'stick' ? 'stick' : 'a4', angle = 0, refSz;
    if (need4) {
      H = M.calibrateRect(p.ref, dims[0], dims[1]); if (!H) return res;
      var q = p.ref, t = M.dist(q[0], q[1]), b = M.dist(q[3], q[2]), l = M.dist(q[0], q[3]), r = M.dist(q[1], q[2]);
      refPx = Math.min((t + b) / 2, (l + r) / 2); refSz = Math.max((t + b) / 2, (l + r) / 2);
      angle = Math.max(Math.abs(t - b) / ((t + b) / 2), Math.abs(l - r) / ((l + r) / 2));
      k = (dims[0] * dims[1]) ? Math.sqrt(dims[0] * dims[1]) / Math.sqrt(((t + b) / 2) * ((l + r) / 2)) : 0;
    } else {
      var px = M.dist(p.ref[0], p.ref[1]); if (px < 1 || !dims[0]) return res;
      k = dims[0] / px; refPx = px; refSz = px;
    }
    res.ok = true; res.mmPerPx = k;
    var rc = need4 ? [(p.ref[0][0] + p.ref[2][0]) / 2, (p.ref[0][1] + p.ref[2][1]) / 2] : [(p.ref[0][0] + p.ref[1][0]) / 2, (p.ref[0][1] + p.ref[1][1]) / 2];
    var lv = p.levelDev == null ? 4 : p.levelDev;
    var base = p.base.length === 2 ? p.base : null;
    p.ops.forEach(function (o, idx) {
      var m, w, h, sill = null;
      if (need4) { m = M.opening(H, o.quad, base); w = m.w; h = m.h; sill = m.sill; }
      else { var d = M.axisDims(o.quad, k); w = d.w; h = d.h; sill = M.axisSill(o.quad, base, k); }
      var oc = [(o.quad[0][0] + o.quad[2][0]) / 2, (o.quad[0][1] + o.quad[2][1]) / 2];
      var far = M.dist(rc, oc) / refSz;
      var opt = function (v, ov) { return { refType: rtype, refPx: refPx, levelDev: lv, distFactor: far, angleFactor: angle, mmPerPx: k, confirmed: ov != null }; };
      var ow = o.ov && o.ov.w, oh = o.ov && o.ov.h, os = o.ov && o.ov.s;
      var W = ow != null ? ow : w, Hh = oh != null ? oh : h, Sl = os != null ? os : sill;
      var mw = M.marginFor(W, opt(W, ow)), mh = M.marginFor(Hh, opt(Hh, oh)), ms = Sl != null ? M.marginFor(Sl, opt(Sl, os)) : null;
      var worst = M.worstMargin([mw, mh, ms]);
      var rank = { good: 0, ok: 1, poor: 2 };
      var grade = [mw, mh, ms].filter(Boolean).reduce(function (a, x) { return rank[x.grade] > rank[a] ? x.grade : a; }, 'good');
      res.ops.push({ n: idx + 1, w: W, h: Hh, sill: Sl, mw: mw, mh: mh, ms: ms, grade: grade, flag: grade === 'poor' || (worst && worst.mm > 45),
        area: W * Hh, areaErr: W * Hh * (mw.pct + mh.pct) / 100, ov: o.ov || {}, estW: w, estH: h, photo: p });
    });
    if (p.facade.length === 4 && need4) { var pts = M.planePoints(H, p.facade); res.facadeArea = M.polygonArea(pts); res.facadeErr = res.facadeArea * 2 * (refPx < 120 ? 4.5 : 2.5) / 100; }
    return res;
  }
  function aggregate() {
    var rows = [], facade = 0, facadeErr = 0, hasFacade = false;
    S.photos.forEach(function (p, pi) { var c = compute(p); c.ops.forEach(function (o) { o.pi = pi; rows.push(o); }); if (c.facadeArea) { facade += c.facadeArea; facadeErr += c.facadeErr; hasFacade = true; } });
    rows.forEach(function (r, i) { r.idx = i + 1; });
    var area = rows.reduce(function (a, r) { return a + r.area; }, 0), err = rows.reduce(function (a, r) { return a + r.areaErr; }, 0);
    return { rows: rows, area: area, areaErr: err, facade: hasFacade ? facade : null, facadeErr: facadeErr, net: hasFacade ? facade - area : null, netErr: facadeErr + err };
  }

  views.results = function () {
    var A = aggregate();
    if (!A.rows.length) { app.innerHTML = '<div class="warn">لسه مفيش فتحات متحددة. افتح صورة وحدد المرجع وبعدها الفتحات.</div><button class="btn" data-act="home">رجوع</button>'; return; }
    var poor = A.rows.filter(function (r) { return r.flag; }).length;
    var h = '<div class="sum"><div>إجمالي الفتحات<b>' + A.rows.length + '</b></div><div>مساحة الفتحات<b><bdi>' + m2(A.area) + '</bdi> م²</b><span class="note">± <bdi>' + m2(A.areaErr) + '</bdi></span></div>' +
      (A.facade ? '<div>مساحة الواجهة<b><bdi>' + m2(A.facade) + '</bdi> م²</b><span class="note">± <bdi>' + m2(A.facadeErr) + '</bdi></span></div><div>صافي الحجر (تقديري)<b><bdi>' + m2(A.net) + '</bdi> م²</b><span class="note">± <bdi>' + m2(A.netErr) + '</bdi></span></div>' : '<div style="grid-column:1/3" class="note">حدد أركان الواجهة (تبويب الواجهة) علشان تظهر المساحة الصافية.</div>') + '</div>';
    if (poor) h += '<div class="warn">⚠ ' + poor + ' قياس هامش الخطأ فيه كبير. أعد قياسه بمتر أو ليزر واكتب القراءة تحته.</div>';
    h += '<div class="warn">' + DISCLAIMER + '</div>';
    A.rows.forEach(function (r) {
      h += '<div class="card"><h2>فتحة ' + r.idx + ' <span class="pill g-' + r.grade + '">' + GRADE[r.grade] + '</span></h2>' +
        '<table><tr><th></th><th>القيمة</th><th>الهامش</th></tr>' +
        '<tr><td>العرض</td><td><bdi>' + cm(r.w) + '</bdi> سم</td><td><bdi>±' + Math.ceil(r.mw.mm / 10) + '</bdi> سم <bdi>(' + nf(r.mw.pct, 1) + '%)</bdi></td></tr>' +
        '<tr><td>الارتفاع</td><td><bdi>' + cm(r.h) + '</bdi> سم</td><td><bdi>±' + Math.ceil(r.mh.mm / 10) + '</bdi> سم <bdi>(' + nf(r.mh.pct, 1) + '%)</bdi></td></tr>' +
        '<tr><td>منسوب العتبة</td><td>' + (r.sill != null ? '<bdi>' + cm(r.sill) + '</bdi> سم' : '—') + '</td><td>' + (r.ms ? '<bdi>±' + Math.ceil(r.ms.mm / 10) + '</bdi> سم' : '') + '</td></tr></table>';
      if (r.flag) h += '<div class="warn">⚠ الهامش كبير. قيسها بمتر أو ليزر.</div>';
      h += '<div class="row"><div><label>ليزر: العرض (سم)</label><input type="number" inputmode="decimal" data-ov="w" data-pi="' + r.pi + '" data-oi="' + (r.n - 1) + '" value="' + (r.ov.w != null ? r.ov.w / 10 : '') + '"></div>' +
        '<div><label>الارتفاع</label><input type="number" inputmode="decimal" data-ov="h" data-pi="' + r.pi + '" data-oi="' + (r.n - 1) + '" value="' + (r.ov.h != null ? r.ov.h / 10 : '') + '"></div>' +
        '<div><label>العتبة</label><input type="number" inputmode="decimal" data-ov="s" data-pi="' + r.pi + '" data-oi="' + (r.n - 1) + '" value="' + (r.ov.s != null ? r.ov.s / 10 : '') + '"></div></div>' +
        '<div class="note">القراءة اللي بتكتبها بتحل محل التقدير (هامش ±٢ مم).</div>';
      h += '<button class="btn sec" style="padding:8px" data-act="delop" data-pi="' + r.pi + '" data-oi="' + (r.n - 1) + '">حذف الفتحة</button></div>';
    });
    h += '<button class="btn" data-act="export">PDF ورسالة واتساب</button>';
    app.innerHTML = h;
    app.querySelectorAll('[data-ov]').forEach(function (inp) {
      inp.onchange = function () {
        var o = S.photos[+inp.dataset.pi].ops[+inp.dataset.oi]; o.ov = o.ov || {};
        var v = parseFloat(inp.value); if (isNaN(v) || v <= 0) delete o.ov[inp.dataset.ov]; else o.ov[inp.dataset.ov] = v * 10;
        saveProject(); var y = window.scrollY; views.results(); window.scrollTo(0, y);
      };
    });
  };

  // ---------- التصدير ----------
  function waText(A) {
    var L = [];
    L.push('*تقرير مقاسات واجهة*');
    if (S.client) L.push('الموقع: ' + S.client);
    L.push('التاريخ: ' + today());
    L.push('المهندس/الفني: ' + settings.name + ' - ' + settings.phone);
    L.push('');
    A.rows.forEach(function (r) {
      L.push('فتحة ' + r.idx + ': عرض ' + cm(r.w) + ' (±' + Math.ceil(r.mw.mm / 10) + ') × ارتفاع ' + cm(r.h) + ' (±' + Math.ceil(r.mh.mm / 10) + ') سم' + (r.sill != null ? '، عتبة ' + cm(r.sill) + ' سم' : '') + (r.flag ? ' ⚠ يتأكد بمتر' : '') + (r.ov.w != null || r.ov.h != null ? ' (ليزر)' : ''));
    });
    L.push('');
    L.push('مساحة الفتحات: ' + m2(A.area) + ' م² (±' + m2(A.areaErr) + ')');
    if (A.facade) { L.push('مساحة الواجهة: ' + m2(A.facade) + ' م² (±' + m2(A.facadeErr) + ')'); L.push('صافي الحجر التقديري: ' + m2(A.net) + ' م² (±' + m2(A.netErr) + ')'); }
    L.push('');
    L.push('تنبيه: ' + DISCLAIMER);
    return L.join('\n');
  }

  views.export = function () {
    var A = aggregate();
    if (!A.rows.length) { app.innerHTML = '<div class="warn">مفيش فتحات للتصدير. حدد الفتحات الأول.</div>'; return; }
    app.innerHTML = '<div class="card"><h2>التقرير</h2><p>' + A.rows.length + ' فتحة، مساحة الفتحات ' + m2(A.area) + ' م².</p><p class="note">التقرير بيتكتب عليه: ' + esc(settings.name) + ' - ' + esc(settings.phone) + ' والتاريخ والصورة والجدول.</p>' +
      '<button class="btn" data-act="pdf">تحميل PDF</button><button class="btn" data-act="sharepdf">مشاركة PDF على واتساب</button>' +
      '<label>رقم العميل (اختياري، علشان الرسالة تروحله)</label><input id="cp" type="tel" inputmode="tel" placeholder="01XXXXXXXXX">' +
      '<button class="btn sec" data-act="wa">إرسال رسالة واتساب</button></div>' +
      '<div class="card"><h2>معاينة الرسالة</h2><pre id="pv" style="white-space:pre-wrap;font-family:inherit;font-size:14px;margin:0"></pre></div>';
    $('#pv').textContent = waText(A);
  };

  // رسم صفحات التقرير على canvas ثم PDF بدون مكتبات
  var PW = 1240, PH = 1754;
  function newPage() { var c = document.createElement('canvas'); c.width = PW; c.height = PH; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, PW, PH); x.direction = 'rtl'; x.textAlign = 'right'; return [c, x]; }
  var FONT = 'system-ui,"Segoe UI",Tahoma,"Noto Naskh Arabic","Noto Sans Arabic",sans-serif';
  function pageHeader(x, A) {
    x.fillStyle = '#1f2a37'; x.fillRect(0, 0, PW, 190);
    x.fillStyle = '#f5b700'; x.fillRect(0, 190, PW, 8);
    x.direction = 'rtl'; x.textAlign = 'right';
    x.fillStyle = '#fff'; x.font = 'bold 54px ' + FONT; x.fillText(settings.name || '—', PW - 60, 85);
    x.fillStyle = '#f5b700'; x.font = 'bold 40px ' + FONT; x.direction = 'ltr'; x.textAlign = 'right'; x.fillText(settings.phone || '', PW - 60, 150);
    x.direction = 'rtl'; x.fillStyle = '#fff'; x.font = '34px ' + FONT; x.textAlign = 'left'; x.fillText('تقرير مقاسات واجهة', 60, 80); x.font = '30px ' + FONT; x.fillText(today(), 60, 135);
    x.textAlign = 'right';
  }
  function footer(x, n, total) { x.fillStyle = '#7a1d1d'; x.font = '24px ' + FONT; x.direction = 'rtl'; x.textAlign = 'right'; wrap(x, DISCLAIMER, PW - 60, PH - 80, PW - 120, 32); x.fillStyle = '#666'; x.textAlign = 'left'; x.fillText(n + '/' + total, 60, PH - 30); x.textAlign = 'right'; }
  function wrap(x, text, xr, y, maxW, lh) {
    var words = text.split(' '), line = '', yy = y;
    words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { x.fillText(line, xr, yy); yy += lh; line = w; } else line = t; });
    if (line) { x.fillText(line, xr, yy); yy += lh; } return yy;
  }
  function buildPages(A) {
    return new Promise(function (resolve) {
      var pages = [], first = newPage(), x = first[1];
      pageHeader(x, A); pages.push(first[0]);
      var y = 250; x.fillStyle = '#111'; x.font = 'bold 36px ' + FONT;
      if (S.client) { x.fillText('الموقع: ' + S.client, PW - 60, y); y += 56; }
      // صورة أولى + العلامات
      var p = S.photos.filter(function (q) { return q.ops.length || q.ref.length; })[0] || S.photos[0];
      var img = new Image();
      img.onload = function () {
        var tmp = document.createElement('canvas'); tmp.width = p.w; tmp.height = p.h; paintAnnotated(tmp.getContext('2d'), img, p, false);
        var mw = PW - 120, mh = 760, s = Math.min(mw / p.w, mh / p.h), dw = p.w * s, dh = p.h * s;
        x.drawImage(tmp, (PW - dw) / 2, y, dw, dh); y += dh + 40;
        x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#111'; x.font = 'bold 36px ' + FONT;
        var lines = [['عدد الفتحات', A.rows.length], ['مساحة الفتحات (م²)', m2(A.area) + '  ±' + m2(A.areaErr)]];
        if (A.facade) { lines.push(['مساحة الواجهة (م²)', m2(A.facade) + '  ±' + m2(A.facadeErr)]); lines.push(['صافي الحجر التقديري (م²)', m2(A.net) + '  ±' + m2(A.netErr)]); }
        lines.forEach(function (l) { x.font = '34px ' + FONT; x.fillStyle = '#444'; x.textAlign = 'right'; x.fillText(l[0], PW - 60, y); x.font = 'bold 34px ' + FONT; x.fillStyle = '#111'; x.textAlign = 'left'; x.direction = 'ltr'; x.fillText(String(l[1]), 60 + 380, y); x.direction = 'rtl'; y += 52; });
        // الجداول
        var cur = first, cx = x, cy = 0;
        function startRows(ctx, yy) {
          ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.fillStyle = '#1f2a37'; ctx.fillRect(40, yy, PW - 80, 56);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 26px ' + FONT;
          var cols = colX(); ['#', 'العرض سم', '±', 'الارتفاع سم', '±', 'العتبة سم', 'الحالة'].forEach(function (t, i) { ctx.fillText(t, cols[i], yy + 38); });
          return yy + 56;
        }
        function colX() { return [PW - 80, PW - 215, PW - 345, PW - 485, PW - 615, PW - 760, 190]; }
        var ty = y + 20; if (ty + 160 > PH - 150) { var np = newPage(); pageHeader(np[1], A); pages.push(np[0]); cx = np[1]; ty = 240; }
        ty = startRows(cx, ty);
        A.rows.forEach(function (r, i) {
          if (ty + 70 > PH - 140) { var np2 = newPage(); pageHeader(np2[1], A); pages.push(np2[0]); cx = np2[1]; ty = startRows(cx, 240); }
          cx.fillStyle = i % 2 ? '#f3f4f6' : '#fff'; cx.fillRect(40, ty, PW - 80, 66);
          cx.fillStyle = '#111'; cx.font = '28px ' + FONT; cx.direction = 'ltr'; cx.textAlign = 'center';
          var c = colX(), mg = Math.max(r.mw.mm, r.mh.mm);
          var lz = (r.ov.w != null ? 'L' : '');
          cx.fillText(String(r.idx), c[0], ty + 44);
          cx.fillText(cm(r.w), c[1], ty + 44); cx.fillText(String(Math.ceil(r.mw.mm / 10)), c[2], ty + 44);
          cx.fillText(cm(r.h), c[3], ty + 44); cx.fillText(String(Math.ceil(r.mh.mm / 10)), c[4], ty + 44);
          cx.fillText(r.sill != null ? cm(r.sill) : '—', c[5], ty + 44);
          cx.direction = 'rtl'; cx.fillStyle = r.grade === 'good' ? '#15803d' : r.grade === 'ok' ? '#b45309' : '#b91c1c';
          cx.fillText(GRADE[r.grade] + (r.flag ? ' ⚠ متر' : '') + (lz ? ' (ليزر)' : ''), c[6], ty + 44);
          ty += 66;
        });
        pages.forEach(function (c, i) { footer(c.getContext('2d'), i + 1, pages.length); });
        resolve(pages);
      };
      img.src = p.src;
    });
  }
  function makePdf(pages) {
    var enc = new TextEncoder(), parts = [], offs = [], len = 0;
    function add(u8) { parts.push(u8); len += u8.length; }
    function str(s) { add(enc.encode(s)); }
    function obj(n, body) { offs[n] = len; str(n + ' 0 obj\n' + body + '\nendobj\n'); }
    str('%PDF-1.4\n');
    var n = pages.length, kids = [], objNo = 3;
    var imgs = pages.map(function (c) { var d = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]), u = new Uint8Array(d.length); for (var i = 0; i < d.length; i++) u[i] = d.charCodeAt(i); return u; });
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
    for (var j = 0; j < n; j++) {
      var pg = 3 + j * 3, im = pg + 1, ct = pg + 2, content = 'q 595 0 0 842 0 0 cm /Im0 Do Q';
      obj(pg, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>');
      offs[im] = len; str(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + PW + ' /Height ' + PH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + imgs[j].length + ' >>\nstream\n'); add(imgs[j]); str('\nendstream\nendobj\n');
      obj(ct, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    }
    var total = 3 + n * 3, xref = len; str('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (var k = 1; k < total; k++) str(('0000000000' + offs[k]).slice(-10) + ' 00000 n \n');
    str('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function fname() { return 'تقرير-مقاسات-' + today().replace(/\//g, '-') + '.pdf'; }
  function doPdf(share) {
    var A = aggregate(); toast('بجهز التقرير...');
    buildPages(A).then(function (pages) {
      var blob = makePdf(pages), file = new File([blob], fname(), { type: 'application/pdf' });
      if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: waText(A) }).catch(function () {});
      } else {
        if (share) toast('المشاركة مش متاحة. اتحمّل الملف، ابعته من واتساب.');
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname(); document.body.appendChild(a); a.click(); a.remove();
      }
      window.__lastPdf = { pages: pages.length, bytes: blob.size, blob: blob };
    });
  }
  function doWa() {
    var A = aggregate(), cp = ($('#cp').value || '').replace(/\D/g, ''); if (cp.indexOf('0') === 0) cp = '2' + cp; else if (cp.length === 10) cp = '20' + cp;
    window.open('https://wa.me/' + cp + '?text=' + encodeURIComponent(waText(A)), '_blank');
  }

  // ---------- الأحداث ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var a = t.dataset.act, p = S.photos[S.cur];
    if (a === 'settings') go('settings');
    else if (a === 'save-settings') {
      settings.name = $('#sn').value.trim(); settings.phone = $('#sp').value.trim(); settings.refLen = parseFloat($('#rl').value) || 1000; settings.markerSide = parseFloat($('#ms').value) || 200;
      if (!settings.name || !settings.phone) return toast('اكتب الاسم والتليفون.');
      saveSettings(); toast('اتحفظ'); S.stack = []; S.view = null; go('home');
    }
    else if (a === 'guide') go('guide');
    else if (a === 'cam-whole') openCam('whole');
    else if (a === 'cam-close') openCam('close');
    else if (a === 'pick') pickFile();
    else if (a === 'open') go('mark', +t.dataset.i);
    else if (a === 'results') go('results');
    else if (a === 'export') go('export');
    else if (a === 'home') go('home', null, true);
    else if (a === 'reset') { if (confirm('تمسح كل الصور والفتحات؟')) { S.photos = []; S.client = ''; saveProject(); go('home', null, true); } }
    else if (a === 'mode') { markState.mode = t.dataset.m; var y = window.scrollY; views.mark(S.cur); window.scrollTo(0, y); }
    else if (a === 'zoom') { markState.zoom = +t.dataset.z; var yz = window.scrollY; views.mark(S.cur); window.scrollTo(0, yz); }
    else if (a === 'skipmode') { markState.mode = markState.mode === 'ref' ? 'op' : markState.mode === 'op' ? 'op' : 'op'; p.pending = {}; var y2 = window.scrollY; views.mark(S.cur); window.scrollTo(0, y2); }
    else if (a === 'undo') {
      var m = markState.mode, pend = p.pending[m] || [];
      if (pend.length) pend.pop(); else if (m === 'op') p.ops.pop(); else if (m === 'ref') p.ref = []; else if (m === 'base') p.base = []; else if (m === 'facade') p.facade = [];
      saveProject(); var y3 = window.scrollY; views.mark(S.cur); window.scrollTo(0, y3);
    }
    else if (a === 'delphoto') { if (confirm('تحذف الصورة؟')) { S.photos.splice(S.cur, 1); saveProject(); S.stack.pop(); go('home', null, true); } }
    else if (a === 'delop') { S.photos[+t.dataset.pi].ops.splice(+t.dataset.oi, 1); saveProject(); views.results(); }
    else if (a === 'pdf') doPdf(false);
    else if (a === 'sharepdf') doPdf(true);
    else if (a === 'wa') doWa();
  });
  var pf = document.createElement('input'); pf.type = 'file'; pf.accept = 'image/*'; pf.id = 'file'; pf.hidden = true;

  window.__wj = { S: S, settings: settings, go: go, compute: compute, aggregate: aggregate, addPhotoFromCanvas: addPhoto };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
  go('home', null, true);
})();
