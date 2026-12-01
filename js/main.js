(function () {
  var d = document, WA = '5584998654564';
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero: nome gigante e a câmera entrando no traço ----------
     A peça aparece inteira em ~1 s. Ao rolar, aproxima até o olho da mulher
     (pontilhado e sombra) e surge "Atenção a cada traço." Só transform/opacity. */
  var hero = d.getElementById('inicio'), palco = d.getElementById('palco'), peca = d.getElementById('peca'), img = d.getElementById('pecaImg');
  var nomeW = d.getElementById('nomeWrap'), base = d.getElementById('heroBase'), frase = d.getElementById('tracoFrase');
  var FOCO = [.575, .444], ESCALA = 5.2, foco = null;
  function medir() {
    peca.style.transform = 'none';
    var r = img.getBoundingClientRect(), f = peca.getBoundingClientRect();
    if (!r.width) return;
    foco = { x: r.left + r.width * FOCO[0], y: r.top + r.height * FOCO[1] };
    peca.style.transformOrigin = (foco.x - f.left) + 'px ' + (foco.y - f.top) + 'px';
    rolarHero();
  }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rolarHero() {
    if (!foco || reduz) return;
    var total = hero.offsetHeight - innerHeight, p = clamp(-hero.getBoundingClientRect().top / total);
    var e = ease(clamp(p / .82));
    var cx = innerWidth / 2, cy = innerHeight / 2;
    peca.style.transform = 'translate(' + ((cx - foco.x) * e).toFixed(1) + 'px,' + ((cy - foco.y) * e).toFixed(1) + 'px) scale(' + (1 + (ESCALA - 1) * e).toFixed(3) + ')';
    nomeW.style.opacity = 1 - clamp(p / .28);
    nomeW.style.transform = 'translateY(' + (-p * 90).toFixed(1) + 'px)';
    base.style.opacity = p > 0 ? 1 - clamp(p / .16) : '';
    base.style.visibility = p > .16 ? 'hidden' : '';
    palco.style.setProperty('--v', (clamp((p - .3) / .5) * .9).toFixed(3));
    frase.style.opacity = clamp((p - .66) / .2);
    frase.style.transform = 'translateY(calc(-50% + ' + ((1 - clamp((p - .66) / .2)) * 16).toFixed(1) + 'px))';
  }
  if (!reduz) {
    if (img.complete) medir(); else img.addEventListener('load', medir);
    addEventListener('resize', function () { clearTimeout(medir.t); medir.t = setTimeout(medir, 120); });
    addEventListener('scroll', rolarHero, { passive: true });
  }

  /* ---------- fundo: fumaça de tinta em azul-noite (WebGL, meia resolução, só no desktop) ---------- */
  var cv = d.getElementById('fumaca');
  if (!reduz && matchMedia('(min-width:901px)').matches) {
    var gl = cv.getContext('webgl', { alpha: false, antialias: false });
    if (gl) {
      var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      var fs = 'precision mediump float;uniform vec2 r;uniform float t;' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
        'float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}' +
        'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 q=uv*vec2(r.x/r.y,1.)*2.2;' +
        'vec2 w=vec2(fb(q+vec2(0.,t*.04)),fb(q+vec2(5.2,1.3)-t*.03));float f=fb(q+2.4*w+vec2(t*.02,0.));' +
        'float g=smoothstep(.35,.95,f)*(.55+.45*uv.y);vec3 bg=vec3(.039,.055,.078);vec3 c=mix(bg,vec3(.16,.24,.38),g*.55);c+=vec3(.05,.08,.13)*pow(w.x,3.);' +
        'float vi=smoothstep(1.25,.25,length(uv-vec2(.5,.55)));gl_FragColor=vec4(mix(bg,c,vi),1.);}';
      var sh = function (tp, src) { var s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
        var ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't'), vis = true, t0 = performance.now();
        var tam = function () { cv.width = Math.round(cv.clientWidth * .5); cv.height = Math.round(cv.clientHeight * .5); gl.viewport(0, 0, cv.width, cv.height); };
        tam(); addEventListener('resize', tam);
        new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(palco);
        (function quadro(now) {
          if (vis && !d.hidden) { gl.uniform2f(ur, cv.width, cv.height); gl.uniform1f(ut, (now - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); }
          requestAnimationFrame(quadro);
        })(t0);
        requestAnimationFrame(function () { cv.classList.add('on'); });
      }
    }
  }

  /* ---------- topo e gaveta ---------- */
  var topo = d.getElementById('topo'), gav = d.getElementById('gaveta'), burger = d.getElementById('burger');
  function rolar() { topo.classList.toggle('solido', scrollY > 30); }
  addEventListener('scroll', rolar, { passive: true }); rolar();
  function gaveta(a) { gav.hidden = !a; burger.setAttribute('aria-expanded', a); burger.setAttribute('aria-label', a ? 'Fechar menu' : 'Abrir menu'); d.body.style.overflow = a ? 'hidden' : ''; topo.classList.toggle('solido', a || scrollY > 30); }
  burger.addEventListener('click', function () { gaveta(gav.hidden); });
  gav.addEventListener('click', function (e) { if (e.target.closest('a')) gaveta(false); });

  /* ---------- entrada ao rolar ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px' });
  function observar() { d.querySelectorAll('.rev:not(.vis),.item:not(.vis):not(.sai)').forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); }); }

  /* ---------- portfólio ---------- */
  var grade = d.getElementById('grade'), mais = d.getElementById('mais'), filtro = 'todos';
  var passoN = matchMedia('(max-width:640px)').matches ? 12 : 24, limite = passoN;
  d.querySelectorAll('.filtros button').forEach(function (b) {
    var n = b.dataset.f === 'todos' ? OBRAS.length : OBRAS.filter(function (p) { return p.f === b.dataset.f; }).length;
    var c = d.createElement('sup'); c.textContent = n; b.appendChild(c);
  });
  OBRAS.forEach(function (p, i) {
    var f = d.createElement('figure'); f.className = 'item'; f.tabIndex = 0; f.dataset.i = i;
    f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Ampliar: ' + p.t);
    f.innerHTML = '<div class="fr"><img src="img/p/' + p.c + '.webp" alt="' + p.t + ', tatuagem de Leo Tattoo" width="720" height="900"></div><figcaption>' + p.t + '</figcaption>';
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
  d.querySelectorAll('.filtros button').forEach(function (b) {
    b.addEventListener('click', function () {
      d.querySelectorAll('.filtros button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      filtro = b.dataset.f; limite = passoN; aplicar();
    });
  });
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
