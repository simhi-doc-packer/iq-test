/* ============================================================
   מבחן IQ — נתוני הפריטים, רינדור SVG וחישוב הציון
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- SVG primitives ---------- */
  var SHAPES = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon', 'arrow', 'star'];
  var FILLS = ['solid', 'outline', 'hatch', 'dots'];
  var uid = 0;

  function patternDefs(id, fill) {
    if (fill === 'hatch') {
      return '<pattern id="' + id + '" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
        '<rect width="9" height="9" fill="#fff"/>' +
        '<line x1="0" y1="0" x2="0" y2="9" stroke="#16233c" stroke-width="4"/></pattern>';
    }
    return '<pattern id="' + id + '" width="11" height="11" patternUnits="userSpaceOnUse">' +
      '<rect width="11" height="11" fill="#fff"/>' +
      '<circle cx="5.5" cy="5.5" r="2.7" fill="#16233c"/></pattern>';
  }

  function attrs(fill, id) {
    if (fill === 'solid') return 'fill="currentColor" stroke="none"';
    if (fill === 'outline') return 'fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"';
    return 'fill="url(#' + id + ')" stroke="currentColor" stroke-width="3" stroke-linejoin="round"';
  }

  function shapeMarkup(kind, fill, id) {
    var a = attrs(fill, id);
    switch (kind) {
      case 'circle':   return '<circle cx="50" cy="50" r="33" ' + a + '/>';
      case 'square':   return '<rect x="19" y="19" width="62" height="62" rx="3" ' + a + '/>';
      case 'triangle': return '<polygon points="50,14 86,84 14,84" ' + a + '/>';
      case 'diamond':  return '<polygon points="50,12 87,50 50,88 13,50" ' + a + '/>';
      case 'pentagon': return '<polygon points="50,11 86,38 72,84 28,84 14,38" ' + a + '/>';
      case 'hexagon':  return '<polygon points="50,11 83,30 83,70 50,89 17,70 17,30" ' + a + '/>';
      case 'arrow':    return '<path d="M50 10 L77 44 L60 44 L60 89 L40 89 L40 44 L23 44 Z" ' + a + '/>';
      case 'star':     return '<polygon points="50,9 61,37 91,37 67,56 76,86 50,68 24,86 33,56 9,37 39,37" ' + a + '/>';
    }
    return '';
  }

  var LAYOUT = {
    1: [[50, 50, 1]],
    2: [[31, 50, 0.6], [69, 50, 0.6]],
    3: [[22, 50, 0.44], [50, 50, 0.44], [78, 50, 0.44]],
    4: [[18, 50, 0.34], [39, 50, 0.34], [61, 50, 0.34], [82, 50, 0.34]]
  };

  function cellSVG(cell, px) {
    var id = 'p' + (++uid);
    var fill = cell.fill || 'solid';
    var needDefs = (fill === 'hatch' || fill === 'dots');
    var out = '<svg viewBox="0 0 100 100" width="' + px + '" height="' + px +
      '" preserveAspectRatio="xMidYMid meet" style="color:#16233c;display:block">';
    if (needDefs) out += '<defs>' + patternDefs(id, fill) + '</defs>';
    var pos = LAYOUT[cell.count || 1] || LAYOUT[1];
    for (var i = 0; i < pos.length; i++) {
      var p = pos[i];
      out += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ') translate(-50 -50) rotate(' + (cell.rot || 0) + ' 50 50)">' +
        shapeMarkup(cell.shape || 'circle', fill, id) + '</g>';
    }
    return out + '</svg>';
  }

  /* ---------- item helpers ---------- */
  function grid3(rules) {
    var g = [];
    for (var r = 0; r < 3; r++) {
      var row = [];
      for (var c = 0; c < 3; c++) {
        row.push({
          shape: rules.shape(r, c), count: rules.count(r, c),
          fill: rules.fill(r, c), rot: rules.rot(r, c)
        });
      }
      g.push(row);
    }
    return g;
  }

  function key(cell) {
    return (cell.shape || '') + '|' + (cell.count || 1) + '|' + (cell.fill || '') + '|' + ((cell.rot || 0) % 360);
  }

  var POOL = {
    rot: [0, 45, 90, 135, 180, 225, 270, 315],
    count: [1, 2, 3, 4],
    fill: FILLS,
    shape: SHAPES
  };

  /* בונה את אפשרויות התשובה: הנכונה + מסיחים של שינוי תכונה אחת */
  function buildOptions(correct, vary, rots) {
    var pool = { rot: rots || POOL.rot, count: POOL.count, fill: POOL.fill, shape: POOL.shape };
    var singles = [];
    vary.forEach(function (k) {
      pool[k].forEach(function (v) {
        if (v === correct[k]) return;
        var m = {};
        for (var p in correct) m[p] = correct[p];
        m[k] = v;
        singles.push(m);
      });
    });
    // אם אין מספיק מסיחים חד-תכונתיים, מוסיפים שילוב של שתי תכונות
    var all = singles.slice();
    if (all.length < 5 && vary.length > 1) {
      for (var i = 0; i < vary.length && all.length < 8; i++) {
        for (var j = i + 1; j < vary.length && all.length < 8; j++) {
          var a = pool[vary[i]][0], b = pool[vary[j]][0];
          if (a === correct[vary[i]]) a = pool[vary[i]][1];
          if (b === correct[vary[j]]) b = pool[vary[j]][1];
          var m2 = {};
          for (var p2 in correct) m2[p2] = correct[p2];
          m2[vary[i]] = a; m2[vary[j]] = b;
          all.push(m2);
        }
      }
    }
    var seen = {}, uniq = [];
    all.forEach(function (m) {
      var k = key(m);
      if (k === key(correct) || seen[k]) return;
      seen[k] = 1; uniq.push(m);
    });
    return uniq.slice(0, 5);
  }

  /* ---------- item banks ---------- */
  function M(id, d, q, rules, vary, rots) {
    return { id: id, dom: 'visual', d: d, kind: 'matrix', q: q, rules: rules, vary: vary, rots: rots };
  }
  function S(id, d, q, seq, next, vary, rots) {
    return { id: id, dom: 'visual', d: d, kind: 'series', q: q, seq: seq, next: next, vary: vary, rots: rots };
  }
  function O(id, d, q, cells, answer) {
    return { id: id, dom: 'visual', d: d, kind: 'odd', q: q, cells: cells, answer: answer };
  }
  function T(id, dom, d, q, options, answer, sub) {
    return { id: id, dom: dom, d: d, kind: 'text', q: q, options: options, answer: answer, sub: sub };
  }

  var Q_MATRIX = 'איזו צורה משלימה את המשבצת החסרה?';
  var Q_SERIES = 'מה בא אחרי הצורה האחרונה?';
  var Q_ODD = 'איזו צורה אינה שייכת לקבוצה?';

  var BANKS = {};

  /* ================= 6–9 ================= */
  BANKS['6-9'] = {
    label: '6–9', items: [
      M('k1', -1.8, Q_MATRIX, {
        shape: function (r) { return ['circle', 'square', 'triangle'][r]; },
        count: function (r, c) { return c + 1; },
        fill: function () { return 'solid'; },
        rot: function () { return 0; }
      }, ['shape', 'count']),
      M('k2', -1.4, Q_MATRIX, {
        shape: function (r, c) { return ['circle', 'square', 'triangle'][c]; },
        count: function (r) { return r + 1; },
        fill: function () { return 'solid'; },
        rot: function () { return 0; }
      }, ['shape', 'count']),
      M('k3', -1.0, Q_MATRIX, {
        shape: function () { return 'arrow'; },
        count: function () { return 1; },
        fill: function (r) { return ['solid', 'outline', 'hatch'][r]; },
        rot: function (r, c) { return 90 * c; }
      }, ['rot', 'fill'], [0, 90, 180, 270]),
            M('k5', 0.0, Q_MATRIX, {
        shape: function () { return 'circle'; },
        count: function (r, c) { return c + 1; },
        fill: function (r) { return ['solid', 'outline', 'hatch'][r]; },
        rot: function () { return 0; }
      }, ['fill', 'count']),
                  S('k8', 1.4, Q_SERIES,
        [{ shape: 'arrow', count: 1, fill: 'solid', rot: 0 },
         { shape: 'arrow', count: 1, fill: 'outline', rot: 45 },
         { shape: 'arrow', count: 1, fill: 'solid', rot: 90 },
         { shape: 'arrow', count: 1, fill: 'outline', rot: 135 }],
        { shape: 'arrow', count: 1, fill: 'solid', rot: 180 }, ['rot', 'fill']),

      T('kv1', 'verbal', -1.6, 'חתול : חתלתול — כלב : ?',
        ['גור', 'חלב', 'עצם', 'פרווה', 'חתול', 'צמר'], 'גור', 'analogy'),
      T('kv2', 'verbal', -1.2, 'כפפה : יד — נעל : ?',
        ['רגל', 'כובע', 'אצבע', 'שרוול', 'ברך', 'יד'], 'רגל', 'analogy'),
      T('kv3', 'verbal', -0.6, 'בוקר : לילה — זריחה : ?',
        ['שקיעה', 'שמש', 'ירח', 'חושך', 'ערב', 'צהריים'], 'שקיעה', 'analogy'),
      T('kv4', 'verbal', 0.3, 'איזו מילה אינה שייכת? תפוח, בננה, מלפפון, אגס',
        ['מלפפון', 'תפוח', 'בננה', 'אגס'], 'מלפפון', 'odd'),
      T('kv5', 'verbal', 0.9, 'דבורה : דבש — פרה : ?',
        ['חלב', 'ביצה', 'עשב', 'חציר', 'צמר', 'מים'], 'חלב', 'analogy'),

      T('kl1', 'logic', -1.7, 'מה המספר הבא? 1, 2, 3, 4, ?',
        ['5', '6', '4', '7'], '5', 'series'),
      T('kl2', 'logic', -1.1, 'מה המספר הבא? 2, 4, 6, 8, ?',
        ['10', '9', '12', '11'], '10', 'series'),
      T('kl3', 'logic', -0.4, 'מה המספר הבא? 1, 3, 5, 7, ?',
        ['9', '8', '10', '11'], '9', 'series'),
      T('kl4', 'logic', 0.3, 'מה המספר הבא? 5, 10, 15, ?',
        ['20', '25', '16', '30'], '20', 'series'),
      T('kl5', 'logic', 1.1, 'מה המספר הבא? 1, 2, 4, 8, ?',
        ['16', '12', '10', '32'], '16', 'series')
    ]
  };

  /* ================= 10–13 ================= */
  BANKS['10-13'] = {
    label: '10–13', items: [
      M('m1', -1.6, Q_MATRIX, {
        shape: function () { return 'arrow'; },
        count: function (r) { return r + 1; },
        fill: function () { return 'solid'; },
        rot: function (r, c) { return 90 * c; }
      }, ['rot', 'count'], [0, 90, 180, 270]),
      M('m2', -1.0, Q_MATRIX, {
        shape: function (r) { return ['circle', 'square', 'triangle'][r]; },
        count: function (r, c) { return c + 1; },
        fill: function () { return 'solid'; },
        rot: function () { return 0; }
      }, ['count', 'shape']),
            S('m4', 0.2, Q_SERIES,
        [{ shape: 'arrow', count: 1, fill: 'solid', rot: 0 },
         { shape: 'arrow', count: 1, fill: 'solid', rot: 90 },
         { shape: 'arrow', count: 1, fill: 'solid', rot: 180 },
         { shape: 'arrow', count: 1, fill: 'solid', rot: 270 }],
        { shape: 'arrow', count: 1, fill: 'solid', rot: 0 }, ['rot'], [0, 45, 90, 180]),
      M('m5', 0.9, Q_MATRIX, {
        shape: function (r, c) { return ['square', 'triangle', 'circle'][c]; },
        count: function () { return 1; },
        fill: function (r) { return ['solid', 'outline', 'hatch'][r]; },
        rot: function () { return 0; }
      }, ['shape', 'fill']),
      M('m6', 1.5, Q_MATRIX, {
        shape: function () { return 'arrow'; },
        count: function () { return 1; },
        fill: function (r, c) { return ['solid', 'outline', 'hatch'][c]; },
        rot: function (r) { return 90 * r; }
      }, ['rot', 'fill'], [0, 90, 180, 270]),

      T('mv1', 'verbal', -1.5, 'חתול : חתלתול — כלב : ?',
        ['גור', 'חלב', 'עצם', 'פרווה', 'חתול', 'צמר'], 'גור', 'analogy'),
      T('mv2', 'verbal', -1.0, 'בוקר : לילה — זריחה : ?',
        ['שקיעה', 'שמש', 'ירח', 'חושך', 'ערב', 'צהריים'], 'שקיעה', 'analogy'),
      T('mv3', 'verbal', -0.6, 'איזו מילה אינה שייכת? תפוח, בננה, מלפפון, אגס',
        ['מלפפון', 'תפוח', 'בננה', 'אגס'], 'מלפפון', 'odd'),
      T('mv4', 'verbal', 0.3, 'נדיב : קמצן — אמיץ : ?',
        ['פחדן', 'גיבור', 'חזק', 'חלש', 'אמיץ', 'זהיר'], 'פחדן', 'analogy'),
      T('mv5', 'verbal', 0.8, 'כפפה : יד — נעל : ?',
        ['רגל', 'כובע', 'אצבע', 'שרוול', 'ברך', 'יד'], 'רגל', 'analogy'),

      T('ml1', 'logic', -1.6, 'מה המספר הבא? 2, 4, 6, 8, ?',
        ['10', '9', '12', '11'], '10', 'series'),
      T('ml2', 'logic', -1.2, 'מה המספר הבא? 5, 10, 15, 20, ?',
        ['25', '24', '30', '22'], '25', 'series'),
      T('ml3', 'logic', -0.3, 'מה המספר הבא? 1, 3, 9, 27, ?',
        ['81', '54', '36', '30'], '81', 'series'),
      T('ml4', 'logic', 0.7, 'מה המספר הבא? 3, 6, 11, 18, ?',
        ['27', '25', '24', '30'], '27', 'series'),
      T('ml5', 'logic', 1.2, 'בכיתה 30 תלמידים, 60% מהם בנים. כמה בנות בכיתה?',
        ['12', '18', '15', '10'], '12', 'logic')
    ]
  };

  /* ================= 14–17 ================= */
  BANKS['14-17'] = {
    label: '14–17', items: [
      M('n1', -1.5, Q_MATRIX, {
        shape: function () { return 'arrow'; },
        count: function () { return 1; },
        fill: function () { return 'solid'; },
        rot: function (r, c) { return 90 * ((r + c) % 4); }
      }, ['rot'], [0, 90, 180, 270]),
      M('n2', -0.9, Q_MATRIX, {
        shape: function () { return 'circle'; },
        count: function (r, c) { return c + 1; },
        fill: function (r) { return ['solid', 'hatch', 'outline'][r]; },
        rot: function () { return 0; }
      }, ['count', 'fill']),
      M('n3', -0.2, Q_MATRIX, {
        shape: function (r, c) { return ['square', 'triangle', 'arrow'][c]; },
        count: function () { return 1; },
        fill: function (r) { return ['solid', 'outline', 'hatch'][r]; },
        rot: function () { return 0; }
      }, ['shape', 'fill']),
      S('n4', 0.6, Q_SERIES,
        [{ shape: 'arrow', count: 1, fill: 'solid', rot: 0 },
         { shape: 'arrow', count: 1, fill: 'outline', rot: 45 },
         { shape: 'arrow', count: 1, fill: 'solid', rot: 90 },
         { shape: 'arrow', count: 1, fill: 'outline', rot: 135 }],
        { shape: 'arrow', count: 1, fill: 'solid', rot: 180 }, ['rot', 'fill']),
            M('n6', 1.8, Q_MATRIX, {
        shape: function (r, c) { return ['triangle', 'arrow', 'pentagon'][c]; },
        count: function (r) { return r + 1; },
        fill: function (r, c) { return ((r + c) % 2 ? 'solid' : 'outline'); },
        rot: function (r) { return 90 * r; }
      }, ['shape', 'count', 'fill', 'rot']),

      T('nv1', 'verbal', -1.4, 'כפפה : יד — נעל : ?',
        ['רגל', 'כובע', 'אצבע', 'שרוול', 'ברך', 'יד'], 'רגל', 'analogy'),
      T('nv2', 'verbal', -1.1, 'בוקר : לילה — זריחה : ?',
        ['שקיעה', 'שמש', 'ירח', 'חושך', 'ערב', 'צהריים'], 'שקיעה', 'analogy'),
      T('nv3', 'verbal', -0.7, 'איזו מילה אינה שייכת? סכין, מזלג, כף, צלחת',
        ['צלחת', 'סכין', 'מזלג', 'כף'], 'צלחת', 'odd'),
      T('nv4', 'verbal', -0.2, 'נדיב : קמצן — אמיץ : ?',
        ['פחדן', 'גיבור', 'חזק', 'חלש', 'אמיץ', 'זהיר'], 'פחדן', 'analogy'),
      T('nv5', 'verbal', 0.9, 'אופה : לחם — נגר : ?',
        ['כיסא', 'עץ', 'מסור', 'מסמר', 'נסורת', 'בית'], 'כיסא', 'analogy'),

      T('nl1', 'logic', -1.7, 'מה המספר הבא? 2, 4, 6, 8, ?',
        ['10', '9', '12', '11'], '10', 'series'),
      T('nl2', 'logic', -1.0, 'מה המספר הבא? 1, 3, 9, 27, ?',
        ['81', '54', '36', '30'], '81', 'series'),
      T('nl3', 'logic', -0.4, 'מה המספר הבא? 1, 1, 2, 3, 5, ?',
        ['8', '7', '6', '9'], '8', 'series'),
      T('nl4', 'logic', 0.5, 'מה המספר הבא? 2, 5, 10, 17, ?',
        ['26', '24', '25', '28'], '26', 'series'),
      T('nl5', 'logic', 1.4, 'אם 5 מכונות מייצרות 5 חלקים ב-5 דקות, כמה חלקים ייצרו 100 מכונות ב-100 דקות?',
        ['2000', '100', '500', '20', '10000'], '2000', 'logic'),
          ]
  };

  /* ================= 18+ ================= */
  BANKS['18+'] = {
    label: '18+', items: [
      M('a1', -1.5, Q_MATRIX, {
        shape: function () { return 'arrow'; },
        count: function () { return 1; },
        fill: function () { return 'solid'; },
        rot: function (r, c) { return 90 * ((r + c) % 4); }
      }, ['rot'], [0, 90, 180, 270]),
      M('a2', -0.6, Q_MATRIX, {
        shape: function () { return 'circle'; },
        count: function (r, c) { return c + 1; },
        fill: function (r) { return ['solid', 'hatch', 'outline'][r]; },
        rot: function () { return 0; }
      }, ['count', 'fill']),
      M('a3', 0.2, Q_MATRIX, {
        shape: function (r, c) { return ['square', 'triangle', 'arrow'][c]; },
        count: function () { return 1; },
        fill: function (r, c) { return ((r + c) % 2 ? 'outline' : 'solid'); },
        rot: function (r) { return [0, 45, 90][r]; }
      }, ['shape', 'fill', 'rot']),
            M('a5', 0.9, Q_MATRIX, {
        shape: function (r, c) { return ['square', 'triangle', 'circle'][c]; },
        count: function (r) { return r + 1; },
        fill: function (r, c) { return ((r + c) % 2 ? 'solid' : 'outline'); },
        rot: function () { return 0; }
      }, ['shape', 'count', 'fill']),
      M('a6', 1.7, Q_MATRIX, {
        shape: function (r, c) { return ['triangle', 'arrow', 'pentagon'][c]; },
        count: function (r) { return r + 1; },
        fill: function (r, c) { return ((r + c) % 2 ? 'solid' : 'outline'); },
        rot: function (r) { return 90 * r; }
      }, ['shape', 'count', 'fill', 'rot']),

      T('av1', 'verbal', -1.6, 'כפפה : יד — נעל : ?',
        ['רגל', 'כובע', 'אצבע', 'שרוול', 'ברך', 'יד'], 'רגל', 'analogy'),
      T('av2', 'verbal', -1.0, 'איזו מילה אינה שייכת? סכין, מזלג, כף, צלחת',
        ['צלחת', 'סכין', 'מזלג', 'כף'], 'צלחת', 'odd'),
      T('av3', 'verbal', -0.6, 'התחלה : סוף — שאלה : ?',
        ['תשובה', 'מורה', 'חידה', 'סיפור', 'טעות', 'כיתה'], 'תשובה', 'analogy'),
            T('av5', 'verbal', 0.9, 'אופה : לחם — נגר : ?',
        ['כיסא', 'עץ', 'מסור', 'מסמר', 'נסורת', 'בית'], 'כיסא', 'analogy'),
      T('av6', 'verbal', 1.5, 'מצפן : צפון — מאזניים : ?',
        ['שיווי משקל', 'כובד', 'חום', 'מהירות', 'אורך', 'לחץ'], 'שיווי משקל', 'analogy'),

      T('al1', 'logic', -1.5, 'מה המספר הבא? 2, 4, 8, 16, ?',
        ['32', '24', '20', '18'], '32', 'series'),
      T('al2', 'logic', -0.8, 'מה המספר הבא? 1, 4, 9, 16, ?',
        ['25', '20', '24', '36'], '25', 'series'),
      T('al3', 'logic', -0.3, 'מה המספר הבא? 1, 1, 2, 3, 5, 8, ?',
        ['13', '11', '12', '15'], '13', 'series'),
            T('al5', 'logic', 0.6, 'כל הציירים רגישים. דנה אינה רגישה. מה נובע בהכרח?',
        ['דנה אינה ציירת', 'דנה ציירת', 'כל הרגישים ציירים', 'דנה רגישה לפעמים'], 'דנה אינה ציירת', 'logic'),
      T('al6', 'logic', 1.9, 'ספר ועט יחד עולים 110 ש״ח. הספר יקר מהעט ב-100 ש״ח. כמה עולה העט?',
        ['5 ש״ח', '10 ש״ח', '15 ש״ח', '55 ש״ח', '100 ש״ח'], '5 ש״ח', 'logic')
    ]
  };

  /* ---------- assembly ---------- */
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function seedRnd(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* מרכיב מבחן: מיון לפי קושי, בלי שני פריטים מאותו תחום ברצף */
  function assemble(bandKey) {
    var bank = BANKS[bandKey];
    var items = bank.items.slice().sort(function (a, b) { return a.d - b.d; });
    var byDom = { visual: [], verbal: [], logic: [] };
    items.forEach(function (it) { byDom[it.dom].push(it); });
    var out = [], last = null, n = items.length;
    while (out.length < n) {
      var cand = Object.keys(byDom).filter(function (d) { return byDom[d].length && d !== last; });
      if (!cand.length) cand = Object.keys(byDom).filter(function (d) { return byDom[d].length; });
      cand.sort(function (x, y) { return byDom[x][0].d - byDom[y][0].d; });
      var pick = cand[0];
      out.push(byDom[pick].shift());
      last = pick;
    }
    return out.map(function (it, i) { return prepare(it, i); });
  }

  /* מכין פריט לתצוגה: בונה אפשרויות ומסמן את הנכונה */
  function prepare(item, n) {
    var rnd = seedRnd(hash(item.id) + 7);
    var p = {};
    for (var k in item) p[k] = item[k];
    p.n = n;
    if (item.kind === 'matrix') {
      p.cells = grid3(item.rules);
      var correct = p.cells[2][2];
      p.correct = correct;
      p.options = shuffle([correct].concat(buildOptions(correct, item.vary, item.rots)), rnd);
      p.answer = p.options.findIndex(function (c) { return key(c) === key(correct); });
    } else if (item.kind === 'series') {
      p.correct = item.next;
      p.options = shuffle([item.next].concat(buildOptions(item.next, item.vary, item.rots)), rnd);
      p.answer = p.options.findIndex(function (c) { return key(c) === key(item.next); });
    } else if (item.kind === 'odd') {
      p.options = shuffle(item.cells.map(function (c, i) { return { cell: c, i: i }; }), rnd);
      p.answer = p.options.findIndex(function (o) { return o.i === item.answer; });
    } else {
      p.options = shuffle(item.options.map(function (t, i) { return { text: t, i: i }; }), rnd);
      p.answer = p.options.findIndex(function (o) { return o.text === item.answer; });
    }
    return p;
  }

  /* ---------- scoring ---------- */
  function normalCDF(z) {
    var b = [0.319381530, -0.356563782, 1.781477937, -1.821255978, 1.330274429];
    var p = 0.2316419, c = 0.39894228;
    if (z < 0) return 1 - normalCDF(-z);
    var t = 1 / (1 + p * z);
    var poly = b[0] * t + b[1] * Math.pow(t, 2) + b[2] * Math.pow(t, 3) + b[3] * Math.pow(t, 4) + b[4] * Math.pow(t, 5);
    return 1 - c * Math.exp(-z * z / 2) * poly;
  }

  /* אומדן ראשׁ (MAP) של היכולת, עם פריור תקני */
  function estimate(items, responses) {
    var best = 0, bestL = -1e9;
    for (var th = -4; th <= 4.0001; th += 0.01) {
      var L = -0.5 * th * th;
      for (var i = 0; i < items.length; i++) {
        var p = 1 / (1 + Math.exp(-(th - items[i].d)));
        L += responses[i] ? Math.log(Math.max(p, 1e-9)) : Math.log(Math.max(1 - p, 1e-9));
      }
      if (L > bestL) { bestL = L; best = th; }
    }
    var info = 1;
    for (var j = 0; j < items.length; j++) {
      var pj = 1 / (1 + Math.exp(-(best - items[j].d)));
      info += pj * (1 - pj);
    }
    return { theta: best, se: 1 / Math.sqrt(info) };
  }

  function score(items, responses) {
    var est = estimate(items, responses);
    var iq = Math.round(100 + 15 * est.theta);
    iq = Math.max(40, Math.min(160, iq));
    var pct = normalCDF(est.theta) * 100;
    var pctRounded = Math.max(1, Math.min(99, Math.round(pct)));
    var halfCi = Math.round(1.96 * 15 * est.se);
    var doms = { visual: [0, 0], verbal: [0, 0], logic: [0, 0] };
    items.forEach(function (it, i) {
      doms[it.dom][1]++;
      if (responses[i]) doms[it.dom][0]++;
    });
    var domPct = {};
    for (var k in doms) domPct[k] = doms[k][1] ? Math.round(100 * doms[k][0] / doms[k][1]) : 0;
    return {
      iq: iq, theta: est.theta, se: est.se,
      percentile: pctRounded, pctExact: pct,
      ciLow: Math.max(40, iq - halfCi), ciHigh: Math.min(160, iq + halfCi),
      domPct: domPct, domRaw: doms
    };
  }

  var API = {
    BANKS: BANKS, assemble: assemble, prepare: prepare, score: score,
    cellSVG: cellSVG, normalCDF: normalCDF, buildOptions: buildOptions, key: key
  };
  global.IQ = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
