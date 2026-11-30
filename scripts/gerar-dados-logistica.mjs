// Gera os dados fictícios do experimento "Frota sob a lupa" (Laboratório).
// Nada aqui vem de empresa real: frota, clientes, motoristas e valores são inventados
// a partir das premissas abaixo. A semente fixa faz o resultado ser sempre o mesmo.
//
//   node scripts/gerar-dados-logistica.mjs
//
// Saídas:
//   public/dados/logistica/*.csv          dados brutos para download
//   src/data/logistica-resumo.json        indicadores usados na página do experimento

import { mkdirSync, writeFileSync } from 'node:fs';

// ---------- Premissas (todas fictícias) ----------
const SEMENTE = 20261126;
const INICIO = '2026-05-01';
const FIM = '2026-10-31';
const PRECO_DIESEL = 6.1; // R$/litro
const VELOCIDADE_MEDIA = 55; // km/h
const HORAS_UTEIS_DIA = 11;
const ESTADIA_HORAS_LIVRES = 5; // Lei 11.442/2007: 5 horas livres para carga ou descarga
const ESTADIA_RS_T_H = 1.38; // R$ por tonelada/hora, valor original da lei, sem correção
const PROB_ESTADIA_FATURADA = 0.18; // parte das estadias devidas que é de fato cobrada

const TIPOS = {
  Carreta: { capacidade: 30, kmPorLitro: 2.3, manutencaoKm: 1.05, custoFixoDia: 1100, tarifaKm: 7.8 },
  Truck: { capacidade: 14, kmPorLitro: 3.2, manutencaoKm: 0.75, custoFixoDia: 650, tarifaKm: 5.6 },
  Toco: { capacidade: 8, kmPorLitro: 4.0, manutencaoKm: 0.6, custoFixoDia: 480, tarifaKm: 4.4 },
};

// km: distância do CD até o cliente. espera*: média de horas. retorno: chance de achar carga de volta.
const CLIENTES = [
  { id: 'A', segmento: 'Indústria', regiao: 'Região 1', km: 85, esperaColeta: 1.2, esperaEntrega: 1.5, retorno: 0.75 },
  { id: 'B', segmento: 'Varejo', regiao: 'Região 2', km: 160, esperaColeta: 1.0, esperaEntrega: 3.0, retorno: 0.55 },
  { id: 'C', segmento: 'Agronegócio', regiao: 'Região 5', km: 430, esperaColeta: 1.5, esperaEntrega: 7.5, retorno: 0.15 },
  { id: 'D', segmento: 'Indústria', regiao: 'Região 3', km: 270, esperaColeta: 1.0, esperaEntrega: 2.2, retorno: 0.6 },
  { id: 'E', segmento: 'Varejo', regiao: 'Região 1', km: 60, esperaColeta: 0.8, esperaEntrega: 1.8, retorno: 0.7 },
  { id: 'F', segmento: 'Atacado', regiao: 'Região 4', km: 320, esperaColeta: 1.2, esperaEntrega: 6.0, retorno: 0.3 },
  { id: 'G', segmento: 'Agronegócio', regiao: 'Região 5', km: 390, esperaColeta: 1.5, esperaEntrega: 3.5, retorno: 0.2 },
  { id: 'H', segmento: 'Indústria', regiao: 'Região 3', km: 210, esperaColeta: 1.0, esperaEntrega: 2.0, retorno: 0.65 },
];

// Peso de cada cliente por tipo de veículo (carretas fazem as rotas longas).
const PESOS = {
  Carreta: { A: 0.5, B: 0.5, C: 3, D: 2, E: 0.2, F: 2.5, G: 2.5, H: 1 },
  Truck: { A: 1.5, B: 2.5, C: 0.5, D: 2, E: 1, F: 1.5, G: 0.5, H: 2.5 },
  Toco: { A: 3, B: 2, C: 0, D: 0.3, E: 3, F: 0.2, G: 0, H: 1 },
};

// Veículos com programação de retorno pior que a média (o "achado" que o painel deve revelar).
const VEICULOS_RETORNO_RUIM = ['CM-03', 'CM-07', 'CM-12'];
// Motoristas com mais infrações (o painel deve mostrar a concentração).
const MOTORISTAS_RISCO = ['M-04', 'M-09', 'M-15', 'M-22'];

// Valores das multas por gravidade (CTB, art. 258). Velocidade acima de 50% multiplica por 3.
const INFRACOES = [
  { tipo: 'Velocidade até 20% acima', gravidade: 'Média', valor: 130.16, peso: 34 },
  { tipo: 'Velocidade de 20% a 50% acima', gravidade: 'Grave', valor: 195.23, peso: 16 },
  { tipo: 'Velocidade mais de 50% acima', gravidade: 'Gravíssima', valor: 880.41, peso: 3 },
  { tipo: 'Estacionamento irregular', gravidade: 'Média', valor: 130.16, peso: 14 },
  { tipo: 'Avanço de sinal', gravidade: 'Gravíssima', valor: 293.47, peso: 7 },
  { tipo: 'Uso de celular ao volante', gravidade: 'Gravíssima', valor: 293.47, peso: 6 },
  { tipo: 'Tempo de direção excedido', gravidade: 'Grave', valor: 195.23, peso: 12 },
  { tipo: 'Tráfego em horário restrito', gravidade: 'Média', valor: 130.16, peso: 8 },
];

// ---------- Utilitários ----------
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEMENTE);
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const entre = (a, b) => a + (b - a) * rand();
const r2 = (n) => Math.round(n * 100) / 100;
const r1 = (n) => Math.round(n * 10) / 10;
function sortear(pesos) {
  const total = pesos.reduce((s, [, p]) => s + p, 0);
  let x = rand() * total;
  for (const [item, p] of pesos) if ((x -= p) <= 0) return item;
  return pesos[pesos.length - 1][0];
}
// Espera com cauda longa: a maioria perto da média, algumas bem acima.
const espera = (media) => r2(media * Math.exp(0.5 * normal() - 0.125));
const iso = (d) => d.toISOString().slice(0, 10);
const addDias = (d, n) => new Date(d.getTime() + n * 86400000);

function csv(linhas) {
  const cols = Object.keys(linhas[0]);
  const esc = (v) => (typeof v === 'string' && /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [cols.join(';'), ...linhas.map((l) => cols.map((c) => esc(l[c])).join(';'))].join('\n') + '\n';
}

// ---------- Frota e motoristas ----------
const frota = [];
for (let i = 1; i <= 20; i++) {
  const tipo = i <= 8 ? 'Carreta' : i <= 16 ? 'Truck' : 'Toco';
  const id = `CM-${String(i).padStart(2, '0')}`;
  frota.push({ veiculo: id, tipo, capacidade_t: TIPOS[tipo].capacidade, motorista_titular: `M-${String(i).padStart(2, '0')}` });
}
const FOLGUISTAS = ['M-21', 'M-22', 'M-23', 'M-24'];

// ---------- Viagens ----------
const viagens = [];
const disponivel = Object.fromEntries(frota.map((v) => [v.veiculo, new Date(INICIO)]));
const clientePorId = Object.fromEntries(CLIENTES.map((c) => [c.id, c]));

for (let dia = new Date(INICIO); dia <= new Date(FIM); dia = addDias(dia, 1)) {
  const semana = dia.getUTCDay();
  if (semana === 0) continue; // domingo
  for (const v of frota) {
    if (disponivel[v.veiculo] > dia || rand() > (semana === 6 ? 0.35 : 0.88)) continue;
    const t = TIPOS[v.tipo];
    const cli = clientePorId[sortear(Object.entries(PESOS[v.tipo]))];
    const motorista = rand() < 0.8 ? v.motorista_titular : FOLGUISTAS[Math.floor(rand() * 4)];

    const kmIda = Math.round(cli.km * (1 + 0.05 * normal()));
    const kmVolta = Math.round(kmIda * (1 + 0.03 * normal()));
    const chanceRetorno = cli.retorno * (VEICULOS_RETORNO_RUIM.includes(v.veiculo) ? 0.45 : 1);
    const retornoCarregado = rand() < chanceRetorno;
    const cargaT = r1(t.capacidade * entre(0.7, 1));

    const esperaColeta = espera(cli.esperaColeta);
    const esperaEntrega = espera(cli.esperaEntrega * (semana === 5 ? 1.3 : 1));
    const kmTotal = kmIda + kmVolta;
    const kmVazio = retornoCarregado ? 0 : kmVolta;
    const litros = kmTotal / t.kmPorLitro;
    const custoKm = PRECO_DIESEL / t.kmPorLitro + t.manutencaoKm;
    const custoHoraParada = t.custoFixoDia / HORAS_UTEIS_DIA;

    const receitaIda = kmIda * t.tarifaKm * (1 + 0.04 * normal());
    const receitaRetorno = retornoCarregado ? kmVolta * t.tarifaKm * 0.75 : 0;

    const excedente = Math.max(0, esperaEntrega - ESTADIA_HORAS_LIVRES);
    const estadiaDevida = Math.ceil(excedente) * cargaT * ESTADIA_RS_T_H;
    const estadiaFaturada = estadiaDevida > 0 && rand() < PROB_ESTADIA_FATURADA ? estadiaDevida : 0;

    const horas = kmTotal / VELOCIDADE_MEDIA + 2 + esperaColeta + esperaEntrega + (retornoCarregado ? 2 : 0);
    disponivel[v.veiculo] = addDias(dia, Math.max(1, Math.ceil(horas / HORAS_UTEIS_DIA)));

    viagens.push({
      viagem: `V${String(viagens.length + 1).padStart(5, '0')}`,
      data: iso(dia),
      dia_semana: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][semana],
      veiculo: v.veiculo,
      tipo: v.tipo,
      motorista,
      cliente: `Cliente ${cli.id}`,
      segmento: cli.segmento,
      regiao: cli.regiao,
      carga_t: cargaT,
      km_ida: kmIda,
      km_volta: kmVolta,
      retorno_carregado: retornoCarregado ? 'sim' : 'não',
      km_vazio: kmVazio,
      espera_coleta_h: esperaColeta,
      espera_entrega_h: esperaEntrega,
      litros_diesel: r1(litros),
      custo_km_vazio: r2(kmVazio * custoKm),
      custo_espera: r2((esperaColeta + esperaEntrega) * custoHoraParada),
      custo_variavel: r2(kmTotal * custoKm),
      receita_frete: r2(receitaIda + receitaRetorno),
      estadia_devida: r2(estadiaDevida),
      estadia_faturada: r2(estadiaFaturada),
    });
  }
}

// ---------- Multas ----------
const multas = [];
for (const v of viagens) {
  const risco = MOTORISTAS_RISCO.includes(v.motorista) ? 4 : 1;
  const chance = 0.07 * risco * ((v.km_ida + v.km_volta) / 500);
  if (rand() > chance) continue;
  const inf = sortear(INFRACOES.map((i) => [i, i.peso]));
  const indicado = rand() < 0.72;
  let situacao;
  let motivo = '';
  if (rand() < 0.08) situacao = 'Em recurso';
  else if (!indicado) {
    situacao = 'Absorvida pela empresa';
    motivo = 'Condutor não indicado no prazo';
  } else if (rand() < 0.62) situacao = 'Repassada ao motorista';
  else {
    situacao = 'Absorvida pela empresa';
    motivo = 'Decisão da gestão';
  }
  multas.push({
    multa: `MT${String(multas.length + 1).padStart(4, '0')}`,
    data: v.data,
    viagem: v.viagem,
    veiculo: v.veiculo,
    motorista: v.motorista,
    infracao: inf.tipo,
    gravidade: inf.gravidade,
    valor: inf.valor,
    condutor_indicado: indicado ? 'sim' : 'não',
    situacao,
    motivo_absorcao: motivo,
  });
}

// ---------- Indicadores ----------
const soma = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
const agrupar = (arr, chave) => {
  const m = new Map();
  for (const x of arr) m.set(x[chave], [...(m.get(x[chave]) ?? []), x]);
  return m;
};

const kmTotal = soma(viagens, (v) => v.km_ida + v.km_volta);
const kmVazio = soma(viagens, (v) => v.km_vazio);
const horasEspera = soma(viagens, (v) => v.espera_coleta_h + v.espera_entrega_h);
const estadiaDevida = soma(viagens, (v) => v.estadia_devida);
const estadiaFaturada = soma(viagens, (v) => v.estadia_faturada);
const multasTotal = soma(multas, (m) => m.valor);
const multasAbsorvidas = multas.filter((m) => m.situacao === 'Absorvida pela empresa');
const multasNaoIndicadas = multas.filter((m) => m.motivo_absorcao === 'Condutor não indicado no prazo');
const custoKmVazio = soma(viagens, (v) => v.custo_km_vazio);

const porCliente = [...agrupar(viagens, 'cliente')]
  .map(([cliente, vs]) => {
    const kmV = soma(vs, (v) => v.km_vazio);
    const kmT = soma(vs, (v) => v.km_ida + v.km_volta);
    return {
      cliente,
      segmento: vs[0].segmento,
      viagens: vs.length,
      pct_retorno_vazio: r1((100 * vs.filter((v) => v.retorno_carregado === 'não').length) / vs.length),
      pct_km_vazio: r1((100 * kmV) / kmT),
      custo_km_vazio: Math.round(soma(vs, (v) => v.custo_km_vazio)),
      espera_media_entrega_h: r1(soma(vs, (v) => v.espera_entrega_h) / vs.length),
      espera_media_coleta_h: r1(soma(vs, (v) => v.espera_coleta_h) / vs.length),
      viagens_acima_5h: vs.filter((v) => v.espera_entrega_h > ESTADIA_HORAS_LIVRES).length,
      custo_espera: Math.round(soma(vs, (v) => v.custo_espera)),
      estadia_devida: Math.round(soma(vs, (v) => v.estadia_devida)),
      estadia_faturada: Math.round(soma(vs, (v) => v.estadia_faturada)),
    };
  })
  .sort((a, b) => a.cliente.localeCompare(b.cliente));

const porVeiculo = [...agrupar(viagens, 'veiculo')]
  .map(([veiculo, vs]) => {
    const kmT = soma(vs, (v) => v.km_ida + v.km_volta);
    const kmV = soma(vs, (v) => v.km_vazio);
    return {
      veiculo,
      tipo: vs[0].tipo,
      viagens: vs.length,
      km_total: kmT,
      pct_km_vazio: r1((100 * kmV) / kmT),
      custo_km_vazio: Math.round(soma(vs, (v) => v.custo_km_vazio)),
    };
  })
  .sort((a, b) => a.veiculo.localeCompare(b.veiculo));

const porMotorista = [...agrupar(multas, 'motorista')]
  .map(([motorista, ms]) => ({
    motorista,
    multas: ms.length,
    valor: r2(soma(ms, (m) => m.valor)),
    gravissimas: ms.filter((m) => m.gravidade === 'Gravíssima').length,
  }))
  .sort((a, b) => b.valor - a.valor);

const porSituacao = [...agrupar(multas, 'situacao')].map(([situacao, ms]) => ({
  situacao,
  multas: ms.length,
  valor: r2(soma(ms, (m) => m.valor)),
}));

const porDiaSemana = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d) => {
  const vs = viagens.filter((v) => v.dia_semana === d);
  return { dia: d, espera_media_entrega_h: r1(soma(vs, (v) => v.espera_entrega_h) / vs.length) };
});

const top4 = porMotorista.slice(0, 4);
const motoristasComMulta = porMotorista.length;

// Cenários de recomendação (mesmas premissas, aplicadas aos dados gerados).
const custoKmVazioPorKm = custoKmVazio / kmVazio;
const cenarioRetorno5pp = Math.round(kmTotal * 0.05 * custoKmVazioPorKm);

const resumo = {
  periodo: { inicio: INICIO, fim: FIM, meses: 6 },
  premissas: {
    preco_diesel: PRECO_DIESEL,
    estadia_horas_livres: ESTADIA_HORAS_LIVRES,
    estadia_rs_t_h: ESTADIA_RS_T_H,
    tipos: TIPOS,
  },
  totais: {
    veiculos: frota.length,
    motoristas: 24,
    clientes: CLIENTES.length,
    viagens: viagens.length,
    km_total: kmTotal,
    km_vazio: kmVazio,
    pct_km_vazio: r1((100 * kmVazio) / kmTotal),
    custo_km_vazio: Math.round(custoKmVazio),
    receita_frete: Math.round(soma(viagens, (v) => v.receita_frete)),
    horas_espera: Math.round(horasEspera),
    custo_espera: Math.round(soma(viagens, (v) => v.custo_espera)),
    viagens_acima_5h: viagens.filter((v) => v.espera_entrega_h > ESTADIA_HORAS_LIVRES).length,
    estadia_devida: Math.round(estadiaDevida),
    estadia_faturada: Math.round(estadiaFaturada),
    estadia_nao_cobrada: Math.round(estadiaDevida - estadiaFaturada),
    multas: multas.length,
    multas_valor: r2(multasTotal),
    multas_absorvidas_valor: r2(soma(multasAbsorvidas, (m) => m.valor)),
    pct_multas_absorvidas: r1((100 * soma(multasAbsorvidas, (m) => m.valor)) / multasTotal),
    multas_nao_indicadas: multasNaoIndicadas.length,
    multas_nao_indicadas_valor: r2(soma(multasNaoIndicadas, (m) => m.valor)),
    motoristas_com_multa: motoristasComMulta,
    top4_motoristas_pct_valor: r1((100 * soma(top4, (m) => m.valor)) / multasTotal),
  },
  cenarios: {
    reduzir_km_vazio_5pp: cenarioRetorno5pp,
  },
  por_cliente: porCliente,
  por_veiculo: porVeiculo,
  por_motorista: porMotorista,
  por_situacao_multa: porSituacao,
  por_dia_semana: porDiaSemana,
};

// ---------- Base do dashboard (colunar, para filtrar no navegador) ----------
const MESES = ['mai', 'jun', 'jul', 'ago', 'set', 'out'];
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const SITUACOES = ['Repassada ao motorista', 'Absorvida pela empresa', 'Em recurso'];
const GRAVIDADES = ['Média', 'Grave', 'Gravíssima'];
const motoristas = Array.from({ length: 24 }, (_, i) => `M-${String(i + 1).padStart(2, '0')}`);
const idx = (lista) => Object.fromEntries(lista.map((x, i) => [x, i]));
const iVei = idx(frota.map((v) => v.veiculo));
const iCli = idx(CLIENTES.map((c) => `Cliente ${c.id}`));
const iMot = idx(motoristas);
const iDia = idx(DIAS);
const iSit = idx(SITUACOES);
const iGrav = idx(GRAVIDADES);
const mesDe = (data) => Number(data.slice(5, 7)) - 5;
const viagemPorId = Object.fromEntries(viagens.map((v) => [v.viagem, v]));
const colunas = (linhas, defs) => Object.fromEntries(Object.entries(defs).map(([k, f]) => [k, linhas.map(f)]));

const dashboard = {
  meses: MESES,
  dias: DIAS,
  veiculos: frota.map((v) => ({ id: v.veiculo, tipo: v.tipo })),
  clientes: CLIENTES.map((c) => ({ id: `Cliente ${c.id}`, segmento: c.segmento, regiao: c.regiao, km: c.km })),
  motoristas,
  situacoes: SITUACOES,
  gravidades: GRAVIDADES,
  estadiaHorasLivres: ESTADIA_HORAS_LIVRES,
  viagens: colunas(viagens, {
    mes: (v) => mesDe(v.data),
    dia: (v) => iDia[v.dia_semana],
    vei: (v) => iVei[v.veiculo],
    cli: (v) => iCli[v.cliente],
    mot: (v) => iMot[v.motorista],
    kmIda: (v) => v.km_ida,
    kmVolta: (v) => v.km_volta,
    kmVazio: (v) => v.km_vazio,
    espColeta: (v) => v.espera_coleta_h,
    espEntrega: (v) => v.espera_entrega_h,
    custoVazio: (v) => Math.round(v.custo_km_vazio),
    custoEspera: (v) => Math.round(v.custo_espera),
    estDevida: (v) => Math.round(v.estadia_devida),
    estFaturada: (v) => Math.round(v.estadia_faturada),
    receita: (v) => Math.round(v.receita_frete),
  }),
  multas: colunas(multas, {
    mes: (m) => mesDe(m.data),
    vei: (m) => iVei[m.veiculo],
    cli: (m) => iCli[viagemPorId[m.viagem].cliente],
    mot: (m) => iMot[m.motorista],
    valor: (m) => m.valor,
    sit: (m) => iSit[m.situacao],
    grav: (m) => iGrav[m.gravidade],
    naoIndicada: (m) => (m.motivo_absorcao === 'Condutor não indicado no prazo' ? 1 : 0),
  }),
};

// ---------- Gravação ----------
mkdirSync('public/dados/logistica', { recursive: true });
mkdirSync('src/data', { recursive: true });
writeFileSync('public/dados/logistica/frota.csv', csv(frota));
writeFileSync(
  'public/dados/logistica/clientes.csv',
  csv(CLIENTES.map((c) => ({ cliente: `Cliente ${c.id}`, segmento: c.segmento, regiao: c.regiao, distancia_km: c.km }))),
);
writeFileSync('public/dados/logistica/viagens.csv', csv(viagens));
writeFileSync('public/dados/logistica/multas.csv', csv(multas));
writeFileSync('src/data/logistica-resumo.json', JSON.stringify(resumo, null, 2) + '\n');
writeFileSync('src/data/logistica-dashboard.json', JSON.stringify(dashboard) + '\n');

console.log(`${viagens.length} viagens, ${multas.length} multas.`);
console.log(JSON.stringify(resumo.totais, null, 2));
