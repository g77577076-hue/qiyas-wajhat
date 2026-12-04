/* measure.js — هندسة القياس. دوال خالصة بدون DOM، تعمل في المتصفح وفي Node للاختبار. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Measure = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- حل نظام معادلات خطي بطريقة جاوس ----
  function solveLinear(A, b) {
    var n = b.length;
    var M = A.map(function (row, i) { return row.concat([b[i]]); });
    for (var col = 0; col < n; col++) {
      var piv = col;
      for (var r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      }
      if (Math.abs(M[piv][col]) < 1e-12) return null;
      var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
      var d = M[col][col];
      for (var c = col; c <= n; c++) M[col][c] /= d;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === col) continue;
        var f = M[r2][col];
        if (!f) continue;
        for (var c2 = col; c2 <= n; c2++) M[r2][c2] -= f * M[col][c2];
      }
    }
    return M.map(function (row) { return row[n]; });
  }

  // ---- هوموغرافيا من 4 نقاط إلى 4 نقاط ----
  function homography(src, dst) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var u = src[i][0], v = src[i][1], x = dst[i][0], y = dst[i][1];
      A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
      A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
    }
    var h = solveLinear(A, b);
    if (!h) return null;
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function applyH(H, p) {
    var d = H[6] * p[0] + H[7] * p[1] + H[8];
    if (Math.abs(d) < 1e-12) return [0, 0];
    return [(H[0] * p[0] + H[1] * p[1] + H[2]) / d, (H[3] * p[0] + H[4] * p[1] + H[5]) / d];
  }

  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  function rectQuad(w, h) { return [[0, 0], [w, 0], [w, h], [0, h]]; }

  // مستطيل مرجعي في الصورة -> تحويل من بكسل الصورة إلى مستوى الحيطه بالمليمتر
  function calibrateRect(imageQuad, realW, realH) {
    return homography(imageQuad, rectQuad(realW, realH));
  }

  function planePoints(H, quad) {
    return quad.map(function (p) { return applyH(H, p); });
  }

  // نقاط بترتيب: فوق شمال، فوق يمين، تحت يمين، تحت شمال
  function quadDims(pts) {
    var w = (dist(pts[0], pts[1]) + dist(pts[3], pts[2])) / 2;
    var h = (dist(pts[0], pts[3]) + dist(pts[1], pts[2])) / 2;
    return { w: w, h: h };
  }

  function polygonArea(pts) {
    var a = 0;
    for (var i = 0; i < pts.length; i++) {
      var j = (i + 1) % pts.length;
      a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
    }
    return Math.abs(a) / 2;
  }

  function lineDist(pt, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var L = Math.hypot(dx, dy);
    if (L < 1e-9) return 0;
    return Math.abs((pt[0] - a[0]) * dy - (pt[1] - a[1]) * dx) / L;
  }

  // فتحة كاملة: العرض والارتفاع ومنسوب العتبة عن خط الأرضية
  function opening(H, quad, baseline) {
    var pts = planePoints(H, quad);
    var d = quadDims(pts);
    var sill = null;
    if (baseline && baseline.length === 2) {
      var b1 = applyH(H, baseline[0]);
      var b2 = applyH(H, baseline[1]);
      var bottomMid = [(pts[2][0] + pts[3][0]) / 2, (pts[2][1] + pts[3][1]) / 2];
      sill = lineDist(bottomMid, b1, b2);
    }
    return { w: d.w, h: d.h, sill: sill, pts: pts, area: d.w * d.h };
  }

  // وضع "شريط مقاس" بدون تصحيح منظور: مقياس واحد فقط
  function stickScale(p1, p2, lengthMm) {
    var d = dist(p1, p2);
    return d > 1e-6 ? lengthMm / d : 0;
  }

  function axisDims(quad, mmPerPx) {
    var xs = quad.map(function (p) { return p[0]; });
    var ys = quad.map(function (p) { return p[1]; });
    return {
      w: (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * mmPerPx,
      h: (Math.max.apply(null, ys) - Math.min.apply(null, ys)) * mmPerPx
    };
  }

  function axisArea(quad, mmPerPx) {
    var d = axisDims(quad, mmPerPx);
    return d.w * d.h;
  }

  function axisSill(quad, baseline, mmPerPx) {
    if (!baseline || baseline.length !== 2) return null;
    var x = (quad[2][0] + quad[3][0]) / 2;
    var y0 = Math.min(quad[2][1], quad[3][1]);
    var bx0 = baseline[0][0], by0 = baseline[0][1], bx1 = baseline[1][0], by1 = baseline[1][1];
    var t = (Math.abs(bx1 - bx0) < 1e-6) ? 0 : (x - bx0) / (bx1 - bx0);
    var by = by0 + (by1 - by0) * t;
    return Math.abs(by - y0) * mmPerPx;
  }

  // ---- هامش الخطأ ----
  var REF_BASE_PCT = { a4: 1.5, a3: 1.2, marker: 1.2, stick: 3.5 };

  function marginFor(dimMm, o) {
    o = o || {};
    if (o.confirmed) return { pct: 0.1, mm: 2, grade: 'good' };
    var pct = REF_BASE_PCT[o.refType] != null ? REF_BASE_PCT[o.refType] : 2;
    if (o.refPx != null) {
      if (o.refPx < 60) pct += 3;
      else if (o.refPx < 120) pct += 1.5;
      else if (o.refPx < 220) pct += 0.6;
    }
    if (o.levelDev != null && o.levelDev > 2) pct += Math.min(2, (o.levelDev - 2) * 0.4);
    if (o.distFactor != null && o.distFactor > 3) pct += 0.5;
    if (o.angleFactor != null && o.angleFactor > 0.25) pct += 1;
    var tapMm = (o.mmPerPx ? 4 * o.mmPerPx : 0);
    var mm = dimMm * pct / 100 + tapMm;
    var grade = (pct <= 2.2 && mm <= 25) ? 'good' : (pct <= 3.5 && mm <= 45 ? 'ok' : 'poor');
    return { pct: pct, mm: mm, grade: grade };
  }

  function worstMargin(list) {
    var worst = null;
    list.forEach(function (m) {
      if (!m) return;
      if (!worst || m.mm > worst.mm) worst = m;
    });
    return worst;
  }

  return {
    solveLinear: solveLinear,
    homography: homography,
    applyH: applyH,
    dist: dist,
    rectQuad: rectQuad,
    calibrateRect: calibrateRect,
    planePoints: planePoints,
    quadDims: quadDims,
    polygonArea: polygonArea,
    lineDist: lineDist,
    opening: opening,
    stickScale: stickScale,
    axisDims: axisDims,
    axisArea: axisArea,
    axisSill: axisSill,
    marginFor: marginFor,
    worstMargin: worstMargin,
    REF_BASE_PCT: REF_BASE_PCT
  };
}));
