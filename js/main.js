(function () {
  var d = document, WA = '5584998654564';
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero: leitura do traço ----------
     A peça mais forte num quadro, com fios apontando o que faz o realismo dele.
     Entrada em ~1,4 s; depois um detalhe por vez acende (luz na pele + rótulo), 1,25 s cada, ciclo de 5 s. */
  var lei = d.getElementById('leitura'), quadroH = d.getElementById('hQuadro'), fios = d.getElementById('fios');
  var rots = [].slice.call(d.querySelectorAll('#rots .rot')), NS = 'http://www.w3.org/2000/svg', linhas = [];
  function tracar() {
    var L = lei.getBoundingClientRect(), Q = quadroH.querySelector('img').getBoundingClientRect();
    fios.setAttribute('viewBox', '0 0 ' + L.width + ' ' + L.height);
    fios.innerHTML = ''; linhas = [];
    rots.forEach(function (r, i) {
      var x = Q.left - L.left + Q.width * parseFloat(r.style.getPropertyValue('--x')), y = Q.top - L.top + Q.height * parseFloat(r.style.getPropertyValue('--y'));
      var esq = r.classList.contains('rot-e'), R = r.getBoundingClientRect();
      var ly = R.top - L.top + 11, lx = esq ? R.right - L.left + 10 : R.left - L.left - 10;
      var cx = esq ? Q.left - L.left - 18 : Q.right - L.left + 18;
      var p = d.createElementNS(NS, 'path');
      var dentro = esq ? R.right > Q.left : R.left < Q.right;
      if (dentro) { ly = R.top - L.top + R.height / 2; lx = esq ? R.right - L.left : R.left - L.left; }
      p.setAttribute('d', dentro ? 'M' + lx + ' ' + ly + 'L' + x + ' ' + y : 'M' + lx + ' ' + ly + 'H' + cx + 'L' + x + ' ' + y);
      var c = d.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 4);
      var g = d.createElementNS(NS, 'g'); g.appendChild(p); g.appendChild(c); fios.appendChild(g);
      var len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = fios.classList.contains('feito') ? 0 : len;
      p.style.setProperty('--len', len); g.style.setProperty('--i', i);
      linhas.push(g);
    });
  }
  function ligar(i) {
    rots.forEach(function (r, k) { r.classList.toggle('on', k === i); });
    linhas.forEach(function (g, k) { g.classList.toggle('on', k === i); });
    var r = rots[i];
    quadroH.style.setProperty('--fx', (parseFloat(r.style.getPropertyValue('--x')) * 100).toFixed(1) + '%');
    quadroH.style.setProperty('--fy', (parseFloat(r.style.getPropertyValue('--y')) * 100).toFixed(1) + '%');
  }
  function iniciar() {
    tracar();
    if (reduz) { fios.classList.add('feito'); lei.classList.add('pronto'); linhas.forEach(function (g) { g.querySelector('path').style.strokeDashoffset = 0; }); ligar(1); return; }
    requestAnimationFrame(function () { lei.classList.add('pronto'); linhas.forEach(function (g) { g.querySelector('path').style.strokeDashoffset = 0; }); });
    setTimeout(function () { fios.classList.add('feito'); }, 1500);
    var at = 0, vis = true; ligar(0);
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(lei);
    setInterval(function () { if (!vis || d.hidden) return; at = (at + 1) % rots.length; ligar(at); }, 1250);
  }
  var imH = quadroH.querySelector('img');
  if (imH.complete) iniciar(); else imH.addEventListener('load', iniciar);
  var tr; addEventListener('resize', function () { clearTimeout(tr); tr = setTimeout(tracar, 120); });

  /* ---------- topo e gaveta ---------- */
  var topo = d.getElementById('topo'), gav = d.getElementById('gaveta'), burger = d.getElementById('burger');
  function rolar() { topo.classList.toggle('solido', scrollY > 30); }
  addEventListener('scroll', rolar, { passive: true }); rolar();
  function gaveta(a) { gav.hidden = !a; burger.setAttribute('aria-expanded', a); burger.setAttribute('aria-label', a ? 'Fechar menu' : 'Abrir menu'); d.body.style.overflow = a ? 'hidden' : ''; topo.classList.toggle('solido', a || scrollY > 30); }
  burger.addEventListener('click', function () { gaveta(gav.hidden); });
  gav.addEventListener('click', function (e) { if (e.target.closest('a')) gaveta(false); });

  /* ---------- entrada ao rolar ---------- */
  var io = new IntersectionObserver(function (es) {
    var meio = innerWidth / 2; es.forEach(function (e) { if (!e.isIntersecting) return; var r = e.boundingClientRect, dist = Math.abs(r.left + r.width / 2 - meio) / meio; e.target.style.transitionDelay = Math.round(Math.min(1, dist) * 240) + 'ms'; e.target.classList.add('vis'); io.unobserve(e.target); });
  }, { rootMargin: '0px 0px -6% 0px' });
  function observar() { d.querySelectorAll('.rev:not(.vis),.item:not(.vis):not(.sai)').forEach(function (el) { io.observe(el); }); }

  /* ---------- portfólio ---------- */
  var grade = d.getElementById('grade'), mais = d.getElementById('mais'), filtro = 'todos';
  var passoN = matchMedia('(max-width:640px)').matches ? 12 : 24, limite = passoN;
  OBRAS.forEach(function (p, i) {
    var f = d.createElement('figure'); f.className = 'item'; f.tabIndex = 0; f.dataset.i = i;
    f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Ampliar: ' + p.t);
    f.innerHTML = '<div class="fr"><img src="img/p/' + p.c + '.webp" alt="' + p.t + ', tatuagem de Leo Tattoo" width="720" height="900"></div>';
    grade.appendChild(f);
  });
  var itens = [].slice.call(grade.children);
  function visiveis() { return itens.filter(function (el) { return filtro === 'todos' || OBRAS[el.dataset.i].f === filtro; }); }
  function aplicar() {
    var v = visiveis();
    itens.forEach(function (el) { el.classList.add('sai'); });
    v.forEach(function (el, k) { if (k < limite) el.classList.remove('sai'); });
    mais.hidden = v.length <= limite;
    observar();
  }
  aplicar();
  mais.addEventListener('click', function () { limite += passoN; aplicar(); });

  /* lightbox */
  var lb = d.getElementById('lb'), lbImg = d.getElementById('lbImg'), lbCap = d.getElementById('lbCap'), at = 0, lista = [];
  function abrirLb(i) { lista = visiveis().map(function (el) { return +el.dataset.i; }); at = Math.max(0, lista.indexOf(i)); mostrar(); lb.hidden = false; d.body.style.overflow = 'hidden'; }
  function mostrar() { var p = OBRAS[lista[at]]; lbImg.src = 'img/g/' + p.c + '.webp'; lbImg.alt = p.t + ', tatuagem de Leo Tattoo'; lbCap.textContent = p.t; }
  function anda(n) { at = (at + n + lista.length) % lista.length; mostrar(); }
  function fechar() { lb.hidden = true; d.body.style.overflow = ''; }
  grade.addEventListener('click', function (e) { var f = e.target.closest('.item'); if (f) abrirLb(+f.dataset.i); });
  grade.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var f = e.target.closest('.item'); if (f) { e.preventDefault(); abrirLb(+f.dataset.i); } } });
  d.getElementById('lbX').onclick = fechar;
  d.getElementById('lbP').onclick = function () { anda(-1); };
  d.getElementById('lbS').onclick = function () { anda(1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) fechar(); });
  addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') fechar(); if (e.key === 'ArrowLeft') anda(-1); if (e.key === 'ArrowRight') anda(1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 45) anda(dx < 0 ? 1 : -1); tx = null; });

  /* "Quero uma assim": preenche a ideia e leva ao formulário */
  var form = d.getElementById('form'), erro = d.getElementById('erro'), ideia = d.getElementById('ideia');
  d.getElementById('lbQuero').addEventListener('click', function () {
    var p = OBRAS[lista[at]];
    ideia.value = 'Quero uma tatuagem parecida com "' + p.t + '", que vi no seu portfólio. ';
    var mapa = { real: 'Realismo preto e cinza', fine: 'Fineline e floral', esc: 'Escrita' };
    var r = form.querySelector('input[name=estilo][value="' + mapa[p.f] + '"]'); if (r) r.checked = true;
    fechar();
    form.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { form.nome.focus({ preventScroll: true }); }, 700);
  });

  /* ---------- pedido pelo WhatsApp ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(form), nome = (f.get('nome') || '').trim();
    if (!nome) { erro.hidden = false; form.nome.focus(); return; }
    erro.hidden = true;
    var l = ['Olá, Leo! Sou *' + nome + '* e quero um orçamento.', '',
      '*Estilo:* ' + f.get('estilo'),
      '*Local:* ' + ((f.get('local') || '').trim() || 'a definir'),
      '*Tamanho:* ' + f.get('tamanho'),
      '*Disponibilidade:* ' + f.get('quando')];
    var txt = (f.get('ideia') || '').trim();
    if (txt) l.push('', '*Ideia:* ' + txt);
    l.push('', '(pedido enviado pelo site)');
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(l.join('\n')), '_blank', 'noopener');
  });
})();
