(function () {
  var PAGES = ['centre','logo','identity','refresh','about','explore','gqs','hns','middleside','arteme','grey','spoffi','koubaba','contact'];
  var ROOT = document.getElementById('rgm') || document.body;
  var QUERY = ROOT.getAttribute('data-route') === 'query';
  function cur() { return ROOT.getAttribute('data-page'); }
  var shown = false;
  /* every page has its own address, title and description, so Google and shared links can tell them apart */
  function addr(h) { var u = new URL(location.href); u.hash = ''; if (h === 'centre') u.searchParams.delete('p'); else u.searchParams.set('p', h); return u.pathname + u.search; }
  function meta(h) {
    if (!QUERY) return;
    document.title = META[h][0];
    var d = document.querySelector('meta[name="description"]'); if (d) d.setAttribute('content', META[h][1]);
    var c = document.querySelector('link[rel="canonical"]'); if (c) c.setAttribute('href', location.origin + '/' + (h === 'centre' ? '' : '?p=' + h));
  }
  if (QUERY) ROOT.querySelectorAll('a[href^="#"]').forEach(function (a) { var h = a.getAttribute('href').slice(1); if (PAGES.indexOf(h) >= 0) { a.dataset.go = h; a.setAttribute('href', addr(h)); } });
  /* only the page you are on stays in the document, so Google reads one page per address; the others wait in memory */
  var SHEETS = Array.prototype.slice.call(ROOT.querySelectorAll('.page')), SPOT = document.createComment('page');
  SHEETS[0].parentNode.insertBefore(SPOT, SHEETS[0]);
  function byId(id) {
    var el = document.getElementById(id);
    for (var i = 0; !el && i < SHEETS.length; i++) el = SHEETS[i].querySelector('#' + id);
    return el;
  }
  function route() {
    var h = cur();
    SHEETS.forEach(function (p) {
      p.hidden = p.dataset.page !== h;
      if (p.hidden) { if (p.parentNode) p.parentNode.removeChild(p); }
      else if (!p.parentNode) SPOT.parentNode.insertBefore(p, SPOT);
    });
    ROOT.classList.toggle('at-centre', h === 'centre');
    ROOT.classList.remove('entered'); if (h === 'centre') { void ROOT.offsetWidth; ROOT.classList.add('entered'); }
   
    if (shown) { ROOT.classList.remove('switching'); void ROOT.offsetWidth; ROOT.classList.add('switching'); }
    shown = true;
  }
  if (QUERY) {
    ROOT.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-go]'); if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; /* let people open a new tab */
      e.preventDefault(); e.stopPropagation();
      history.pushState(null, '', addr(a.dataset.go)); route();
    });
    window.addEventListener('popstate', route);
  }

  /* the projects travel around the question */
  (function () {
    var box = ROOT.querySelector('.orbit'), discs = Array.prototype.slice.call(ROOT.querySelectorAll('.disc')), paths = ROOT.querySelectorAll('.paths a');
    if (!box) return;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)'), paused = false, off = 0, last = 0, LAP = 60, START = 42, vel = START; /* LAP = seconds for one full turn */
    function hold(el, on, end) {
      ['mouseenter', 'focus'].forEach(function (e) { el.addEventListener(e, function () { paused = true; if (on) on(); }); });
      ['mouseleave', 'blur'].forEach(function (e) { el.addEventListener(e, function () { paused = false; if (end) end(); }); });
    }
    discs.forEach(function (d) { hold(d); });
    /* point at a need, and the projects that answer it light up */
    paths.forEach(function (a) {
      var keys = a.dataset.lit.split(' ');
      hold(a, function () { box.classList.add('asking'); discs.forEach(function (d) { d.classList.toggle('lit', keys.indexOf(d.dataset.k) >= 0); }); },
        function () { box.classList.remove('asking'); discs.forEach(function (d) { d.classList.remove('lit'); }); });
    });
    /* phones have no mouse: the projects light up one by one and say their name */
    var now = box.querySelector('.now'), turn = -1, since = -1e9;
    function tour(ts, small) {
      if (!small || still.matches) { if (turn >= 0) { discs[turn].classList.remove('lit'); turn = -1; now.textContent = ''; } return; }
      if (box.classList.contains('asking')) { now.textContent = ''; turn = -1; since = ts; return; } /* a need is being pointed at: its group stays lit */
      if (ts - since < 2600) return;
      since = ts; if (turn >= 0) discs[turn].classList.remove('lit');
      turn = (turn + 1) % discs.length; discs[turn].classList.add('lit'); now.textContent = discs[turn].querySelector('.tag').textContent;
      now.classList.remove('in'); void now.offsetWidth; now.classList.add('in');
    }
    /* the ring is an oval: walk along its real length, so the gaps between the logos are always equal */
    var arc = [], arcFor = '', pull = discs.map(function () { return 0; });
    function even(deg, rx, ry) {
      var N = 360, id = Math.round(rx) + 'x' + Math.round(ry), i;
      if (id !== arcFor) {
        arcFor = id; arc = [0];
        for (i = 1; i <= N; i++) { var m = (i - .5) * 2 * Math.PI / N; arc[i] = arc[i - 1] + Math.sqrt(Math.pow(rx * Math.sin(m), 2) + Math.pow(ry * Math.cos(m), 2)) * 2 * Math.PI / N; }
      }
      var t = (((deg % 360) + 360) % 360) / 360 * arc[N], lo = 0, hi = N;
      while (hi - lo > 1) { i = (lo + hi) >> 1; if (arc[i] <= t) lo = i; else hi = i; }
      return (lo + (t - arc[lo]) / (arc[hi] - arc[lo] || 1)) * 2 * Math.PI / N;
    }
    function frame(ts) {
      requestAnimationFrame(frame);
      var dt = Math.min(ts - last, 100); last = ts;
      if (box.closest('.page').hidden) { /* leaving the page: forget what was pointed at, so nothing stays stuck on return */
        paused = false; vel = START; if (box.classList.contains('asking')) { box.classList.remove('asking'); discs.forEach(function (d) { d.classList.remove('lit'); }); }
        return;
      }
      /* a quick swing when the page opens, then a calm steady turn; it slows to a stop when you point at something */
      var goal = paused ? 0 : 360 / LAP; vel += (goal - vel) * (1 - Math.exp(-dt / (paused ? 220 : 900)));
      if (!still.matches) off = (off + dt / 1000 * vel) % 360;
      var small = window.innerWidth <= 900, field = box.querySelector('.discs'), w = field.clientWidth, h = field.clientHeight;
      tour(ts, small);
      var base = small ? Math.min(w * .2, h * .16, 130) : Math.min(w * .17, h * .2, 148);
      var rx = w / 2 - base * (small ? .5 : .72), ry = h / 2 - base * (small ? .56 : .7);
      box.style.setProperty('--d', base + 'px');
      /* point at a need: its clients (side by side on the ring) slide together into one group */
      var step = 360 / discs.length, lit = [], tight = Math.max(0, step - base * 1.5 / (arc[360] || 1e9) * 360);
      if (box.classList.contains('asking')) discs.forEach(function (d, i) { if (d.classList.contains('lit')) lit.push(i); });
      discs.forEach(function (d, i) {
        var g = lit.indexOf(i), to = g < 0 ? 0 : ((lit.length - 1) / 2 - g) * tight;
        pull[i] += (to - pull[i]) * (still.matches ? 1 : 1 - Math.exp(-dt / 190));
        var a = even(off + i * step + pull[i] - 64, rx, ry);
        /* names stay on the outside of the ring: above the top logos, below the others, with a soft fade in between */
        var side = Math.sin(a); var up = d.classList.contains('up'), edge = lit.length ? .25 : 0; d.classList.toggle('up', !small && (up ? side < edge : side < -edge)); d.style.setProperty('--name', small ? 1 : Math.min(1, Math.abs(side) / .13).toFixed(2));
        d.style.transform = 'translate(-50%,-50%) translate(' + (w / 2 + rx * Math.cos(a)).toFixed(1) + 'px,' + (h / 2 + ry * Math.sin(a)).toFixed(1) + 'px)';
      });
    }
    requestAnimationFrame(frame);
  })();
  /* home projects: two rows slide sideways, in opposite directions, while you scroll */
  (function () {
    var box = ROOT.querySelector('.show'); if (!box) return;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)'); if (still.matches) { box.classList.add('still'); return; }
    var rows = Array.prototype.slice.call(box.querySelectorAll('.row')), x = [], last = 0, drag = rows.map(function () { return 0; });
    function edge() { return window.innerWidth < 760 ? 20 : 40; }
    /* fingers can also push a row sideways */
    rows.forEach(function (el, i) {
      var px = null;
      el.addEventListener('touchstart', function (e) { px = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchmove', function (e) { if (px === null) return; var n = e.touches[0].clientX; drag[i] += n - px; px = n; }, { passive: true });
      el.addEventListener('touchend', function () { px = null; });
    });
    function move(ts) {
      requestAnimationFrame(move);
      var dt = Math.min(ts - last, 100), vh = window.innerHeight; last = ts;
      if (!box.offsetParent && !box.offsetWidth) return;
      var r = box.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      /* each row passes by completely while it is on the screen, so every project is seen */
      var y = window.scrollY, end = document.documentElement.scrollHeight - vh, ease = 1 - Math.exp(-dt / 130);
      rows.forEach(function (el, i) {
        var q = el.getBoundingClientRect(), t = q.top + y, from = t - vh + q.height * .55, to = Math.min(t - 60, end - 8);
        var goal = Math.max(0, Math.min(1, (y - from) / Math.max(1, to - from))); x[i] = x[i] === undefined ? goal : x[i] + (goal - x[i]) * ease;
        var room = window.innerWidth - el.scrollWidth - 2 * edge(), at = (i ? 1 - x[i] : x[i]) * room + edge();
        drag[i] = Math.max(room + edge() - at, Math.min(edge() - at, drag[i])); el.style.transform = 'translate3d(' + (at + drag[i]).toFixed(1) + 'px,0,0)';
      });
    }
    requestAnimationFrame(move);
  })();
  /* project pages: guideline pages slide, website screens drift, the string draws itself, all while you scroll */
  (function () {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sl = Array.prototype.slice.call(ROOT.querySelectorAll('.cs-slide')), ri = Array.prototype.slice.call(ROOT.querySelectorAll('[data-rise]')), st = Array.prototype.slice.call(ROOT.querySelectorAll('.cs-string path'));
    var gb = ROOT.querySelector('.cs-bars'), gi = gb && gb.firstElementChild, gs = gb ? Array.prototype.slice.call(gb.querySelectorAll('.gbar')) : [];
    if (still || !(sl.length + ri.length + st.length + gs.length)) return;
    sl.forEach(function (e) { e.classList.add('moves'); }); st.forEach(function (e) { e.classList.add('moves'); });
    function part(e) { var r = e.getBoundingClientRect(), v = window.innerHeight; if (!r.width || r.bottom < -100 || r.top > v + 100) return null; return Math.max(0, Math.min(1, (v - r.top) / (v + r.height))); }
    function tick() {
      requestAnimationFrame(tick);
      if (gb) { var gp = part(gb); if (gp !== null) { gs.forEach(function (e, i) { var q = 1 - Math.max(0, Math.min(1, (gp - .16 - i * .07) / .2)); q = q * q * q; e.setAttribute('transform', 'translate(' + (-q * 636).toFixed(1) + ' ' + (-q * 719).toFixed(1) + ')'); }); gi.style.transform = 'translate3d(' + (Math.max(0, Math.min(1, (gp - .36) / .3)) * (gb.clientWidth - gi.offsetWidth)).toFixed(1) + 'px,0,0)'; } }
      sl.forEach(function (e) { var p = part(e), t = e.firstElementChild; if (p === null) return; var g = window.innerWidth < 760 ? 20 : 40, q = Math.max(0, Math.min(1, (p - .28) / .44)); t.style.transform = 'translate3d(' + (g + q * Math.min(0, window.innerWidth - t.scrollWidth - 2 * g)).toFixed(1) + 'px,0,0)'; });
      ri.forEach(function (e) { var p = part(e.parentNode); if (p === null) return; e.style.transform = 'translate3d(0,' + ((p - .5) * e.dataset.rise * Math.min(90, window.innerWidth * .06)).toFixed(1) + 'px,0)'; });
      st.forEach(function (e) { var p = part(e.ownerSVGElement.parentNode); if (p === null) return; e.style.strokeDashoffset = 1 - Math.max(0, Math.min(1, (p - .25) / .3)); });
    }
    requestAnimationFrame(tick);
  })();
  /* HNS: the monogram starts alone and large, then glides left while LEGAL is uncovered as one word, with a soft edge.
     It plays by itself when the band is in view, so it never stops halfway. It is ready to play again once the band has left the screen. */
  (function () {
    var box = ROOT.querySelector('.cs-name'); if (!box || !window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var svg = box.querySelector('svg'), m = svg.querySelector('.hn-m'), l = Array.prototype.slice.call(svg.querySelectorAll('.hn-l')), NS = 'http://www.w3.org/2000/svg';
    var d = document.createElementNS(NS, 'defs'), out = document.createElementNS(NS, 'g'), word = document.createElementNS(NS, 'g'), run = 0, done = false;
    d.innerHTML = '<linearGradient id="hn-soft" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="hn-mask" maskUnits="userSpaceOnUse" x="0" y="150" width="480" height="130"><rect x="0" y="150" width="480" height="130" fill="url(#hn-soft)"/></mask>';
    svg.insertBefore(d, svg.firstChild); svg.insertBefore(out, m); out.setAttribute('mask', 'url(#hn-mask)'); out.appendChild(word); l.forEach(function (g) { word.appendChild(g); });
    var grad = d.querySelector('linearGradient'), SOFT = 90, TIME = 2700;
    function part(t, from, to) { return Math.max(0, Math.min(1, (t - from) / (to - from))); }
    function glide(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function soft(x) { return .5 - Math.cos(Math.PI * x) / 2; }
    function draw(t) {
      var q = glide(part(t, .05, .64)), r = soft(part(t, .48, 1)), e = 60 + r * 330;
      m.setAttribute('transform', 'translate(' + (212.5 - 115.4 * q).toFixed(3) + ' 212.7) scale(' + (1.75 - .75 * q).toFixed(5) + ') translate(-97.1 -212.7)');
      grad.setAttribute('gradientTransform', 'translate(' + e.toFixed(2) + ' 0) scale(' + SOFT + ' 1)');
      word.setAttribute('transform', 'translate(' + (-12 * Math.pow(1 - part(t, .48, 1), 3)).toFixed(3) + ' 0)');
    }
    function play() {
      var id = ++run, t0 = 0; done = true;
      requestAnimationFrame(function step(now) { if (id !== run) return; t0 = t0 || now; var t = Math.min(1, (now - t0) / TIME); draw(t); if (t < 1) requestAnimationFrame(step); });
    }
    draw(0);
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (!e.isIntersecting) { run++; done = false; draw(0); }
      else if (!done && (e.intersectionRatio > .5 || e.intersectionRect.height > window.innerHeight * .45)) play();
    }, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8] }).observe(box);
  })();
  /* before and after: moves with the scroll until somebody takes hold of it */
  (function () {
    var box = ROOT.querySelector('.cs-ba'); if (!box) return;
    var inp = box.querySelector('input'), held = false, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function put(v) { box.style.setProperty('--x', v + '%'); inp.value = v; }
    inp.addEventListener('input', function () { held = true; put(+inp.value); });
    ['pointerdown', 'keydown'].forEach(function (n) { inp.addEventListener(n, function () { held = true; }); });
    if (still) return;
    function tick() {
      if (held) return; requestAnimationFrame(tick);
      var b = box.getBoundingClientRect(), v = window.innerHeight; if (!b.width || b.bottom < -80 || b.top > v + 80) return;
      var q = Math.max(0, Math.min(1, ((v - b.top) / (v + b.height) - .3) / .3)); q = q * q * (3 - 2 * q); put((92 - 66 * q).toFixed(1));
    }
    requestAnimationFrame(tick);
  })();
  /* the four wines: the scroll opens one at a time, a mouse or a finger can choose too */
  (function () {
    var box = ROOT.querySelector('.cs-wines'); if (!box) return;
    var it = Array.prototype.slice.call(box.children), hold = false, now = 0;
    function on(i) { if (i === now) return; now = i; it.forEach(function (e, k) { e.classList.toggle('on', k === i); }); }
    it.forEach(function (e, i) { e.addEventListener('mouseenter', function () { hold = true; on(i); }); e.addEventListener('click', function () { on(i); }); });
    box.addEventListener('mouseleave', function () { hold = false; });
    var last = -1;
    window.addEventListener('scroll', function () {
      if (hold) return; var b = box.getBoundingClientRect(), v = window.innerHeight; if (!b.width || b.bottom < 0 || b.top > v) return;
      var q = ((v - b.top) / (v + b.height) - .3) / .36, i = Math.max(0, Math.min(3, Math.floor(q * 4))); if (i !== last) { last = i; on(i); }
    }, { passive: true });
  })();
  /* Grey: the wolf draws itself, starting from the eye */
  (function () {
    var box = ROOT.querySelector('.gr-draw'); if (!box || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var art = box.querySelector('.gr-art'), ls = Array.prototype.slice.call(box.querySelectorAll('mask path')).map(function (e) { e.style.strokeDasharray = '1 2'; return { e: e, a: +e.dataset.a, b: +e.dataset.b }; }), was = -1;
    function tick() {
      requestAnimationFrame(tick);
      var b = box.getBoundingClientRect(), v = window.innerHeight; if (!b.width || b.bottom < -80 || b.top > v + 80) return;
      var q = Math.max(0, Math.min(1, ((v - b.top) / (v + b.height) - .12) / .34)); if (Math.abs(q - was) < .001 && q !== 1) return; if (q === was) return; was = q;
      if (q >= 1) { art.removeAttribute('mask'); return; }
      art.setAttribute('mask', 'url(#grm)');
      ls.forEach(function (l) { var p = Math.max(0, Math.min(1, (q * 1.02 - l.a) / l.b)); l.e.style.strokeDashoffset = (1 - p).toFixed(3); l.e.style.opacity = p > 0 ? 1 : 0; });
    }
    requestAnimationFrame(tick);
  })();
  /* Koubaba: consonants first, then each small mark and its Latin vowel arrive together.
     It plays by itself when the logo is in view, so it never stops halfway, and is ready again once the logo has left the screen. */
  (function () {
    var box = ROOT.querySelector('.kb-sound'); if (!box || !window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var co = Array.prototype.slice.call(box.querySelectorAll('.co')), vo = Array.prototype.slice.call(box.querySelectorAll('.vo')), run = 0, done = false, TIME = 2800;
    function part(t, from, len) { return Math.max(0, Math.min(1, (t - from) / len)); }
    function soft(x) { return .5 - Math.cos(Math.PI * x) / 2; }
    function out(x) { return 1 - Math.pow(1 - x, 4); }
    function draw(t) {
      co.forEach(function (e, i) { e.style.opacity = soft(part(t, .02 + i * .09, .28)).toFixed(3); });
      vo.forEach(function (e, i) {
        var from = .44 + i * .11, s = out(part(t, from, .34)); e.style.opacity = soft(part(t, from, .2)).toFixed(3);
        e.firstChild.setAttribute('transform', 'translate(0 ' + (-(1 - s) * 46).toFixed(2) + ')'); e.lastChild.setAttribute('transform', 'translate(0 ' + ((1 - s) * 34).toFixed(2) + ')');
      });
    }
    function play() {
      var id = ++run, t0 = 0; done = true;
      requestAnimationFrame(function step(now) { if (id !== run) return; t0 = t0 || now; var t = Math.min(1, (now - t0) / TIME); draw(t); if (t < 1) requestAnimationFrame(step); });
    }
    draw(0);
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (!e.isIntersecting) { run++; done = false; draw(0); }
      else if (!done && (e.intersectionRatio > .45 || e.intersectionRect.height > window.innerHeight * .4)) play();
    }, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8] }).observe(box);
  })();
  /* Work page: one band is open at a time. All bands together never change height, so the page does not jump. */
  (function () {
    var box = ROOT.querySelector('.bands'); if (!box) return;
    var it = Array.prototype.slice.call(box.children), now = 0, mouse = false;
    function on(i) { i = Math.max(0, Math.min(it.length - 1, i)); if (i === now) return; now = i; it.forEach(function (e, k) { e.classList.toggle('on', k === i); }); }
    function at(y) { var b = box.getBoundingClientRect(); return b.height ? Math.floor((y - b.top) / b.height * it.length) : 0; }
    box.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mouse = true; on(at(e.clientY)); } });
    box.addEventListener('pointerleave', function () { mouse = false; });
    it.forEach(function (e, i) { e.firstChild.addEventListener('focus', function () { if (e.firstChild.matches(':focus-visible')) on(i); }); });
    window.addEventListener('scroll', function () { if (mouse) return; var b = box.getBoundingClientRect(); if (!b.height || b.bottom < 0 || b.top > window.innerHeight) return; on(at(window.innerHeight * .56)); }, { passive: true });
  })();
  route();

  /* message form: posts to Web3Forms, which emails the message to Randa's Gmail. The access key is public by design. */
  var MAIL = 'randa.g.mahfouz@gmail.com', ENDPOINT = 'https://api.web3forms.com/submit', FORM_KEY = 'e22d9081-aa3c-42f2-b6c5-f024af3f86e8';
  var PKG = { logo: 'pkg-logo', identity: 'pkg-identity', refresh: 'pkg-refresh' };
  ROOT.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-pkg]'); if (!a) return;
    var p = byId(PKG[a.dataset.pkg]); if (p) p.checked = true;
  }, true);
  var form = byId('order'), note = byId('send-note'), sendBtn = byId('send');
  function val(id) { var el = byId(id); return el ? el.value.trim() : ''; }
  function show(id, on) { var el = byId(id); if (el) el.hidden = !on; }
  if (form) ['f-email', 'f-msg'].forEach(function (id) { byId(id).addEventListener('input', function () { show('err-' + id.slice(2), false); }); });
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = val('f-email'), msg = val('f-msg'), bad = false;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { show('err-email', true); bad = true; }
    if (!msg) { show('err-msg', true); bad = true; }
    if (bad) return;
    var c = form.querySelector('input[name="pkg"]:checked');
    var data = { access_key: FORM_KEY, name: val('f-name') || '(no name)', email: email, interested_in: c ? c.value : 'Not said', message: msg,
      subject: 'New message from your website' + (val('f-name') ? ': ' + val('f-name') : '') };
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || String(j.success) !== 'true') throw new Error(j.message || 'failed'); }); })
      .then(function () {
        byId('s-name').textContent = val('f-name') ? ', ' + val('f-name').split(' ')[0] : '';
        form.hidden = true; show('sent', true);
      })
      .catch(function () {
        note.innerHTML = 'Sorry, the message did not go through. Please email me at <a href="mailto:' + MAIL + '">' + MAIL + '</a> or message me on WhatsApp.';
      })
      .then(function () { sendBtn.disabled = false; sendBtn.textContent = 'Send message'; });
  });
  if (form) byId('again').addEventListener('click', function () { form.reset(); form.hidden = false; show('sent', false); note.textContent = 'I reply within one working day.'; });
  SHEETS.forEach(function (p) { p.querySelectorAll('.copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = byId(btn.dataset.copy), label = btn.textContent;
      var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = label; }, 1600); };
      var fallback = function () { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); };
      try { navigator.clipboard.writeText(el.textContent.trim()).then(done, fallback); } catch (e) { fallback(); }
    });
  }); });
})();
/* a package chosen on another page arrives as ?pkg=logo */
(function () { var k = new URLSearchParams(location.search).get('pkg'), p = k && document.getElementById('pkg-' + k); if (p) p.checked = true; })();
