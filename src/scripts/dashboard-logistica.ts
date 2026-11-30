// Dashboard do experimento "Frota sob a lupa": relatório de uma tela com filtros cruzados,
// animações, tooltips e uma frase de leitura em cada painel, recalculada a cada filtro.
// Os dados vêm de src/data/logistica-dashboard.json, gerado por scripts/gerar-dados-logistica.mjs.
import data from '../data/logistica-dashboard.json';

type Filtros = { mes: number | null; tipo: string | null; cli: number | null; vei: number | null; mot: number | null };

const V = data.viagens;
const M = data.multas;
const NV = V.mes.length;
const NM = M.mes.length;
const tipoVei = data.veiculos.map((v) => v.tipo);
const LIVRES = data.estadiaHorasLivres;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

const fmt0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const reais = (n: number) => `R$ ${fmt0.format(n)}`;
const reaisCurto = (n: number) =>
  n >= 1e6 ? `R$ ${fmt1.format(n / 1e6)} mi` : n >= 1e4 ? `R$ ${fmt0.format(n / 1e3)} mil` : reais(n);
const pct = (n: number) => `${fmt1.format(n)}%`;
const SVG = 'http://www.w3.org/2000/svg';
const DIAS_LONGOS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function sv(tag: string, attrs: Record<string, string | number> = {}) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

// Frase com trechos em destaque, montada sem innerHTML.
type Trecho = string | { b: string } | { em: string };
function frase(alvo: HTMLElement, trechos: Trecho[]) {
  const texto = trechos.map((t) => (typeof t === 'string' ? t : 'b' in t ? t.b : t.em)).join('');
  if (alvo.dataset.texto === texto) return;
  alvo.dataset.texto = texto;
  alvo.replaceChildren(
    ...trechos.map((t) => (typeof t === 'string' ? document.createTextNode(t) : 'b' in t ? el('b', undefined, t.b) : el('em', undefined, t.em))),
  );
  alvo.removeAttribute('data-swap');
  void alvo.offsetWidth; // reinicia a animação
  alvo.setAttribute('data-swap', '');
}

// ---------- Filtros ----------
function passaViagem(i: number, f: Filtros, ignorar?: keyof Filtros) {
  return (
    (ignorar === 'mes' || f.mes === null || V.mes[i] === f.mes) &&
    (ignorar === 'tipo' || f.tipo === null || tipoVei[V.vei[i]] === f.tipo) &&
    (ignorar === 'cli' || f.cli === null || V.cli[i] === f.cli) &&
    (ignorar === 'vei' || f.vei === null || V.vei[i] === f.vei) &&
    (ignorar === 'mot' || f.mot === null || V.mot[i] === f.mot)
  );
}
function passaMulta(i: number, f: Filtros, ignorar?: keyof Filtros) {
  return (
    (ignorar === 'mes' || f.mes === null || M.mes[i] === f.mes) &&
    (ignorar === 'tipo' || f.tipo === null || tipoVei[M.vei[i]] === f.tipo) &&
    (ignorar === 'cli' || f.cli === null || M.cli[i] === f.cli) &&
    (ignorar === 'vei' || f.vei === null || M.vei[i] === f.vei) &&
    (ignorar === 'mot' || f.mot === null || M.mot[i] === f.mot)
  );
}

type Agregado = {
  viagens: number;
  km: number;
  kmVazio: number;
  horas: number;
  custoVazio: number;
  custoEspera: number;
  estadia: number;
  multas: number;
  multasAbsorvidas: number;
  receita: number;
};
function agregar(f: Filtros, ignorar?: keyof Filtros, mes?: number): Agregado {
  const a: Agregado = { viagens: 0, km: 0, kmVazio: 0, horas: 0, custoVazio: 0, custoEspera: 0, estadia: 0, multas: 0, multasAbsorvidas: 0, receita: 0 };
  for (let i = 0; i < NV; i++) {
    if (!passaViagem(i, f, ignorar) || (mes !== undefined && V.mes[i] !== mes)) continue;
    a.viagens++;
    a.km += V.kmIda[i] + V.kmVolta[i];
    a.kmVazio += V.kmVazio[i];
    a.horas += V.espColeta[i] + V.espEntrega[i];
    a.custoVazio += V.custoVazio[i];
    a.custoEspera += V.custoEspera[i];
    a.estadia += V.estDevida[i] - V.estFaturada[i];
    a.receita += V.receita[i];
  }
  for (let i = 0; i < NM; i++) {
    if (!passaMulta(i, f, ignorar) || (mes !== undefined && M.mes[i] !== mes)) continue;
    a.multas += M.valor[i];
    if (M.sit[i] === 1) a.multasAbsorvidas += M.valor[i];
  }
  return a;
}
const oculto = (a: Agregado) => a.custoVazio + a.custoEspera + a.estadia + a.multasAbsorvidas;
const pctVazio = (a: Agregado) => (a.km ? (100 * a.kmVazio) / a.km : 0);

// ---------- Números animados ----------
const atual = new WeakMap<Element, number>();
function contar(alvo: Element, valor: number, formato: (n: number) => string) {
  const de = atual.get(alvo) ?? 0;
  atual.set(alvo, valor);
  if (reduzido || de === valor) {
    alvo.textContent = formato(valor);
    return;
  }
  const t0 = performance.now();
  const dur = 900;
  const passo = (t: number) => {
    const p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 4);
    alvo.textContent = formato(de + (valor - de) * e);
    if (p < 1 && atual.get(alvo) === valor) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// ---------- Tooltip ----------
type Linha = { cor?: string; texto: string };
function criarTooltip(box: HTMLElement) {
  return {
    mostrar(x: number, y: number, valor: string, titulo: string, linhas: Linha[] = []) {
      box.replaceChildren(el('strong', undefined, valor), el('span', undefined, titulo));
      for (const l of linhas) {
        const row = el('div', 'row');
        if (l.cor) {
          const i = el('i');
          i.style.background = `var(${l.cor})`;
          row.append(i);
        }
        row.append(document.createTextNode(l.texto));
        box.append(row);
      }
      box.hidden = false;
      const r = box.getBoundingClientRect();
      const left = x + 16 + r.width > window.innerWidth ? x - r.width - 12 : x + 16;
      const top = y + 16 + r.height > window.innerHeight ? y - r.height - 12 : y + 16;
      box.style.left = `${Math.max(8, left)}px`;
      box.style.top = `${Math.max(8, top)}px`;
    },
    esconder() {
      box.hidden = true;
    },
  };
}
function comTooltip(alvo: Element, tip: ReturnType<typeof criarTooltip>, conteudo: () => [string, string, Linha[]?]) {
  alvo.addEventListener('pointermove', (e) => {
    const ev = e as PointerEvent;
    tip.mostrar(ev.clientX, ev.clientY, ...conteudo());
  });
  alvo.addEventListener('pointerleave', () => tip.esconder());
  alvo.addEventListener('focus', () => {
    const r = (alvo as HTMLElement).getBoundingClientRect();
    tip.mostrar(r.right, r.top, ...conteudo());
  });
  alvo.addEventListener('blur', () => tip.esconder());
}

export function iniciarDashboard(raiz: HTMLElement) {
  const f: Filtros = { mes: null, tipo: null, cli: null, vei: null, mot: null };
  const $ = <T extends Element = HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const tip = criarTooltip($('[data-tip-box]'));
  const insight = (k: string) => $(`[data-insight="${k}"]`);

  raiz.querySelectorAll<HTMLElement>('[data-anim]').forEach((e, i) => e.style.setProperty('--i', String(i)));

  // ---------- Controles ----------
  const sel = $<HTMLSelectElement>('select[data-filter="cli"]');
  data.clientes.forEach((c, i) => sel.append(new Option(`${c.id} · ${c.segmento}`, String(i))));
  sel.addEventListener('change', () => definir('cli', sel.value === '' ? null : Number(sel.value), true));

  raiz.querySelectorAll<HTMLElement>('.seg').forEach((grupo) => {
    const chave = grupo.dataset.filter as 'mes' | 'tipo';
    grupo.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      const v = b.dataset.value ?? '';
      definir(chave, v === '' ? null : chave === 'mes' ? Number(v) : v, true);
    });
  });
  $('[data-reset]').addEventListener('click', () => {
    Object.assign(f, { mes: null, tipo: null, cli: null, vei: null, mot: null });
    render();
  });

  // Clique no mesmo item desliga o filtro; nos controles do topo, o valor vale como está.
  function definir<K extends keyof Filtros>(k: K, v: Filtros[K], direto = false) {
    f[k] = !direto && f[k] === v ? null : v;
    tip.esconder();
    render();
  }

  // ---------- Composição do custo oculto ----------
  const partes = [
    { nome: 'Km rodado vazio', cor: '--dash-empty', valor: (a: Agregado) => a.custoVazio },
    { nome: 'Caminhão parado', cor: '--dash-wait', valor: (a: Agregado) => a.custoEspera },
    { nome: 'Estadia não cobrada', cor: '--dash-fee', valor: (a: Agregado) => a.estadia },
    { nome: 'Multas absorvidas', cor: '--dash-fine', valor: (a: Agregado) => a.multasAbsorvidas },
  ];
  const comp = $('[data-chart="comp"]');
  const compLeg = $('[data-chart="comp-legend"]');
  const segs = partes.map((p) => {
    const i = el('i');
    i.style.background = `var(${p.cor})`;
    i.style.flexGrow = '0';
    comp.append(i);
    const li = el('li');
    const k = el('span', 'key');
    k.style.background = `var(${p.cor})`;
    const b = el('b');
    li.append(k, document.createTextNode(p.nome), b);
    compLeg.append(li);
    const s = { i, b, valor: 0, share: 0 };
    comTooltip(i, tip, () => [reais(s.valor), p.nome, [{ texto: `${pct(s.share)} do custo oculto` }]]);
    return s;
  });

  // ---------- 01 Colunas por mês ----------
  const colsBox = $('[data-chart="meses"]');
  const cols = data.meses.map((m, i) => {
    const b = el('button', 'col');
    b.type = 'button';
    b.setAttribute('aria-label', `Filtrar ${m}`);
    const p = el('span', 'col__pct');
    const stack = el('span', 'col__stack');
    stack.style.height = '0%';
    const vaz = el('span', 'col__seg col__seg--empty');
    const car = el('span', 'col__seg col__seg--loaded');
    stack.append(vaz, car);
    b.append(p, stack, el('span', 'col__label', m));
    b.addEventListener('click', () => definir('mes', i));
    colsBox.append(b);
    const c = { b, p, stack, vaz, car, km: 0, vazio: 0 };
    comTooltip(b, tip, () => [
      pct(c.km ? (100 * c.vazio) / c.km : 0),
      `km sem carga em ${m}`,
      [
        { cor: '--dash-loaded', texto: `${fmt0.format(c.km - c.vazio)} km carregado` },
        { cor: '--dash-empty', texto: `${fmt0.format(c.vazio)} km vazio` },
      ],
    ]);
    return c;
  });

  // ---------- 02 Clientes ----------
  const cliBox = $('[data-chart="clientes"]');
  const cliBars = data.clientes.map((c, i) => {
    const b = el('button', 'hbar');
    b.type = 'button';
    const nome = el('span', 'hbar__name', c.id);
    const track = el('span', 'hbar__track');
    const fill = el('span', 'hbar__fill');
    fill.style.background = 'var(--dash-empty)';
    track.append(fill);
    const val = el('span', 'hbar__val');
    b.append(nome, track, val);
    b.addEventListener('click', () => definir('cli', i));
    cliBox.append(b);
    const o = { b, nome, fill, val, viagens: 0, vazias: 0, custo: 0, flag: null as HTMLElement | null };
    comTooltip(b, tip, () => [
      pct(o.viagens ? (100 * o.vazias) / o.viagens : 0),
      `${c.id} · ${c.segmento}, ${c.km} km do CD`,
      [
        { texto: `${o.vazias} de ${o.viagens} viagens voltaram vazias` },
        { cor: '--dash-empty', texto: `${reais(o.custo)} em km vazio` },
      ],
    ]);
    return o;
  });

  // ---------- 03 Mapa de calor ----------
  const heat = $('[data-chart="heat"]');
  heat.append(el('span'));
  data.dias.forEach((d) => heat.append(el('span', 'heat__h', d)));
  const HEAT_MAX = 9;
  const celulas: { c: HTMLButtonElement; cli: number; dia: number; media: number; n: number; acima: number }[] = [];
  data.clientes.forEach((cl, ci) => {
    heat.append(el('span', 'heat__row', cl.id.replace('Cliente ', 'Cli. ')));
    data.dias.forEach((_, di) => {
      const c = el('button', 'cell');
      c.type = 'button';
      c.setAttribute('aria-label', `${cl.id}, ${DIAS_LONGOS[di]}`);
      c.style.backgroundColor = 'var(--dash-heat-lo)';
      const cel = { c, cli: ci, dia: di, media: 0, n: 0, acima: 0 };
      c.addEventListener('click', () => definir('cli', ci));
      comTooltip(c, tip, () => [
        `${fmt1.format(cel.media)} h`,
        `${cl.id} · ${DIAS_LONGOS[di]}, espera média na entrega`,
        [{ texto: `${cel.acima} de ${cel.n} viagens acima de ${LIVRES} h` }],
      ]);
      heat.append(c);
      celulas.push(cel);
    });
  });

  // ---------- 04 Frota ----------
  const frotaBox = $('[data-chart="frota"]');
  const caminhoes = data.veiculos.map((v, i) => {
    const b = el('button', 'truck');
    b.type = 'button';
    const top = el('span', 'truck__top');
    const nome = el('b', undefined, v.id);
    const val = el('span', 'truck__val');
    top.append(nome, val);
    const meter = el('span', 'meter');
    const fill = el('span', 'meter__fill');
    const avg = el('span', 'meter__avg');
    meter.append(fill, avg);
    b.setAttribute('aria-label', `${v.id}, ${v.tipo}`);
    b.append(top, meter);
    b.addEventListener('click', () => definir('vei', i));
    frotaBox.append(b);
    const o = { b, val, fill, avg, pct: 0, media: 0, custo: 0, viagens: 0 };
    comTooltip(b, tip, () => [
      pct(o.pct),
      `${v.id} · ${v.tipo}, km sem carga`,
      [
        { texto: `Média do tipo: ${pct(o.media)}` },
        { cor: '--dash-empty', texto: `${reais(o.custo)} em km vazio` },
        { texto: `${o.viagens} viagens` },
      ],
    ]);
    return o;
  });

  // ---------- 05 Motoristas ----------
  const motBox = $('[data-chart="motoristas"]');

  // ---------- 06 Dispersão (redesenhada no tamanho do painel) ----------
  const sc = $<SVGSVGElement>('[data-chart="scatter"]');
  const eixos = sv('g');
  const zona = sv('rect', { class: 'zone' });
  const limite = sv('line', { class: 'limit' });
  const limiteTxt = sv('text', { class: 'limit-label', 'text-anchor': 'end' });
  limiteTxt.textContent = `${LIVRES} h livres`;
  const dotsG = sv('g');
  const anel = sv('circle', { r: 6, class: 'focus-ring', visibility: 'hidden' });
  sc.append(zona, eixos, limite, limiteTxt, dotsG, anel);
  const dots: SVGElement[] = [];
  for (let i = 0; i < NV; i++) {
    const d = sv('circle', { r: 2.6, class: `dot ${V.kmVazio[i] > 0 ? 'dot--empty' : 'dot--loaded'}` }) as SVGElement;
    dots.push(d);
    dotsG.append(d);
  }
  const XMAX = 500;
  const YMAX = 16;
  let W = 400;
  let H = 200;
  const P = { l: 34, r: 6, t: 6, b: 18 };
  const x = (km: number) => P.l + (Math.min(km, XMAX) / XMAX) * (W - P.l - P.r);
  const y = (h: number) => H - P.b - (Math.min(h, YMAX) / YMAX) * (H - P.t - P.b);
  function desenharDispersao() {
    const r = sc.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    W = r.width;
    H = r.height;
    sc.setAttribute('viewBox', `0 0 ${W} ${H}`);
    eixos.replaceChildren();
    for (let h = 0; h <= YMAX; h += 4) {
      eixos.append(sv('line', { x1: P.l, x2: W - P.r, y1: y(h), y2: y(h), class: 'grid-line' }));
      const t = sv('text', { x: P.l - 6, y: y(h) + 4, 'text-anchor': 'end' });
      t.textContent = `${h} h`;
      eixos.append(t);
    }
    for (let k = 0; k <= XMAX; k += 100) {
      const t = sv('text', { x: x(k), y: H - 2, 'text-anchor': k === 0 ? 'start' : k === XMAX ? 'end' : 'middle' });
      t.textContent = k === XMAX ? `${k} km` : String(k);
      eixos.append(t);
    }
    zona.setAttribute('x', String(P.l));
    zona.setAttribute('y', String(y(YMAX)));
    zona.setAttribute('width', String(W - P.l - P.r));
    zona.setAttribute('height', String(y(LIVRES) - y(YMAX)));
    for (const [k, v] of Object.entries({ x1: P.l, x2: W - P.r, y1: y(LIVRES), y2: y(LIVRES) })) limite.setAttribute(k, String(v));
    limiteTxt.setAttribute('x', String(W - P.r - 2));
    limiteTxt.setAttribute('y', String(y(LIVRES) - 5));
    for (let i = 0; i < NV; i++) {
      dots[i].setAttribute('cx', x(V.kmIda[i]).toFixed(1));
      dots[i].setAttribute('cy', y(V.espEntrega[i]).toFixed(1));
    }
  }
  new ResizeObserver(() => desenharDispersao()).observe(sc);
  sc.addEventListener('pointermove', (e) => {
    const r = sc.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let melhor = -1;
    let dist = 16 * 16;
    for (let i = 0; i < NV; i++) {
      if (!passaViagem(i, f)) continue;
      const dx = x(V.kmIda[i]) - px;
      const dy = y(V.espEntrega[i]) - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < dist) {
        dist = d2;
        melhor = i;
      }
    }
    if (melhor < 0) {
      anel.setAttribute('visibility', 'hidden');
      tip.esconder();
      return;
    }
    anel.setAttribute('cx', String(x(V.kmIda[melhor])));
    anel.setAttribute('cy', String(y(V.espEntrega[melhor])));
    anel.setAttribute('visibility', 'visible');
    const vazia = V.kmVazio[melhor] > 0;
    tip.mostrar(
      e.clientX,
      e.clientY,
      `${fmt1.format(V.espEntrega[melhor])} h de espera`,
      `${data.clientes[V.cli[melhor]].id} · ${data.veiculos[V.vei[melhor]].id} · ${DIAS_LONGOS[V.dia[melhor]]}, ${data.meses[V.mes[melhor]]}`,
      [
        { texto: `${V.kmIda[melhor]} km de ida` },
        { cor: vazia ? '--dash-empty' : '--dash-loaded', texto: vazia ? 'Voltou vazio' : 'Voltou carregado' },
      ],
    );
  });
  sc.addEventListener('pointerleave', () => {
    anel.setAttribute('visibility', 'hidden');
    tip.esconder();
  });

  // ---------- Renderização ----------
  function render() {
    // Estado dos controles
    raiz.querySelectorAll<HTMLElement>('.seg').forEach((g) => {
      const k = g.dataset.filter as 'mes' | 'tipo';
      g.querySelectorAll('button').forEach((b) => {
        const v = b.dataset.value ?? '';
        b.setAttribute('aria-pressed', String(f[k] === null ? v === '' : String(f[k]) === v));
      });
    });
    sel.value = f.cli === null ? '' : String(f.cli);
    const chips = $('[data-chips]');
    chips.replaceChildren();
    const chip = (texto: string, k: 'vei' | 'mot') => {
      const b = el('button', 'chip');
      b.type = 'button';
      b.append(document.createTextNode(texto), el('span', undefined, '×'));
      b.setAttribute('aria-label', `Remover filtro ${texto}`);
      b.addEventListener('click', () => definir(k, null, true));
      chips.append(b);
    };
    if (f.vei !== null) chip(data.veiculos[f.vei].id, 'vei');
    if (f.mot !== null) chip(data.motoristas[f.mot], 'mot');
    ($('[data-reset]') as HTMLButtonElement).hidden = Object.values(f).every((v) => v === null);

    // Faixa de números
    const a = agregar(f);
    const porMes = data.meses.map((_, m) => agregar(f, 'mes', m));
    const total = oculto(a);
    contar($('[data-kpi="oculto"]'), total, reaisCurto);
    $('[data-hero-note]').textContent = a.viagens
      ? `${pct((100 * total) / Math.max(1, a.receita))} do frete faturado · ${reais(total / a.viagens)} por viagem`
      : 'Nenhuma viagem neste filtro';
    partes.forEach((p, i) => {
      const v = p.valor(a);
      segs[i].valor = v;
      segs[i].share = total ? (100 * v) / total : 0;
      segs[i].i.style.flexGrow = String(v);
      segs[i].b.textContent = reaisCurto(v);
    });

    const kpis: { k: string; v: (x: Agregado) => number; fmt: (n: number) => string; ruimSobe: boolean }[] = [
      { k: 'viagens', v: (x) => x.viagens, fmt: fmt0.format, ruimSobe: false },
      { k: 'pctVazio', v: pctVazio, fmt: pct, ruimSobe: true },
      { k: 'horas', v: (x) => x.horas, fmt: (n) => `${fmt0.format(n)} h`, ruimSobe: true },
      { k: 'estadia', v: (x) => x.estadia, fmt: reaisCurto, ruimSobe: true },
      { k: 'multas', v: (x) => x.multas, fmt: reaisCurto, ruimSobe: true },
    ];
    for (const k of kpis) {
      contar($(`[data-kpi="${k.k}"]`), k.v(a), k.fmt);
      const serie = porMes.map(k.v);
      desenharSpark($<SVGSVGElement>(`[data-spark="${k.k}"]`), serie, f.mes);
      const delta = $(`[data-delta="${k.k}"]`);
      if (f.mes !== null && f.mes > 0 && serie[f.mes - 1]) {
        const d = ((serie[f.mes] - serie[f.mes - 1]) / serie[f.mes - 1]) * 100;
        delta.dataset.dir = d >= 0 ? 'up' : 'down';
        delta.dataset.tone = Math.abs(d) < 1 ? '' : (d > 0) === k.ruimSobe ? 'bad' : 'good';
        delta.textContent = `${fmt1.format(Math.abs(d))}% vs ${data.meses[f.mes - 1]}`;
      } else {
        delete delta.dataset.dir;
        delete delta.dataset.tone;
        delta.textContent = f.mes === null ? 'mai → out' : 'primeiro mês';
      }
    }

    // 01 Colunas
    const maxKm = Math.max(1, ...porMes.map((m) => m.km));
    let pior = -1;
    cols.forEach((c, i) => {
      const m = porMes[i];
      c.km = m.km;
      c.vazio = m.kmVazio;
      c.stack.style.height = `${(m.km / maxKm) * 82}%`;
      c.vaz.style.flexGrow = String(m.kmVazio);
      c.car.style.flexGrow = String(m.km - m.kmVazio);
      c.p.textContent = m.km ? pct(pctVazio(m)) : '–';
      c.b.dataset.dim = String(f.mes !== null && f.mes !== i);
      c.b.setAttribute('aria-pressed', String(f.mes === i));
      if (m.km && (pior < 0 || pctVazio(m) > pctVazio(porMes[pior]))) pior = i;
    });
    const kmVazioSem = porMes.reduce((s, m) => s + m.kmVazio, 0);
    frase(insight('meses'), pior < 0
      ? ['Sem viagens neste filtro.']
      : [{ b: `${fmt0.format(kmVazioSem)} km` }, ' rodados sem carga no semestre. Pior mês: ', { em: `${data.meses[pior]}, ${pct(pctVazio(porMes[pior]))}` }, '.']);

    // 02 Clientes
    for (const c of cliBars) Object.assign(c, { viagens: 0, vazias: 0, custo: 0 });
    for (let i = 0; i < NV; i++) {
      if (!passaViagem(i, f, 'cli')) continue;
      const c = cliBars[V.cli[i]];
      c.viagens++;
      if (V.kmVazio[i] > 0) c.vazias++;
      c.custo += V.custoVazio[i];
    }
    const ordemCli = [...cliBars.keys()].sort((p, q) => taxa(cliBars[q]) - taxa(cliBars[p]));
    ordemCli.forEach((ci) => cliBox.append(cliBars[ci].b)); // reordena; a transição de largura continua
    cliBars.forEach((c, i) => {
      const p = taxa(c);
      c.fill.style.width = `${p}%`;
      c.val.textContent = c.viagens ? pct(p) : '–';
      c.b.dataset.dim = String(f.cli !== null && f.cli !== i);
      c.b.setAttribute('aria-pressed', String(f.cli === i));
      const critico = p > 60;
      if (critico && !c.flag) {
        c.flag = el('span', 'flag', '!');
        c.flag.setAttribute('aria-hidden', 'true');
        c.nome.append(c.flag);
      } else if (!critico && c.flag) {
        c.flag.remove();
        c.flag = null;
      }
    });
    const criticos = cliBars.filter((c) => taxa(c) > 60);
    const custoCrit = criticos.reduce((s, c) => s + c.custo, 0);
    const custoTodos = cliBars.reduce((s, c) => s + c.custo, 0);
    frase(insight('clientes'), criticos.length
      ? [{ b: `${criticos.length} ${criticos.length > 1 ? 'clientes' : 'cliente'}` }, ' com mais de 60% de volta vazia somam ', { em: pct((100 * custoCrit) / Math.max(1, custoTodos)) }, ' do custo de km vazio.']
      : ['Nenhum cliente acima de 60% de volta vazia.']);

    // 03 Mapa de calor
    const soma = celulas.map(() => ({ s: 0, n: 0, acima: 0 }));
    for (let i = 0; i < NV; i++) {
      if (!passaViagem(i, f, 'cli')) continue;
      const k = V.cli[i] * data.dias.length + V.dia[i];
      soma[k].s += V.espEntrega[i];
      soma[k].n++;
      if (V.espEntrega[i] > LIVRES) soma[k].acima++;
    }
    let quentes = 0;
    let maxCel = celulas[0];
    celulas.forEach((c, k) => {
      c.n = soma[k].n;
      c.acima = soma[k].acima;
      c.media = c.n ? soma[k].s / c.n : 0;
      const t = Math.min(100, (c.media / HEAT_MAX) * 100);
      c.c.style.backgroundColor = c.n ? `color-mix(in oklab, var(--dash-heat-hi) ${t.toFixed(0)}%, var(--dash-heat-lo))` : 'var(--dash-panel-2)';
      c.c.style.color = t > 55 ? 'var(--dash-bg)' : 'var(--dash-text)';
      c.c.textContent = c.n ? fmt1.format(c.media) : '–';
      c.c.dataset.hot = String(c.media > LIVRES);
      c.c.style.opacity = f.cli !== null && f.cli !== c.cli ? '0.3' : '1';
      if (c.media > LIVRES) quentes++;
      if (c.media > maxCel.media) maxCel = c;
    });
    frase(insight('heat'), maxCel.n
      ? [{ b: `${quentes} de ${celulas.length}` }, ' combinações passam das 5 h livres. Pior: ', { em: `${data.clientes[maxCel.cli].id} na ${DIAS_LONGOS[maxCel.dia]}, ${fmt1.format(maxCel.media)} h` }, '.']
      : ['Sem viagens neste filtro.']);

    // 04 Frota
    const vd = data.veiculos.map(() => ({ km: 0, vazio: 0, custo: 0, viagens: 0 }));
    for (let i = 0; i < NV; i++) {
      if (!passaViagem(i, f, 'vei')) continue;
      const d = vd[V.vei[i]];
      d.km += V.kmIda[i] + V.kmVolta[i];
      d.vazio += V.kmVazio[i];
      d.custo += V.custoVazio[i];
      d.viagens++;
    }
    const mediaTipo: Record<string, number> = {};
    for (const t of ['Carreta', 'Truck', 'Toco']) {
      const ids = data.veiculos.map((v, i) => (v.tipo === t && vd[i].km ? i : -1)).filter((i) => i >= 0);
      mediaTipo[t] = ids.length ? ids.reduce((s, i) => s + (100 * vd[i].vazio) / vd[i].km, 0) / ids.length : 0;
    }
    const ESC = 60;
    const foraDaCurva: string[] = [];
    let custoFora = 0;
    caminhoes.forEach((c, i) => {
      const d = vd[i];
      const p = d.km ? (100 * d.vazio) / d.km : 0;
      const media = mediaTipo[data.veiculos[i].tipo];
      Object.assign(c, { pct: p, media, custo: d.custo, viagens: d.viagens });
      c.val.textContent = d.km ? pct(p) : '–';
      c.fill.style.width = `${Math.min(100, (p / ESC) * 100)}%`;
      c.avg.style.left = `${Math.min(100, (media / ESC) * 100)}%`;
      const hot = d.km > 0 && p > media + 5;
      if (hot) {
        foraDaCurva.push(data.veiculos[i].id);
        custoFora += d.custo;
      }
      c.b.dataset.hot = String(hot);
      c.b.dataset.sel = String(f.vei === i);
      c.b.dataset.dim = String(d.km === 0 || (f.vei !== null && f.vei !== i));
      c.b.setAttribute('aria-pressed', String(f.vei === i));
    });
    frase(insight('frota'), foraDaCurva.length
      ? [{ em: foraDaCurva.join(' e ') }, foraDaCurva.length > 1 ? ' rodam' : ' roda', ' vazio mais de 5 pontos acima da média do tipo: ', { b: reaisCurto(custoFora) }, ' em km vazio.']
      : ['Nenhum veículo fora da curva do próprio tipo.']);

    // 05 Motoristas
    const md = data.motoristas.map(() => [0, 0, 0]);
    let naoInd = 0;
    let naoIndValor = 0;
    let totalM = 0;
    for (let i = 0; i < NM; i++) {
      if (!passaMulta(i, f, 'mot')) continue;
      md[M.mot[i]][M.sit[i]] += M.valor[i];
      totalM += M.valor[i];
      if (M.naoIndicada[i]) {
        naoInd++;
        naoIndValor += M.valor[i];
      }
    }
    const ranking = md
      .map((v, i) => ({ i, v, t: v[0] + v[1] + v[2] }))
      .filter((r) => r.t > 0)
      .sort((p, q) => q.t - p.t)
      .slice(0, 8);
    const maxM = Math.max(1, ...ranking.map((r) => r.t));
    const top4 = ranking.slice(0, 4).reduce((s, r) => s + r.t, 0);
    frase(insight('multas'), totalM
      ? [{ b: `${naoInd} multas (${reaisCurto(naoIndValor)})` }, ' ficaram com a empresa por falta de indicação do condutor. Os 4 primeiros somam ', { em: pct((100 * top4) / totalM) }, '.']
      : ['Nenhuma multa neste filtro.']);
    motBox.replaceChildren();
    ranking.forEach((r, pos) => {
      const b = el('button', 'hbar');
      b.type = 'button';
      const track = el('span', 'hbar__track');
      const cores = ['--dash-loaded', '--dash-empty', '--dash-neutral'];
      const fills = r.v
        .map((valor, s) => ({ valor, s }))
        .filter(({ valor }) => valor > 0)
        .map(({ valor, s }) => {
          const fl = el('span', 'hbar__fill');
          fl.style.background = `var(${cores[s]})`;
          track.append(fl);
          return { fl, w: (valor / maxM) * 100 };
        });
      b.append(el('span', 'hbar__name', data.motoristas[r.i]), track, el('span', 'hbar__val', reaisCurto(r.t)));
      b.dataset.dim = String(f.mot !== null && f.mot !== r.i);
      b.setAttribute('aria-pressed', String(f.mot === r.i));
      b.addEventListener('click', () => definir('mot', r.i));
      comTooltip(b, tip, () => [
        reais(r.t),
        `${data.motoristas[r.i]} · ${pct((100 * r.t) / Math.max(1, totalM))} das multas`,
        [
          { cor: '--dash-loaded', texto: `${reais(r.v[0])} repassada` },
          { cor: '--dash-empty', texto: `${reais(r.v[1])} absorvida` },
          { cor: '--dash-neutral', texto: `${reais(r.v[2])} em recurso` },
        ],
      ]);
      motBox.append(b);
      setTimeout(() => fills.forEach(({ fl, w }) => (fl.style.width = `${w}%`)), reduzido ? 0 : 30 + pos * 50);
    });
    if (!ranking.length) motBox.append(el('p', 'insight', 'Sem multas para mostrar.'));

    // 06 Dispersão
    let noFiltro = 0;
    let longas = 0;
    let longasVazias = 0;
    for (let i = 0; i < NV; i++) {
      const ok = passaViagem(i, f);
      dots[i].dataset.off = String(!ok);
      if (!ok) continue;
      noFiltro++;
      if (V.espEntrega[i] > LIVRES) {
        longas++;
        if (V.kmVazio[i] > 0) longasVazias++;
      }
    }
    frase(insight('scatter'), noFiltro
      ? [{ b: `${longas} de ${fmt0.format(noFiltro)}` }, ' viagens esperaram mais de 5 h. Dessas, ', { em: pct((100 * longasVazias) / Math.max(1, longas)) }, ' ainda voltaram vazias.']
      : ['Sem viagens neste filtro.']);
  }

  function taxa(c: { viagens: number; vazias: number }) {
    return c.viagens ? (100 * c.vazias) / c.viagens : 0;
  }

  function desenharSpark(svg: SVGSVGElement, serie: number[], sel: number | null) {
    const max = Math.max(...serie) || 1;
    const min = Math.min(...serie);
    const pad = (max - min) * 0.3 || max * 0.1;
    const lo = Math.max(0, min - pad);
    const px = (i: number) => (i / (serie.length - 1)) * 120;
    const py = (v: number) => 30 - ((v - lo) / (max - lo || 1)) * 24;
    const pts = serie.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`);
    svg.replaceChildren(
      sv('path', { d: `M0,32 L${pts.join(' L')} L120,32 Z`, class: 'area' }),
      sv('path', { d: `M${pts.join(' L')}`, class: 'line' }),
    );
    if (sel !== null) svg.append(sv('line', { x1: px(sel), x2: px(sel), y1: 0, y2: 32, class: 'sel' }));
  }

  // Primeira renderização no quadro seguinte, para as barras crescerem a partir do zero.
  requestAnimationFrame(() => {
    desenharDispersao();
    render();
  });
}
