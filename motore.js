/* Motore del gioco delle linee: livelli e fisica dei granelli. Senza DOM, così si prova anche con node (prova-livelli.js). */
(function (g) {
  var W = 400, H = 520, TERRA = 468, GRAV = 520, VMAX = 260, RL = 3.6, DT = 1 / 120;
  var GRANI_PER_UNO = 8; // un numero sul contenitore = 8 granelli

  /* ---------- livelli ----------
     tubi: [x, colore 'a'|'b'|''] · cont: contenitori · muri: linee fisse · sol: linee che risolvono (servono anche a mostrare l'aiuto)
     camion {t:'camion', x (centro del cassone), y (bordo alto), n} */
  var CK = 1.3; // camion più grande (sì di Valerio, 24/12); le ruote restano dove stavano
  function camion(x, y, n) { return { t: 'camion', x: x, y: Math.round(y + 67.5 - 67.5 * CK), n: n }; }
  function barattolo(x, n) { return { t: 'barattolo', x: x, y: 390, n: n }; }
  var SECCHI = [{ t: 'secchio', x: 80, y: 340, n: 10, lato: -1 }, { t: 'secchio', x: 320, y: 340, n: 10, lato: 1 }];

  var LIVELLI = [
    /* camion di sabbia */
    { tipo: 'camion', tubi: [[90, '']], cont: [camion(290, 402, 15)], muri: [],
      sol: [[[60, 170], [150, 225], [255, 300]]] },
    { tipo: 'camion', tubi: [[310, '']], cont: [camion(110, 402, 15)], muri: [],
      sol: [[[340, 170], [250, 225], [145, 300]]] },
    { tipo: 'camion', tubi: [[60, '']], cont: [camion(330, 402, 20)], muri: [],
      sol: [[[30, 120], [150, 205], [240, 270], [300, 330]]] },
    { tipo: 'camion', tubi: [[90, '']], cont: [camion(300, 402, 20)], muri: [[[180, 468], [180, 345], [205, 345], [205, 468]]],
      sol: [[[60, 130], [160, 200], [255, 285]]] },
    { tipo: 'camion', tubi: [[60, '']], cont: [camion(80, 402, 20)], muri: [[[0, 250], [175, 250]]],
      sol: [[[30, 110], [130, 160], [215, 215]], [[300, 270], [190, 320], [130, 365]]] },
    { tipo: 'camion', tubi: [[330, '']], cont: [camion(90, 280, 20)], muri: [[[20, 350], [185, 350]], [[95, 350], [95, 468]]],
      sol: [[[360, 90], [240, 165], [140, 235]]] },
    /* bilancia: un tetto divide la sabbia, oppure un secchio alla volta (sol, poi sol2) */
    { tipo: 'bilancia', tubi: [[200, '']], cont: SECCHI, muri: [],
      sol: [[[115, 270], [220, 182], [290, 250]]], sol2: [[[170, 150], [300, 250]]] },
    { tipo: 'bilancia', tubi: [[150, '']], cont: SECCHI, muri: [],
      sol: [[[190, 160], [90, 250]]], sol2: [[[131, 148], [271, 248]]] },
    { tipo: 'bilancia', tubi: [[250, '']], cont: SECCHI, muri: [],
      sol: [[[280, 150], [140, 250]]], sol2: [[[210, 160], [310, 250]]] },
    { tipo: 'bilancia', tubi: [[200, '']], cont: SECCHI, muri: [[[175, 330], [225, 330]]],
      sol: [[[235, 150], [110, 250]]], sol2: [[[165, 150], [290, 250]]] },
    { tipo: 'bilancia', tubi: [[30, '']], cont: SECCHI, muri: [],
      sol: [[[20, 151], [70, 215]]], sol2: [[[8, 60], [154, 161], [256, 212]]] },
    { tipo: 'bilancia', tubi: [[340, '']], cont: SECCHI, muri: [],
      sol: [[[370, 110], [241, 182], [131, 257]]], sol2: [[[370, 150], [321, 240]]] },
    /* mescola i colori */
    { tipo: 'colori', tubi: [[80, 'a'], [320, 'b']], cont: [barattolo(200, 20)], muri: [],
      sol: [[[50, 170], [110, 220], [172, 270]], [[350, 190], [290, 232], [228, 275]]] },
    { tipo: 'colori', tubi: [[60, 'a'], [200, 'b']], cont: [barattolo(200, 20)], muri: [],
      sol: [[[30, 170], [100, 230], [175, 300]]] },
    { tipo: 'colori', tubi: [[60, 'a'], [340, 'b']], cont: [barattolo(100, 20)], muri: [],
      sol: [[[30, 200], [55, 225], [114, 238]], [[370, 110], [240, 200], [130, 290]]] },
    { tipo: 'colori', tubi: [[60, 'a'], [340, 'b']], cont: [barattolo(300, 20)], muri: [],
      sol: [[[370, 200], [345, 225], [308, 265]], [[30, 110], [160, 200], [270, 290]]] },
    { tipo: 'colori', tubi: [[70, 'a'], [330, 'b']], cont: [barattolo(200, 20)], muri: [[[170, 250], [230, 250]]],
      sol: [[[40, 120], [105, 175], [172, 300]], [[360, 120], [295, 175], [228, 300]]] },
    { tipo: 'colori', tubi: [[200, 'a'], [340, 'b']], cont: [barattolo(80, 20)], muri: [],
      sol: [[[235, 120], [165, 185], [100, 280]], [[370, 150], [250, 230], [120, 300]]] }
  ];

  /* larghezza e altezza della bocca di ogni contenitore */
  function bocca(c, d) {
    if (c.t === 'camion') return { x0: c.x - 55 * CK, x1: c.x + 50 * CK, y: c.y };
    if (c.t === 'barattolo') return { x0: c.x - 62, x1: c.x + 62, y: c.y };
    return { x0: c.x - 46, x1: c.x + 46, y: c.y - 52 + (c.lato * (d || 0)) };
  }

  /* linee fisse dei contenitori (pareti), così la sabbia non li attraversa */
  function pareti(c, d) {
    var b = bocca(c, d), giu = c.t === 'camion' ? 46 * CK : c.t === 'barattolo' ? 62 : 52;
    var a = [[b.x0, b.y], [b.x0 + 6, b.y + giu]], z = [[b.x1, b.y], [b.x1 - 6, b.y + giu]];
    if (c.t === 'camion') z = [[b.x1, b.y], [b.x1, b.y + giu]];
    var out = [a, z];
    if (c.t === 'camion') out.push([[b.x1, b.y + 12 * CK], [b.x1 + 28 * CK, b.y + 12 * CK], [b.x1 + 46 * CK, b.y + 34 * CK], [b.x1 + 46 * CK, b.y + 46 * CK]]);
    return out;
  }

  function segmenti(poli, out, fisso) {
    for (var i = 0; i + 1 < poli.length; i++) out.push([poli[i][0], poli[i][1], poli[i + 1][0], poli[i + 1][1], fisso ? 1 : 0]);
    return out;
  }

  function nuovo(n, seme) {
    var L = LIVELLI[n], s = seme || 12345;
    var st = {
      n: n, L: L, pieno: L.cont.map(function () { return false; }), pausa: false, linee: [], grani: [], t: 0, scorre: false, caduti: 0, fermi: 0, tilt: 0,
      conta: L.cont.map(function () { return { a: 0, b: 0, tot: 0 }; }), acc: L.tubi.map(function () { return 0; }),
      esito: null, punti: [], rnd: function () { s = (s * 16807) % 2147483647; return s / 2147483647; }
    };
    return st;
  }

  function solidi(st) {
    var out = [];
    st.linee.forEach(function (p) { segmenti(p, out); });
    st.L.muri.forEach(function (p) { segmenti(p, out, 1); });
    st.L.cont.forEach(function (c, i) {
      pareti(c, st.tilt).forEach(function (p) { segmenti(p, out, 1); });
      if (st.pieno[i]) { var b = bocca(c, st.tilt); segmenti([[b.x0, b.y], [(b.x0 + b.x1) / 2, b.y - 14], [b.x1, b.y]], out, 1); } /* coperchio */
    });
    return out;
  }

  function urta(gr, seg) {
    var ax = seg[0], ay = seg[1], bx = seg[2], by = seg[3], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    if (l2 < 0.01) return;
    var t = ((gr.x - ax) * dx + (gr.y - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    var cx = ax + dx * t, cy = ay + dy * t, ex = gr.x - cx, ey = gr.y - cy, d2 = ex * ex + ey * ey;
    var l = Math.sqrt(l2), nx = -dy / l, ny = dx / l;
    var prima = (gr.px - ax) * nx + (gr.py - ay) * ny, dopo = (gr.x - ax) * nx + (gr.y - ay) * ny;
    var attraversa = prima * dopo < 0 && t > 0 && t < 1;
    if (d2 >= RL * RL && !attraversa) return;
    var d = Math.sqrt(d2);
    if (t > 0 && t < 1) { var lato = prima >= 0 ? 1 : -1; nx *= lato; ny *= lato; }
    else if (d > 0.001) { nx = ex / d; ny = ey / d; }
    gr.x = cx + nx * RL; gr.y = cy + ny * RL;
    var vn = gr.vx * nx + gr.vy * ny;
    if (vn < 0) { gr.vx -= vn * nx; gr.vy -= vn * ny; }
    gr.tocca = true;
  }

  /* un passo di DT secondi; restituisce gli eventi {preso:[...], caduto:n} */
  function passo(st) {
    st.t += DT;
    var L = st.L, ev = { presi: 0, caduti: 0 };
    if (L.tipo === 'bilancia') {
      var vuole = Math.max(-26, Math.min(26, (st.conta[1].tot - st.conta[0].tot) / GRANI_PER_UNO * 3));
      st.tilt += (vuole - st.tilt) * Math.min(1, DT * 4);
    }
    if (st.scorre && !st.esito && !st.pausa) {
      L.tubi.forEach(function (tb, i) {
        st.acc[i] += DT * (L.tipo === 'colori' ? 24 : 34);
        while (st.acc[i] >= 1) {
          st.acc[i] -= 1;
          var x = tb[0] + (st.rnd() - 0.5) * 7;
          st.grani.push({ x: x, y: 36, px: x, py: 36, vx: (st.rnd() - 0.5) * 8, vy: 60, c: tb[1], fermo: 0, tocca: false, v: st.rnd() });
        }
      });
    }
    var segs = solidi(st), i, j, gr;
    for (i = st.grani.length - 1; i >= 0; i--) {
      gr = st.grani[i];
      gr.px = gr.x; gr.py = gr.y; gr.tocca = false;
      gr.vy += GRAV * DT;
      var v = Math.hypot(gr.vx, gr.vy);
      if (v > VMAX) { gr.vx *= VMAX / v; gr.vy *= VMAX / v; }
      gr.x += gr.vx * DT; gr.y += gr.vy * DT;
      for (j = 0; j < segs.length; j++) {
        var s = segs[j];
        if (gr.x < Math.min(s[0], s[2]) - 6 || gr.x > Math.max(s[0], s[2]) + 6 || gr.y < Math.min(s[1], s[3]) - 6 || gr.y > Math.max(s[1], s[3]) + 6) continue;
        urta(gr, s);
      }
      if (gr.tocca) { gr.vx *= 1 - 2.2 * DT; gr.vy *= 1 - 2.2 * DT; }
      /* preso da un contenitore */
      var preso = -1;
      for (j = 0; j < L.cont.length; j++) {
        if (st.pieno[j]) continue;
        var b = bocca(L.cont[j], st.tilt);
        if (gr.x > b.x0 + 3 && gr.x < b.x1 - 3 && gr.y >= b.y + 8 && gr.py <= b.y + 40) { preso = j; break; }
      }
      if (preso >= 0) {
        var k = st.conta[preso]; k.tot++; if (gr.c) k[gr.c]++;
        st.grani.splice(i, 1); ev.presi++; continue;
      }
      if (gr.y >= TERRA - 2 || gr.x < -5 || gr.x > W + 5) { st.caduti++; ev.caduti++; st.grani.splice(i, 1); if (st.punti.length < 400) st.punti.push([gr.x, Math.min(gr.y, TERRA - 3)]); continue; }
      /* fermo su una linea troppo piatta */
      if (gr.tocca && Math.hypot(gr.x - gr.px, gr.y - gr.py) < 0.06) gr.fermo += DT; else gr.fermo = Math.max(0, gr.fermo - DT);
      if (gr.fermo > 2.2) { st.fermi++; st.ultimoFermo = [gr.x, gr.y]; st.grani.splice(i, 1); }
    }
    stringi(st);
    giudica(st);
    return ev;
  }

  /* i granelli non stanno uno nell'altro: si spingono un poco (mucchietti) */
  function stringi(st) {
    var celle = {}, D = 3.4, gs = st.grani, i, dx, dy;
    for (i = 0; i < gs.length; i++) {
      var a = gs[i], cx = (a.x / D) | 0, cy = (a.y / D) | 0;
      for (dx = -1; dx <= 1; dx++) for (dy = -1; dy <= 1; dy++) {
        var lista = celle[(cx + dx) * 4096 + cy + dy]; if (!lista) continue;
        for (var j = 0; j < lista.length; j++) {
          var b = lista[j], ex = a.x - b.x, ey = a.y - b.y, d = Math.hypot(ex, ey);
          if (d > 0.01 && d < D) { var p = (D - d) / d * 0.18; a.x += ex * p; a.y += ey * p; b.x -= ex * p; b.y -= ey * p; }
        }
      }
      var k = cx * 4096 + cy; (celle[k] || (celle[k] = [])).push(a);
    }
  }

  function unita(k) { return Math.floor(k / GRANI_PER_UNO); }

  /* quanto manca a ogni contenitore (numero scritto sopra) */
  function manca(st, i) { var c = st.L.cont[i]; return Math.max(0, c.n - unita(st.conta[i].tot)); }

  function giudica(st) {
    if (st.esito) return;
    var L = st.L, c = st.conta;
    if (L.tipo === 'camion' && unita(c[0].tot) >= L.cont[0].n) st.esito = 'vinto';
    if (L.tipo === 'colori') {
      var meta = L.cont[0].n / 2 * GRANI_PER_UNO;
      if (c[0].a >= meta && c[0].b >= meta) st.esito = 'vinto';
    }
    if (L.tipo === 'bilancia') {
      var piene = 0;
      L.cont.forEach(function (ct, i) {
        if (unita(c[i].tot) >= ct.n) { piene++; if (!st.pieno[i]) { st.pieno[i] = true; st.pausa = true; st.scorre = false; st.grani.length = 0; st.linee = []; } }
      });
      if (piene === L.cont.length) st.esito = 'vinto';
    }
    if (!st.esito && st.caduti > 90) st.esito = 'caduta';
    if (!st.esito && st.fermi > 60) st.esito = 'ferma';
  }

  g.MOTORE = { CK: CK, W: W, H: H, TERRA: TERRA, DT: DT, LIVELLI: LIVELLI, GRANI_PER_UNO: GRANI_PER_UNO, nuovo: nuovo, passo: passo, bocca: bocca, pareti: pareti, manca: manca, unita: unita };
  if (typeof module !== 'undefined') module.exports = g.MOTORE;
})(typeof window !== 'undefined' ? window : globalThis);
