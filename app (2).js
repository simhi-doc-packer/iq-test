/* ============================================================
   מבחן IQ — ממשק המשתמש
   ============================================================ */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var DOM_LABEL = { visual: 'ויזואלי', verbal: 'מילולי', logic: 'לוגי' };
  var DOM_NAME = { visual: 'ויזואלי', verbal: 'מילולי', logic: 'לוגי' };

  var G = {
    m: { start: 'התחל מבחן', pace: 'אין זמן קצוב — ענה בקצב שלך' },
    f: { start: 'התחילי מבחן', pace: 'אין זמן קצוב — עני בקצב שלך' },
    o: { start: 'התחילו מבחן', pace: 'אין זמן קצוב — ענו בקצב שלך' }
  };

  var state = {
    ageChoice: null, exactAge: null, gender: null,
    band: null, items: [], idx: 0, answers: [], locked: false
  };

  function bandForAge(age) {
    if (age >= 18) return '18+';
    if (age <= 9) return '6-9';
    if (age <= 13) return '10-13';
    return '14-17';
  }

  /* ---------------- welcome ---------------- */
  function fillAges(min, max) {
    var sel = $('#exactAge');
    sel.innerHTML = '';
    for (var a = min; a <= max; a++) {
      var o = document.createElement('option');
      o.value = a; o.textContent = a + ' שנים';
      sel.appendChild(o);
    }
  }

  function refreshStart() {
    var ok = state.gender && (state.ageChoice === 'adult' || state.exactAge);
    var btn = $('#startBtn');
    btn.disabled = !ok;
    btn.textContent = state.gender ? G[state.gender].start : 'התחל מבחן';
  }

  function bindWelcome() {
    document.querySelectorAll('#ageSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('#ageSeg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        state.ageChoice = b.dataset.age;
        var wrap = $('#exactWrap');
        if (state.ageChoice === 'adult') {
          state.exactAge = null; wrap.hidden = true;
        } else if (state.ageChoice === 'child') {
          fillAges(6, 17);
          $('#exactHint').textContent = 'הנורמות והשאלות מותאמות לגיל המדויק (קבוצות 6–9, 10–13, 14–17).';
          wrap.hidden = false;
          state.exactAge = +$('#exactAge').value;
        } else {
          fillAges(6, 90);
          $('#exactHint').textContent = 'בחר/י גיל מדויק: ילדים 6–17 או מבוגרים 18–90.';
          wrap.hidden = false;
          state.exactAge = +$('#exactAge').value;
        }
        refreshStart();
      });
    });

    $('#exactAge').addEventListener('change', function () {
      state.exactAge = +this.value;
      refreshStart();
    });

    document.querySelectorAll('#genderSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('#genderSeg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        state.gender = b.dataset.g;
        $('#testFoot').textContent = G[state.gender].pace;
        refreshStart();
      });
    });

    $('#startBtn').addEventListener('click', startTest);
    $('#quitBtn').addEventListener('click', confirmQuit);
    $('#againBtn').addEventListener('click', function () {
      show('welcome');
      state.items = []; state.idx = 0; state.answers = []; state.locked = false;
      state.ageChoice = null; state.gender = null; state.exactAge = null;
      document.querySelectorAll('#ageSeg button, #genderSeg button').forEach(function (b) {
        b.classList.remove('on');
      });
      $('#exactWrap').hidden = true;
      var sb = $('#startBtn');
      sb.disabled = true;
      sb.textContent = 'התחל מבחן';
      $('#testFoot').textContent = 'אין זמן קצוב';
      $('#pbarFill').style.width = '0';
    });
  }

  function show(name) {
    ['welcome', 'test', 'result'].forEach(function (n) {
      $('#screen-' + n).classList.toggle('on', n === name);
    });
  }

  /* ---------------- test ---------------- */
  function startTest() {
    var age = state.ageChoice === 'adult' ? 30 : state.exactAge;
    state.band = state.ageChoice === 'adult' ? '18+' : bandForAge(age);
    state.items = IQ.assemble(state.band);
    state.idx = 0; state.answers = []; state.locked = false;
    show('test');
    $('#testFoot').textContent = G[state.gender].pace;
    renderQ();
  }

  function renderQ() {
    var it = state.items[state.idx];
    $('#pText').textContent = 'שאלה ' + (state.idx + 1) + ' מתוך ' + state.items.length;
    $('#pbarFill').style.width = (state.idx / state.items.length * 100) + '%';
    $('#domChip').textContent = DOM_LABEL[it.dom];
    $('#qText').textContent = it.q;

    var stage = $('#stage'), opts = $('#opts');
    stage.innerHTML = ''; opts.innerHTML = '';
    stage.style.display = '';
    stage.style.flex = '';
    opts.className = 'opts';
    opts.style.margin = '';

    if (it.kind === 'matrix') {
      var g = document.createElement('div');
      g.className = 'matrix';
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var cell = document.createElement('div');
          cell.className = 'mcell';
          if (r === 2 && c === 2) {
            cell.className += ' miss';
            cell.innerHTML = '<span>?</span>';
          } else {
            cell.innerHTML = IQ.cellSVG(it.cells[r][c], 90);
          }
          g.appendChild(cell);
        }
      }
      stage.appendChild(g);
    } else if (it.kind === 'series') {
      var s = document.createElement('div');
      s.className = 'series';
      it.seq.forEach(function (cell) {
        var d = document.createElement('div');
        d.className = 'mcell';
        d.innerHTML = IQ.cellSVG(cell, 66);
        s.appendChild(d);
      });
      var q = document.createElement('div');
      q.className = 'mcell miss';
      q.innerHTML = '<span>?</span>';
      s.appendChild(q);
      stage.appendChild(s);
    }

    if (it.kind === 'text') {
      opts.className = 'opts tall';
      stage.style.display = 'none';
      opts.style.margin = 'auto 0';
      it.options.forEach(function (o, i) {
        var b = document.createElement('button');
        b.className = 'opt';
        b.type = 'button';
        b.textContent = o.text;
        b.addEventListener('click', function () { pick(i, b); });
        opts.appendChild(b);
      });
    } else {
      if (it.options.length <= 4) opts.className = 'opts two';
      it.options.forEach(function (o, i) {
        var b = document.createElement('button');
        b.className = 'opt';
        b.type = 'button';
        var cell = (it.kind === 'odd') ? o.cell : o;
        b.innerHTML = IQ.cellSVG(cell, 84);
        b.addEventListener('click', function () { pick(i, b); });
        opts.appendChild(b);
      });
    }
  }

  function pick(i, btn) {
    if (state.locked) return;
    state.locked = true;
    btn.classList.add('sel');
    var it = state.items[state.idx];
    state.answers.push(i === it.answer);
    setTimeout(function () {
      state.locked = false;
      if (state.idx + 1 < state.items.length) {
        state.idx++;
        renderQ();
      } else {
        finish();
      }
    }, 240);
  }

  function confirmQuit() {
    var m = $('#modal');
    $('#sheet').innerHTML =
      '<h3>לצאת מהמבחן?</h3><p>התשובות שינתנו עד כה לא יישמרו.</p>' +
      '<button class="primary" id="stayBtn" style="margin-top:6px">להמשיך במבחן</button>' +
      '<button class="ghost" id="leaveBtn" style="margin-top:8px">יציאה</button>';
    m.classList.add('on');
    $('#stayBtn').addEventListener('click', function () { m.classList.remove('on'); });
    $('#leaveBtn').addEventListener('click', function () {
      m.classList.remove('on');
      state.items = []; state.answers = []; state.idx = 0;
      show('welcome');
    });
  }

  /* ---------------- result ---------------- */
  function bandInfo(iq) {
    if (iq >= 130) return { t: 'גבוה במיוחד', c: '#6d28d9', bg: '#f1e8ff' };
    if (iq >= 120) return { t: 'גבוה', c: '#1d4ed8', bg: '#e3edff' };
    if (iq >= 110) return { t: 'מעל הממוצע', c: '#2563eb', bg: '#e6f0ff' };
    if (iq >= 90) return { t: 'ממוצע', c: '#0f766e', bg: '#e0f5f1' };
    if (iq >= 80) return { t: 'מתחת לממוצע', c: '#b45309', bg: '#fdf0dc' };
    if (iq >= 70) return { t: 'נמוך מהממוצע', c: '#c2410c', bg: '#fdeae0' };
    return { t: 'נמוך', c: '#b91c1c', bg: '#fde5e5' };
  }

  function interpretation(iq, domPct) {
    var base;
    if (iq >= 130) base = 'הביצוע מצביע על יכולת הפשטה ולמידה מהירה ברמה גבוהה מאוד.';
    else if (iq >= 120) base = 'הביצוע גבוה מהממוצע באופן מובהק, עם חשיבה מופשטת מהירה.';
    else if (iq >= 110) base = 'הביצוע מעל הממוצע: פתרון בעיות חדשות וזיהוי דפוסים עובדים היטב.';
    else if (iq >= 90) base = 'הביצוע בטווח הממוצע — הטווח שבו נמצאת רוב האוכלוסייה.';
    else if (iq >= 80) base = 'הביצוע מתחת לממוצע. ייתכן שהמבחן לא התאים לתנאים (עייפות, לחץ, רעש) או שהמטלות היו מאתגרות.';
    else base = 'הביצוע נמוך מהממוצע. תוצאה כזו יכולה לנבוע מהרבה גורמים — עייפות, חוסר ריכוז, שפה או תרגול מועט במטלות מסוג זה.';

    var keys = ['visual', 'verbal', 'logic'];
    var best = keys[0], worst = keys[0];
    keys.forEach(function (k) {
      if (domPct[k] > domPct[best]) best = k;
      if (domPct[k] < domPct[worst]) worst = k;
    });
    var extra = '';
    if (domPct[best] - domPct[worst] >= 25) {
      extra = ' נקודת חוזק בולטת: ' + DOM_NAME[best] + ' (' + domPct[best] + '%), ולעומתה ' + DOM_NAME[worst] + ' (' + domPct[worst] + '%).';
    } else {
      extra = ' הפרופיל מאוזן בין התחומים.';
    }
    return base + extra;
  }

  function curveSVG(iq) {
    var W = 320, H = 118, min = 40, max = 160, padL = 8, padR = 8;
    var baseY = H - 20, topY = 6;
    function X(v) { return padL + (v - min) / (max - min) * (W - padL - padR); }
    function Y(v) { return baseY - Math.exp(-Math.pow(v - 100, 2) / (2 * 225)) * (baseY - topY); }

    var curve = '', area = 'M' + X(min).toFixed(1) + ' ' + baseY;
    for (var v = min; v <= max; v += 1) {
      curve += (v === min ? 'M' : 'L') + X(v).toFixed(1) + ' ' + Y(v).toFixed(1) + ' ';
      if (v <= iq) area += 'L' + X(v).toFixed(1) + ' ' + Y(v).toFixed(1) + ' ';
    }
    area += 'L' + X(Math.min(iq, max)).toFixed(1) + ' ' + baseY + ' Z';

    var ticks = [55, 70, 85, 100, 115, 130, 145];
    var labels = ticks.map(function (t) {
      return '<text x="' + X(t).toFixed(1) + '" y="' + (baseY + 14) + '" text-anchor="middle" font-size="8.5" fill="#93a1b8">' + t + '</text>';
    }).join('');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block">' +
      '<path d="' + area + '" fill="rgba(47,91,255,.12)"/>' +
      '<path d="' + curve + '" fill="none" stroke="#2f5bff" stroke-width="2"/>' +
      '<line x1="' + padL + '" y1="' + baseY + '" x2="' + (W - padR) + '" y2="' + baseY + '" stroke="#dbe3f4" stroke-width="1"/>' +
      '<line x1="' + X(iq).toFixed(1) + '" y1="' + Y(iq).toFixed(1) + '" x2="' + X(iq).toFixed(1) + '" y2="' + baseY + '" stroke="#7a5cff" stroke-width="1.6" stroke-dasharray="3 2"/>' +
      '<circle cx="' + X(iq).toFixed(1) + '" cy="' + Y(iq).toFixed(1) + '" r="4.5" fill="#7a5cff" stroke="#fff" stroke-width="2"/>' +
      '<text x="' + X(iq).toFixed(1) + '" y="' + Math.max(10, Y(iq) - 8).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#4c1d95">' + iq + '</text>' +
      labels +
      '</svg>';
  }

  function finish() {
    var res = IQ.score(state.items, state.answers);
    var b = bandInfo(res.iq);
    var bandLabel = IQ.BANKS[state.band].label;
    var num = function (t) { return '<span class="num">' + t + '</span>'; };
    var ageLine = state.ageChoice === 'adult'
      ? 'מבוגרים ' + num('18+')
      : 'גיל ' + num(String(state.exactAge)) + ' · קבוצת גיל ' + num(bandLabel);

    $('#rScore').textContent = res.iq;
    var rb = $('#rBand');
    rb.textContent = b.t;
    rb.style.color = b.c;
    rb.style.background = b.bg;
    $('#rPct').innerHTML = 'אחוזון <b>' + res.percentile + '</b> — גבוה מ־' + res.percentile +
      '% מבני קבוצת הגיל (' + num(bandLabel) + ')';
    $('#rCi').innerHTML = 'טווח מדידה ' + num('95%') + ': ' + num(res.ciLow + '–' + res.ciHigh) + ' · ' + ageLine;
    $('#curveBox').innerHTML = curveSVG(res.iq);

    var rows = '';
    ['visual', 'verbal', 'logic'].forEach(function (k) {
      var p = res.domPct[k];
      rows += '<div class="drow"><div class="dname">' + DOM_NAME[k] + '</div>' +
        '<div class="dbar"><i style="width:' + p + '%"></i></div>' +
        '<div class="dval">' + p + '%</div></div>';
    });
    $('#domRows').innerHTML = rows;
    $('#rText').textContent = interpretation(res.iq, res.domPct);

    show('result');
    $('#screen-result').scrollTop = 0;
  }

  /* ---------------- debug view (hash only) ---------------- */
  function renderDebug() {
    var wrap = document.createElement('div');
    var appEl = document.getElementById('app');
    if (appEl) appEl.style.display = 'none';
    document.documentElement.style.overflow = 'visible';
    document.body.style.overflow = 'visible';
    document.body.style.height = 'auto';
    wrap.style.cssText = 'background:#fff;padding:12px;direction:rtl;font-family:system-ui';
    Object.keys(IQ.BANKS).forEach(function (band) {
      var h = document.createElement('h2');
      h.textContent = 'קבוצה ' + band;
      wrap.appendChild(h);
      IQ.BANKS[band].items.forEach(function (raw, idx) {
        var it = IQ.prepare(raw, idx);
        var box = document.createElement('div');
        box.style.cssText = 'border:1px solid #ccc;border-radius:8px;padding:8px;margin:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
        var head = document.createElement('div');
        head.style.cssText = 'width:170px;font-size:11px';
        head.innerHTML = '<b>' + it.id + '</b> · ' + it.dom + ' · d=' + it.d + '<br>' + it.q;
        box.appendChild(head);

        if (it.kind === 'matrix') {
          var g = document.createElement('div');
          g.style.cssText = 'display:grid;grid-template-columns:repeat(3,44px);gap:3px';
          for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
            var d = document.createElement('div');
            d.style.cssText = 'width:44px;height:44px;border:1px solid #ddd;border-radius:6px;display:flex;align-items:center;justify-content:center';
            d.innerHTML = (r === 2 && c === 2) ? '<span>?</span>' : IQ.cellSVG(it.cells[r][c], 40);
            g.appendChild(d);
          }
          box.appendChild(g);
        } else if (it.kind === 'series') {
          var s = document.createElement('div');
          s.style.cssText = 'display:flex;gap:3px';
          it.seq.forEach(function (cell) {
            var d2 = document.createElement('div');
            d2.style.cssText = 'width:40px;height:40px;border:1px solid #ddd;border-radius:6px';
            d2.innerHTML = IQ.cellSVG(cell, 36);
            s.appendChild(d2);
          });
          var q2 = document.createElement('div');
          q2.style.cssText = 'width:40px;height:40px;border:1px dashed #aaa;border-radius:6px;display:flex;align-items:center;justify-content:center';
          q2.textContent = '?';
          s.appendChild(q2);
          box.appendChild(s);
        }

        var og = document.createElement('div');
        og.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap';
        it.options.forEach(function (o, i) {
          var cell = document.createElement('div');
          var ok = (i === it.answer);
          cell.style.cssText = 'min-width:44px;height:44px;border:2px solid ' + (ok ? '#16a34a' : '#ddd') + ';border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:12px;padding:2px';
          if (it.kind === 'text') cell.textContent = o.text;
          else cell.innerHTML = IQ.cellSVG(it.kind === 'odd' ? o.cell : o, 38);
          og.appendChild(cell);
        });
        box.appendChild(og);
        wrap.appendChild(box);
      });
    });
    document.body.appendChild(wrap);
  }

  /* ---------------- boot ---------------- */
  if (location.hash === '#debug') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderDebug);
    else renderDebug();
    return;
  }
  bindWelcome();
  fillAges(6, 90);
  show('welcome');
})();
