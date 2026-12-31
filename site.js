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
