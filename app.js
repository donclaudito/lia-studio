/* Lia Studio — app.js
   SPA sem dependências. Roteamento por hash (#preproducao, #preproducao/decupagem, ...).
   Estado persistido em localStorage. */
'use strict';

/* ------------------------------------------------------------------ utils */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const fmtDur = (s) => {
  s = Number(s) || 0;
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60), r = s % 60;
  return r ? `${m}m${String(r).padStart(2, '0')}` : `${m}m`;
};
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);
const daysUntil = (iso) => {
  if (!iso) return null;
  const end = new Date(iso + 'T23:59:59');
  const now = new Date();
  return Math.ceil((end - now) / 86400000);
};
const dateBR = (iso) => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const STATUS = {
  ideia: { label: 'Ideia', next: 'roteiro' },
  roteiro: { label: 'Em roteiro', next: 'aprovado' },
  aprovado: { label: 'Aprovado', next: 'filmado' },
  filmado: { label: 'Filmado', next: 'ideia' },
};
// status de episódio: mesmas chaves, rótulos de série
const EP_STATUS = { ideia: 'Ideia', roteiro: 'Em roteiro', aprovado: 'Aprovado', filmado: 'Gravado' };
const PLANOS = ['Geral', 'Plano médio', 'Primeiro plano', 'Close', 'Detalhe', 'Plano-sequência', 'Contra-plano'];
const ANGULOS = ['Frontal', '3/4', 'Perfil', 'Plongée', 'Contra-plongée', 'Aéreo', 'Subjetiva'];
const MOVIMENTOS = ['Fixo', 'Panorâmica', 'Travelling', 'Handheld', 'Dolly', 'Zoom', 'Steadicam'];
const LENTES = ['16mm', '24mm', '35mm', '50mm', '85mm', '135mm'];
const VISUAIS = ['🎬', '🌊', '🌅', '👤', '🏫', '🎣', '⛵', '🌾', '🪝', '🎤', '📚', '💧'];
const FASES = ['Roteiro', 'Elenco', 'Locação', 'Equipe', 'Arte', 'Jurídico'];
const TABS = [
  { id: 'roteiro', label: 'Roteiro' },
  { id: 'decupagem', label: 'Decupagem' },
  { id: 'storyboard', label: 'Storyboard' },
  { id: 'personagens', label: 'Personagens' },
  { id: 'locacoes', label: 'Locações' },
  { id: 'cronograma', label: 'Cronograma' },
  { id: 'checklist', label: 'Checklist' },
];

/* ------------------------------------------------------------------ icons */
const icon = (name) => {
  const p = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    clapper: '<path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8Z"/><path d="m4 8 1-4h4L7 8l4-4h4l-2 4 4-4h3l-1 4"/>',
    sparkles: '<path d="m12 3 1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8L12 3Z"/><path d="M19 14l.9 2.3 2.1.9-2.1.9L19 20.4l-.9-2.3-2.1-.9 2.1-.9L19 14Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M8 4v16M16 4v16"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    external: '<path d="M14 3h7v7"/><path d="M21 3 10 14"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  }[name] || '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
};

/* ------------------------------------------------------------------ store */
const KEY = 'lia-studio.v1';

const CHECKLIST_SEED = [
  { fase: 'Roteiro', texto: 'Sinopse aprovada pelo cliente', feito: true },
  { fase: 'Roteiro', texto: 'Roteiro v3 revisado', feito: true },
  { fase: 'Roteiro', texto: 'Decupagem técnica fechada', feito: false },
  { fase: 'Roteiro', texto: 'Storyboard aprovado', feito: false },
  { fase: 'Elenco', texto: 'Testes de elenco concluídos', feito: true },
  { fase: 'Elenco', texto: 'Contratos e autorizações de imagem', feito: false },
  { fase: 'Locação', texto: 'Visita técnica à praia', feito: true },
  { fase: 'Locação', texto: 'Autorização de gravação na escola', feito: false },
  { fase: 'Locação', texto: 'Plano B para chuva', feito: false },
  { fase: 'Equipe', texto: 'Direção e fotografia confirmadas', feito: true },
  { fase: 'Equipe', texto: 'Fechar assistente de câmera', feito: false },
  { fase: 'Arte', texto: 'Figurino dos pescadores', feito: false },
  { fase: 'Arte', texto: 'Aluguel de drone reservado', feito: false },
  { fase: 'Jurídico', texto: 'Liberação de uso de imagem', feito: false },
  { fase: 'Jurídico', texto: 'Seguro da produção ativo', feito: false },
];

function seedProject() {
  const hoje = new Date();
  const prazo = new Date(hoje.getTime() + 40 * 86400000);
  const d1 = new Date(hoje.getTime() + 25 * 86400000);
  const d2 = new Date(hoje.getTime() + 26 * 86400000);

  const elenco = [
    { id: 'ch_zilda', nome: 'Dona Zilda', papel: 'Protagonista', descricao: 'Pescadora há 42 anos, lidera a associação de marisqueiras.', arco: 'Do cansaço à esperança: vê a escola do filho virar futuro da comunidade.', refs: 'Voz rouca, olhar firme, mãos marcadas pelo sal.', dna: 'Mulher, 62 anos, pele morena, cabelo grisalho preso em coque baixo, olhos castanhos, rugas marcadas, camisa floral azul desbotada, colar de conchas.', dnaTravado: true },
    { id: 'ch_joao', nome: 'Seu João', papel: 'Coadjuvante', descricao: 'Pescador de 63 anos, guardião do barco e das histórias do mar.', arco: 'Aprende a ensinar o ofício para as crianças.', refs: 'Camisa listrada, chapéu de palha, cachimbo apagado.', dna: 'Homem, 63 anos, pele bronzeada, barba grisalha curta, chapéu de palha, camisa listrada azul e branca, cachimbo apagado.', dnaTravado: false },
    { id: 'ch_narrador', nome: 'Narrador', papel: 'Voz off', descricao: 'Voz feminina, calorosa, sem pressa.', arco: 'Presença constante, costura as cenas.', refs: 'Sem imagem; sotaque litorâneo leve.', dna: 'Voz feminina, ~40 anos, timbre grave e caloroso, sotaque litorâneo leve; sem imagem.', dnaTravado: false },
  ];
  const locais = [
    { id: 'lc_praia', nome: 'Praia do Farol', tipo: 'Externa', endereco: 'Av. Beira-Mar, s/n — Vila do Farol', contato: 'Cap. Marcos · (48) 99999-1010', custo: 'R$ 0', obs: 'Melhor luz entre 5h40 e 7h. Areia firme perto da pedra.' },
    { id: 'lc_escola', nome: 'Escola Comunitária Maré', tipo: 'Interna', endereco: 'Rua das Conchas, 120 — Centro', contato: 'Diretora Ana · (48) 98888-2020', custo: 'R$ 300 / diária', obs: 'Pátio coberto liberado após as 13h.' },
    { id: 'lc_barco', nome: 'Barco do João', tipo: 'Externa', endereco: 'Ancoradouro da Colônia Z-9', contato: 'Seu João · (48) 97777-3030', custo: 'R$ 150 / diária', obs: 'Precisa de filmagem com mar calmo — checar tábua de maré.' },
  ];
  const episodios = [
    { id: 'ep1', num: 1, titulo: 'A maré que ensina', sinopse: 'O cotidiano da escola comunitária visto pelas crianças da vila.', status: 'aprovado', prazo: '' },
    { id: 'ep2', num: 2, titulo: 'Mãos de sal', sinopse: 'Seu João e o ofício da pesca que atravessa gerações.', status: 'roteiro', prazo: '' },
    { id: 'ep3', num: 3, titulo: 'O futuro do farol', sinopse: 'Dona Zilda e o que fica para quem vem depois.', status: 'ideia', prazo: '' },
  ];
  const cenas = [
    { num: 1, episodioId: 'ep1', titulo: 'Abertura — o mar ao amanhecer', descricao: 'Drone sobe devagar sobre o farol enquanto a luz nasce. Som do mar em primeiro plano.', dur: 10, status: 'aprovado', plano: 'Geral', angulo: 'Aéreo', movimento: 'Travelling', lente: '16mm', audio: 'Som ambiente + trilha suave', locacaoId: 'lc_praia', personagens: [], diaId: 'd1', visual: '🌅', nota: 'Golden hour: 5h40.' },
    { num: 2, episodioId: 'ep2', titulo: 'Seu João na proa', descricao: 'Ele amarra a rede e olha o horizonte. Câmera na mão, respirando com o barco.', dur: 14, status: 'aprovado', plano: 'Plano médio', angulo: '3/4', movimento: 'Handheld', lente: '35mm', audio: 'Rede, água, respiração', locacaoId: 'lc_barco', personagens: ['ch_joao'], diaId: 'd1', visual: '⛵', nota: 'Cuidar do balanço — usar gimbal.' },
    { num: 3, episodioId: 'ep3', titulo: 'Entrevista — Dona Zilda', descricao: 'Sentada na varanda de casa, olhando o mar. Fala sobre o primeiro dia de aula do filho.', dur: 22, status: 'roteiro', plano: 'Primeiro plano', angulo: 'Frontal', movimento: 'Fixo', lente: '85mm', audio: 'Lapela + ambiente baixo', locacaoId: 'lc_praia', personagens: ['ch_zilda'], diaId: 'd1', visual: '🎤', nota: 'Pedir versão curta da história.' },
    { num: 4, episodioId: 'ep2', titulo: 'Detalhes — mãos e redes', descricao: 'Mãos que trabalham: nós, cordas, conchas, cadernos.', dur: 8, status: 'ideia', plano: 'Detalhe', angulo: 'Frontal', movimento: 'Fixo', lente: '135mm', audio: 'Som direto', locacaoId: 'lc_barco', personagens: ['ch_joao'], diaId: 'd1', visual: '🎣', nota: 'Pedir mãos de três gerações.' },
    { num: 5, episodioId: 'ep1', titulo: 'A escola da maré', descricao: 'Crianças correm pelo pátio; professores abrem mapas. Luz da tarde atravessa a janela.', dur: 16, status: 'roteiro', plano: 'Plano-sequência', angulo: 'Frontal', movimento: 'Steadicam', lente: '24mm', audio: 'Risadas + sino', locacaoId: 'lc_escola', personagens: [], diaId: 'd2', visual: '🏫', nota: 'Autorização dos pais ok?' },
    { num: 6, episodioId: 'ep3', titulo: 'Encerramento — mergulho', descricao: 'Crianças saltam do barco em câmera lenta; corte para preto com o nome do projeto.', dur: 12, status: 'ideia', plano: 'Geral', angulo: 'Contra-plongée', movimento: 'Câmera lenta', lente: '24mm', audio: 'Trilha em crescendo', locacaoId: 'lc_praia', personagens: ['ch_zilda'], diaId: 'd2', visual: '🌊', nota: 'Precisa de câmera 120fps.' },
  ];

  return {
    id: 'p_demo',
    nome: 'Maré Alta',
    cliente: 'Instituto Maré',
    formato: 'Institucional · 60s',
    duracao: 60,
    prazo: isoDate(prazo),
    sinopse: 'Um retrato do cotidiano de pescadores e crianças de uma comunidade costeira que transforma o mar em sala de aula.',
    criadoEm: new Date().toISOString(),
    cenas,
    episodios,
    personagens: elenco,
    locacoes: locais,
    dias: [
      { id: 'd1', nome: 'Dia 1', data: isoDate(d1), locacaoId: 'lc_praia' },
      { id: 'd2', nome: 'Dia 2', data: isoDate(d2), locacaoId: 'lc_escola' },
    ],
    checklist: CHECKLIST_SEED.map((c) => ({ id: uid('ck'), ...c })),
  };
}

let state = null;

// Garante que todo registro tenha id (também corrige dados antigos salvos).
function ensureIds(proj) {
  migrarEpisodios(proj);
  const tabelas = { cenas: 'cn', episodios: 'ep', personagens: 'ch', locacoes: 'lc', dias: 'd', checklist: 'ck' };
  Object.keys(tabelas).forEach((k) => {
    if (!Array.isArray(proj[k])) proj[k] = [];
    proj[k].forEach((x) => { if (!x.id) x.id = uid(tabelas[k]); });
  });
  (proj.cenas || []).forEach((c) => {
    if (!Array.isArray(c.personagens)) c.personagens = [];
    if (c.episodioId == null) c.episodioId = '';
  });
  migrarDNA(proj);
  return proj;
}

// DNA do personagem: descricao fixa (identidade visual) usada para manter
// consistencia entre cenas/episodios. Pode ficar travada para nao mudar.
const DNA_DEMO = {
  ch_zilda: { dna: 'Mulher, 62 anos, pele morena, cabelo grisalho preso em coque baixo, olhos castanhos, rugas marcadas, camisa floral azul desbotada, colar de conchas.', travado: true },
  ch_joao: { dna: 'Homem, 63 anos, pele bronzeada, barba grisalha curta, chapéu de palha, camisa listrada azul e branca, cachimbo apagado.', travado: false },
  ch_narrador: { dna: 'Voz feminina, ~40 anos, timbre grave e caloroso, sotaque litorâneo leve; sem imagem.', travado: false },
};

function migrarDNA(proj) {
  (proj.personagens || []).forEach((c) => {
    if (typeof c.dna !== 'string') c.dna = '';
    if (typeof c.dnaTravado !== 'boolean') c.dnaTravado = false;
    if (!c.dna && proj.id === 'p_demo' && DNA_DEMO[c.id]) {
      c.dna = DNA_DEMO[c.id].dna;
      c.dnaTravado = DNA_DEMO[c.id].travado;
    }
  });
}

// Projetos salvos antes da tela de episódios ganham os episódios do demo.
function migrarEpisodios(proj) {
  if (Array.isArray(proj.episodios)) return;
  if (proj.id === 'p_demo' && (proj.cenas || []).length) {
    proj.episodios = [
      { id: 'ep1', num: 1, titulo: 'A maré que ensina', sinopse: 'O cotidiano da escola comunitária visto pelas crianças da vila.', status: 'aprovado', prazo: '' },
      { id: 'ep2', num: 2, titulo: 'Mãos de sal', sinopse: 'Seu João e o ofício da pesca que atravessa gerações.', status: 'roteiro', prazo: '' },
      { id: 'ep3', num: 3, titulo: 'O futuro do farol', sinopse: 'Dona Zilda e o que fica para quem vem depois.', status: 'ideia', prazo: '' },
    ];
    const mapa = { 1: 'ep1', 2: 'ep2', 3: 'ep3', 4: 'ep2', 5: 'ep1', 6: 'ep3' };
    (proj.cenas || []).forEach((c) => { if (!c.episodioId) c.episodioId = mapa[c.num] || 'ep1'; });
  } else {
    proj.episodios = [];
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.projects) && parsed.projects.length) {
        state = parsed;
        state.projects.forEach(ensureIds);
        if (!state.projects.some((p) => p.id === state.activeId)) state.activeId = state.projects[0].id;
        return;
      }
    }
  } catch (e) { /* estado corrompido: recomeça */ }
  const p = ensureIds(seedProject());
  state = { version: 1, activeId: p.id, projects: [p] };
  persist();
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast('Não consegui salvar localmente (armazenamento cheio?).'); }
}

function project() {
  return state.projects.find((p) => p.id === state.activeId) || state.projects[0];
}

function update(mutator) {
  mutator(project());
  persist();
  render();
}

/* ------------------------------------------------------------------ router */
function parseRoute() {
  const raw = decodeURIComponent((location.hash || '').replace(/^#\/?/, '')).trim();
  const [a, b] = raw.split('/');
  if (!a || a === 'inicio') return { view: 'inicio' };
  if (a === 'episodio') return { view: 'episodio' };
  if (a === 'personagem' || a === 'personagens' || a === 'elenco') return { view: 'personagem' };
  if (a === 'preproducao') {
    const tab = TABS.some((t) => t.id === b) ? b : 'roteiro';
    return { view: 'preproducao', tab };
  }
  if (a === 'producao') return { view: 'producao' };
  if (a === 'posproducao') return { view: 'posproducao' };
  return { view: 'inicio' };
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function setTab(tab) { go('#preproducao/' + tab); }

/* ------------------------------------------------------------------ render */
function render() {
  const route = parseRoute();
  const p = project();
  document.title = `${p.nome} — Lia Studio`;
  document.body.classList.remove('nav-open');

  $('#app').innerHTML = `
    ${renderSidebar(route)}
    <div class="main">
      ${renderTopbar(route, p)}
      ${renderAvisoHttp()}
      <main id="view" class="view" tabindex="-1">${renderView(route, p)}</main>
    </div>`;

  const view = $('#view');
  if (view) view.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

// Aviso quando o app e aberto por HTTP em endereco de rede (nao-loopback).
// O app nao guarda chaves, mas a rede pode ser hostil: mostramos o endereco seguro.
function renderAvisoHttp() {
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].indexOf(location.hostname) !== -1;
  if (location.protocol !== 'http:' || local) return '';
  return `<div class="http-alert" role="alert">
    <strong>Conexão não segura (HTTP).</strong>
    Use <a href="https://apps.clauorenstein.cloud/lia-studio/">https://apps.clauorenstein.cloud/lia-studio/</a>
    — endereço com certificado válido. Evite digitar dados sensíveis nesta rede.
  </div>`;
}

function renderSidebar(route) {
  const p = project();
  const nav = [
    { id: 'inicio', label: 'Visão geral', icon: 'grid', hash: '#inicio' },
    { id: 'episodio', label: 'Episódios', icon: 'film', hash: '#episodio', count: p.episodios.length },
    { id: 'personagem', label: 'Personagens', icon: 'users', hash: '#personagem', count: p.personagens.length },
    { id: 'preproducao', label: 'Pré-produção', icon: 'layers', hash: '#preproducao', count: p.cenas.length },
    { id: 'producao', label: 'Produção', icon: 'clapper', hash: '#producao', count: p.dias.length },
    { id: 'posproducao', label: 'Pós-produção', icon: 'sparkles', hash: '#posproducao' },
  ];
  return `
  <aside class="sidebar" aria-label="Navegação principal">
    <div class="brand">
      <div class="brand-mark">L</div>
      <div>
        <div class="brand-name">Lia Studio</div>
        <div class="brand-sub">pré-produção</div>
      </div>
    </div>

    <nav class="nav">
      <div class="nav-label">Estúdio</div>
      ${nav.map((n) => `
        <a class="nav-item" href="${n.hash}" data-act="nav" data-hash="${n.hash}" ${route.view === n.id ? 'aria-current="page"' : ''}>
          <span class="ico">${icon(n.icon)}</span>
          <span>${n.label}</span>
          ${n.count != null ? `<span class="count">${n.count}</span>` : ''}
        </a>`).join('')}
    </nav>

    <div class="projects">
      <div class="nav-label">Projetos</div>
      <div class="projects-list">
        ${state.projects.map((pr) => `
          <button class="project-chip ${pr.id === p.id ? 'active' : ''}" data-act="switch-project" data-id="${esc(pr.id)}">
            <span class="project-dot"></span>
            <span class="name">${esc(pr.nome)}</span>
          </button>`).join('')}
      </div>
      <button class="btn-new-project" data-act="new-project">＋ Novo projeto</button>
    </div>

    <div class="sidebar-foot">
      <div class="foot-line"><span class="dot"></span> Salvo neste navegador</div>
      <div class="foot-line">v1.0 · dados locais</div>
    </div>
  </aside>`;
}

function renderTopbar(route, p) {
  const where = route.view === 'inicio' ? 'Visão geral'
    : route.view === 'episodio' ? 'Episódios'
    : route.view === 'personagem' ? 'Personagens'
    : route.view === 'preproducao' ? 'Pré-produção'
    : route.view === 'producao' ? 'Produção' : 'Pós-produção';
  return `
  <header class="topbar">
    <button class="btn btn-icon btn-ghost menu-btn" data-act="toggle-menu" aria-label="Menu">${icon('menu')}</button>
    <div class="crumbs">
      <span>${esc(p.nome)}</span>
      <span class="sep">/</span>
      <b>${where}</b>
    </div>
    <div class="topbar-actions">
      <button class="btn btn-sm" data-act="export">${icon('download')} Exportar</button>
      <button class="btn btn-sm btn-primary" data-act="new-scene">${icon('plus')} Nova cena</button>
    </div>
  </header>`;
}

function renderView(route, p) {
  if (route.view === 'inicio') return viewInicio(p);
  if (route.view === 'episodio') return viewEpisodios(p);
  if (route.view === 'personagem') return viewPersonagem(p);
  if (route.view === 'producao') return viewProducao(p);
  if (route.view === 'posproducao') return viewPos(p);
  return viewPre(route.tab, p);
}

/* ---------------------------------------------------------------- visão geral */
function viewInicio(p) {
  const total = p.cenas.length;
  const prontas = p.cenas.filter((c) => c.status === 'aprovado' || c.status === 'filmado').length;
  const pct = total ? Math.round((prontas / total) * 100) : 0;
  const dur = p.cenas.reduce((s, c) => s + (Number(c.dur) || 0), 0);
  const ck = p.checklist;
  const ckDone = ck.filter((c) => c.feito).length;
  const ckPct = ck.length ? Math.round((ckDone / ck.length) * 100) : 0;
  const dias = daysUntil(p.prazo);
  const prazoChip = dias == null ? '' : dias < 0 ? `<span class="chip warn">prazo vencido</span>`
    : dias === 0 ? `<span class="chip warn">entrega hoje</span>`
    : `<span class="chip">${dias} dia${dias > 1 ? 's' : ''} até a entrega</span>`;

  const statusOrder = ['ideia', 'roteiro', 'aprovado', 'filmado'];
  const c = 2 * Math.PI * 48;

  const pendentes = ck.filter((x) => !x.feito).slice(0, 4);

  return `
  <section class="hero">
    <div class="hero-main">
      <div class="cliente">${esc(p.cliente || 'Sem cliente')}</div>
      <h1>${esc(p.nome)}</h1>
      <div class="meta">
        <span class="chip accent">${esc(p.formato || 'Formato livre')}</span>
        <span class="chip">${icon('film')} ${fmtDur(p.duracao)}</span>
        <span class="chip">${icon('calendar')} ${dateBR(p.prazo)}</span>
        ${prazoChip}
      </div>
      <p class="sinopse">${esc(p.sinopse || 'Sem sinopse ainda. Edite o projeto para descrever a ideia em uma frase.')}</p>
      <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap">
        <button class="btn btn-primary" data-act="go" data-hash="#preproducao">${icon('layers')} Continuar pré-produção</button>
        <button class="btn" data-act="edit-project">${icon('pencil')} Editar projeto</button>
      </div>
    </div>
    <div class="hero-side">
      <div class="ring" role="img" aria-label="${pct}% das cenas prontas">
        <svg width="112" height="112" viewBox="0 0 112 112">
          <defs>
            <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#22d3ee"/>
            </linearGradient>
          </defs>
          <circle class="track" cx="56" cy="56" r="48" fill="none" stroke-width="9"/>
          <circle class="bar" cx="56" cy="56" r="48" fill="none" stroke-width="9"
            stroke-dasharray="${c}" stroke-dashoffset="${c - (c * pct) / 100}"/>
        </svg>
        <div class="ring-label"><div><b>${pct}%</b><span>cenas prontas</span></div></div>
      </div>
    </div>
  </section>

  <div class="grid grid-4" style="margin-top:18px">
    <div class="card stat"><span class="k">Cenas</span><span class="v">${total}</span><span class="hint">${p.cenas.filter((x) => x.status === 'filmado').length} filmadas</span></div>
    <div class="card stat"><span class="k">Duração prevista</span><span class="v">${fmtDur(dur)}</span><span class="hint">de ${fmtDur(p.duracao)} planejados</span></div>
    <div class="card stat"><span class="k">Elenco</span><span class="v">${p.personagens.length}</span><span class="hint">${p.locacoes.length} locações</span></div>
    <div class="card stat"><span class="k">Checklist</span><span class="v">${ckPct}%</span><span class="hint">${ckDone} de ${ck.length} itens</span></div>
  </div>

  <div class="two-col" style="margin-top:18px">
    <div class="card card-pad">
      <div class="card-h"><h3>Andamento do roteiro</h3><span class="chip">${total} cenas</span></div>
      ${statusOrder.map((s) => {
        const n = p.cenas.filter((x) => x.status === s).length;
        const w = total ? (n / total) * 100 : 0;
        return `<div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--dim);margin-bottom:5px">
            <span style="display:flex;align-items:center;gap:7px"><span class="status" data-status="${s}" style="pointer-events:none;padding:2px 8px"><span class="sdot"></span>${STATUS[s].label}</span></span>
            <span>${n}</span>
          </div>
          <div class="bar"><i style="width:${w}%"></i></div>
        </div>`;
      }).join('')}
      <a class="btn btn-sm btn-ghost" href="#preproducao/roteiro" style="margin-top:4px">Abrir roteiro ${icon('arrow')}</a>
    </div>

    <div class="card card-pad">
      <div class="card-h"><h3>Próximos passos</h3><a class="chip" href="#preproducao/checklist">checklist</a></div>
      ${pendentes.length ? pendentes.map((x) => `
        <div class="check-item">
          <input type="checkbox" id="ov_${esc(x.id)}" data-act="toggle-check" data-id="${esc(x.id)}">
          <label for="ov_${esc(x.id)}">${esc(x.texto)}</label>
        </div>`).join('') : '<p class="muted" style="font-size:13px">Tudo em dia. Checklist completo. 🎉</p>'}
      <a class="btn btn-sm btn-ghost" href="#preproducao/checklist" style="margin-top:10px">Ver todos os itens ${icon('arrow')}</a>
    </div>
  </div>

  <div class="two-col" style="margin-top:18px">
    <div class="card card-pad">
      <div class="card-h"><h3>Cronograma</h3><a class="chip" href="#preproducao/cronograma">editar</a></div>
      ${p.dias.length ? p.dias.map((d) => {
        const n = p.cenas.filter((c2) => c2.diaId === d.id).length;
        const loc = p.locacoes.find((l) => l.id === d.locacaoId);
        return `<div class="slot" style="cursor:default">
          <span class="n">${esc(d.nome.replace(/[^0-9]/g, '') || '·')}</span>
          <span class="t">${esc(loc ? loc.nome : 'Locação a definir')}</span>
          <span class="m">${n} cena${n === 1 ? '' : 's'} · ${dateBR(d.data)}</span>
        </div>`;
      }).join('') : '<p class="muted" style="font-size:13px">Nenhuma diária planejada ainda.</p>'}
    </div>
    <div class="card card-pad">
      <div class="card-h"><h3>Ficha do projeto</h3></div>
      <div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px">
        <div style="display:flex;justify-content:space-between;gap:12px"><span class="muted">Cliente</span><span>${esc(p.cliente || '—')}</span></div>
        <div style="display:flex;justify-content:space-between;gap:12px"><span class="muted">Formato</span><span>${esc(p.formato || '—')}</span></div>
        <div style="display:flex;justify-content:space-between;gap:12px"><span class="muted">Prazo de entrega</span><span>${dateBR(p.prazo)}</span></div>
        <div style="display:flex;justify-content:space-between;gap:12px"><span class="muted">Criado em</span><span>${new Date(p.criadoEm).toLocaleDateString('pt-BR')}</span></div>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ episódios */
const pad2 = (n) => String(n).padStart(2, '0');

function viewEpisodios(p) {
  const eps = p.episodios.slice().sort((a, b) => a.num - b.num);
  const total = p.cenas.length;
  const prontas = p.cenas.filter((c) => c.status === 'aprovado' || c.status === 'filmado').length;
  const pct = total ? Math.round((prontas / total) * 100) : 0;

  return `
  <div class="page-head">
    <div>
      <h1 class="page-title">Episódios</h1>
      <p class="page-sub">A série em blocos: cada episódio com status, cenas e andamento do roteiro.</p>
    </div>
    <div class="spacer"></div>
    <span class="chip">${eps.length} episódio${eps.length === 1 ? '' : 's'} · ${pct}% do roteiro pronto</span>
    <button class="btn btn-primary" data-act="new-episodio">${icon('plus')} Novo episódio</button>
  </div>

  ${eps.length ? `<div class="ep-list">
    ${eps.map((ep) => {
      const cenas = p.cenas.filter((c) => c.episodioId === ep.id);
      const dur = cenas.reduce((s, c) => s + (Number(c.dur) || 0), 0);
      const ok = cenas.filter((c) => c.status === 'aprovado' || c.status === 'filmado').length;
      const pctEp = cenas.length ? Math.round((ok / cenas.length) * 100) : 0;
      return `<article class="ep card">
        <div class="ep-head">
          <div class="ep-num">EP ${pad2(ep.num)}</div>
          <div class="ep-title-wrap">
            <h3>${esc(ep.titulo)}</h3>
            <p>${esc(ep.sinopse || 'Sem sinopse ainda.')}</p>
          </div>
          <div class="ep-actions">
            <button class="status" data-status="${ep.status}" data-act="cycle-ep" data-id="${esc(ep.id)}" title="Clique para avançar o status">
              <span class="sdot"></span>${esc(EP_STATUS[ep.status] || ep.status)}
            </button>
            <button class="btn btn-sm btn-icon btn-ghost" data-act="edit-episodio" data-id="${esc(ep.id)}" aria-label="Editar episódio">${icon('pencil')}</button>
            <button class="btn btn-sm btn-icon btn-ghost" data-act="del-episodio" data-id="${esc(ep.id)}" aria-label="Excluir episódio">${icon('trash')}</button>
          </div>
        </div>

        <div class="ep-meta">
          <span class="chip">${cenas.length} cena${cenas.length === 1 ? '' : 's'}</span>
          <span class="chip">${fmtDur(dur)}</span>
          <span class="chip">${ok}/${cenas.length} prontas</span>
          ${ep.prazo ? `<span class="chip">${icon('calendar')} ${dateBR(ep.prazo)}</span>` : ''}
          <div class="bar" style="flex:1;min-width:110px"><i style="width:${pctEp}%"></i></div>
          <span class="muted" style="font-size:12px">${pctEp}%</span>
        </div>

        ${cenas.length ? `<div class="ep-scenes">
          ${cenas.map((c) => `
            <button class="ep-scene" data-act="edit-scene" data-id="${esc(c.id)}" aria-label="Editar cena ${esc(c.titulo)}">
              <span class="n">${pad2(c.num)}</span>
              <span class="t">${esc(c.titulo)}</span>
              <span class="status" data-status="${c.status}"><span class="sdot"></span>${STATUS[c.status].label}</span>
              <span class="m">${fmtDur(c.dur)}</span>
            </button>`).join('')}
        </div>` : `<div class="ep-empty">Nenhuma cena neste episódio ainda.</div>`}

        <div class="ep-foot">
          <button class="btn btn-sm" data-act="new-scene-ep" data-ep="${esc(ep.id)}">${icon('plus')} Cena neste episódio</button>
        </div>
      </article>`;
    }).join('')}
  </div>` : `<div class="empty">
    <div class="big">🎞️</div>
    <h4>Nenhum episódio ainda</h4>
    <p>Divida o projeto em episódios para acompanhar roteiro, status e cenas de cada bloco da série.</p>
    <button class="btn btn-primary" data-act="new-episodio">${icon('plus')} Criar primeiro episódio</button>
  </div>`}`;
}

/* ------------------------------------------------------------------ pré-produção */
function viewPre(tab, p) {
  return `
  <div class="page-head">
    <div>
      <h1 class="page-title">Pré-produção</h1>
      <p class="page-sub">Da ideia ao plano de filmagem: roteiro, decupagem, storyboard, elenco, locações e cronograma em um só lugar.</p>
    </div>
    <div class="spacer"></div>
    <button class="btn" data-act="export">${icon('download')} Exportar pacote</button>
    <button class="btn btn-primary" data-act="new-scene">${icon('plus')} Nova cena</button>
  </div>

  <div class="tabs" role="tablist">
    ${TABS.map((t) => `<button class="tab" role="tab" aria-selected="${t.id === tab}" data-act="tab" data-tab="${t.id}">${t.label}${tabCount(t.id, p) != null ? `<span class="n">${tabCount(t.id, p)}</span>` : ''}</button>`).join('')}
  </div>

  ${tab === 'roteiro' ? tabRoteiro(p)
    : tab === 'decupagem' ? tabDecupagem(p)
    : tab === 'storyboard' ? tabStoryboard(p)
    : tab === 'personagens' ? tabPersonagens(p)
    : tab === 'locacoes' ? tabLocacoes(p)
    : tab === 'cronograma' ? tabCronograma(p)
    : tabChecklist(p)}`;
}

function tabCount(id, p) {
  if (id === 'roteiro' || id === 'decupagem' || id === 'storyboard') return p.cenas.length;
  if (id === 'personagens') return p.personagens.length;
  if (id === 'locacoes') return p.locacoes.length;
  if (id === 'cronograma') return p.dias.length;
  if (id === 'checklist') return p.checklist.filter((c) => !c.feito).length ? `${p.checklist.filter((c) => !c.feito).length}!` : '✓';
  return null;
}

/* --- roteiro --- */
let roteiroFilter = 'todas';

function tabRoteiro(p) {
  const list = p.cenas.filter((c) => roteiroFilter === 'todas' || c.status === roteiroFilter);
  const locNome = (id) => (p.locacoes.find((l) => l.id === id) || {}).nome || '';
  const epNome = (id) => {
    const e = p.episodios.find((x) => x.id === id);
    return e ? `EP ${pad2(e.num)}` : '';
  };
  return `
  <div class="filter-row">
    ${['todas', 'ideia', 'roteiro', 'aprovado', 'filmado'].map((f) => `
      <button class="filter" data-act="filter" data-filter="${f}" aria-pressed="${roteiroFilter === f}">${f === 'todas' ? 'Todas' : STATUS[f].label}</button>`).join('')}
    <span class="muted" style="margin-left:auto;font-size:12.5px">${list.length} de ${p.cenas.length}</span>
  </div>

  ${list.length ? `<div class="scene-list">${list.map((c, idx) => {
    const pos = p.cenas.indexOf(c);
    const pessoas = c.personagens.map((id) => (p.personagens.find((x) => x.id === id) || {}).nome).filter(Boolean);
    return `
    <article class="scene">
      <div class="scene-num">${String(c.num).padStart(2, '0')}</div>
      <div class="scene-body">
        <div class="scene-title">${esc(c.titulo)}
          <button class="status" data-status="${c.status}" data-act="cycle-status" data-id="${esc(c.id)}" title="Clique para avançar o status">
            <span class="sdot"></span>${STATUS[c.status].label}
          </button>
        </div>
        <p class="scene-desc">${esc(c.descricao || 'Sem descrição.')}</p>
        <div class="scene-meta">
          <span class="chip">${fmtDur(c.dur)}</span>
          ${epNome(c.episodioId) ? `<span class="chip accent">${icon('film')} ${esc(epNome(c.episodioId))}</span>` : ''}
          ${c.plano ? `<span class="chip">${esc(c.plano)}</span>` : ''}
          ${locNome(c.locacaoId) ? `<span class="chip">${icon('pin')} ${esc(locNome(c.locacaoId))}</span>` : ''}
          ${pessoas.length ? `<span class="chip">${icon('users')} ${esc(pessoas.join(', '))}</span>` : ''}
        </div>
      </div>
      <div class="scene-actions">
        <button class="btn btn-sm btn-icon btn-ghost" data-act="move-scene" data-id="${esc(c.id)}" data-dir="-1" ${pos === 0 ? 'disabled' : ''} title="Subir" aria-label="Subir cena">${icon('up')}</button>
        <button class="btn btn-sm btn-icon btn-ghost" data-act="move-scene" data-id="${esc(c.id)}" data-dir="1" ${pos === p.cenas.length - 1 ? 'disabled' : ''} title="Descer" aria-label="Descer cena">${icon('down')}</button>
        <button class="btn btn-sm btn-icon btn-ghost" data-act="dup-scene" data-id="${esc(c.id)}" title="Duplicar" aria-label="Duplicar cena">${icon('copy')}</button>
        <button class="btn btn-sm btn-icon btn-ghost" data-act="edit-scene" data-id="${esc(c.id)}" title="Editar" aria-label="Editar cena">${icon('pencil')}</button>
        <button class="btn btn-sm btn-icon btn-ghost" data-act="del-scene" data-id="${esc(c.id)}" title="Excluir" aria-label="Excluir cena">${icon('trash')}</button>
      </div>
    </article>`;
  }).join('')}</div>` : `
  <div class="empty">
    <div class="big">🎬</div>
    <h4>${p.cenas.length ? 'Nenhuma cena neste filtro' : 'Seu roteiro começa aqui'}</h4>
    <p>${p.cenas.length ? 'Troque o filtro para ver as outras cenas.' : 'Adicione a primeira cena com título, descrição, duração e locação.'}</p>
    ${p.cenas.length ? '' : `<button class="btn btn-primary" data-act="new-scene">${icon('plus')} Criar primeira cena</button>`}
  </div>`}`;
}

/* --- decupagem --- */
function tabDecupagem(p) {
  if (!p.cenas.length) return emptyState('🎥', 'Sem cenas para decupar', 'Crie cenas no roteiro para preencher plano, ângulo, movimento de câmera e som.', 'roteiro');
  return `
  <p class="page-sub" style="margin-bottom:16px">Edite direto na tabela — cada mudança é salva automaticamente.</p>
  <div class="table-wrap">
    <table aria-label="Decupagem técnica">
      <thead>
        <tr>
          <th style="width:52px">#</th><th style="min-width:210px">Cena</th><th>Plano</th><th>Ângulo</th>
          <th>Movimento</th><th>Lente</th><th style="min-width:150px">Áudio</th><th>Dia</th>
        </tr>
      </thead>
      <tbody>
        ${p.cenas.map((c) => `
        <tr>
          <td class="num">${String(c.num).padStart(2, '0')}</td>
          <td>${esc(c.titulo)}</td>
          <td>${selField('plano', PLANOS, c.plano, c.id)}</td>
          <td>${selField('angulo', ANGULOS, c.angulo, c.id)}</td>
          <td>${selField('movimento', MOVIMENTOS, c.movimento, c.id)}</td>
          <td>${selField('lente', LENTES, c.lente, c.id)}</td>
          <td><input class="t-in" data-act="scene-field" data-id="${esc(c.id)}" data-field="audio" value="${esc(c.audio || '')}" aria-label="Áudio da cena ${c.num}"></td>
          <td>${diaField(p, c)}</td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function selField(field, options, value, id) {
  const list = options.includes(value) || !value ? options : [value, ...options];
  return `<select class="t-in" data-act="scene-field" data-id="${esc(id)}" data-field="${field}" aria-label="${field}">
    ${list.map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}
  </select>`;
}

function diaField(p, c) {
  return `<select class="t-in" data-act="scene-field" data-id="${esc(c.id)}" data-field="diaId" aria-label="Diária da cena ${c.num}">
    <option value="">—</option>
    ${p.dias.map((d) => `<option value="${esc(d.id)}" ${d.id === c.diaId ? 'selected' : ''}>${esc(d.nome)}${d.data ? ' · ' + dateBR(d.data) : ''}</option>`).join('')}
  </select>`;
}

/* --- storyboard --- */
function tabStoryboard(p) {
  if (!p.cenas.length) return emptyState('🖼️', 'Sem quadros ainda', 'Cada cena vira um quadro do storyboard. Crie cenas para montar a sequência visual.', 'roteiro');
  return `
  <div class="board">
    ${p.cenas.map((c) => `
      <button class="frame" data-act="edit-scene" data-id="${esc(c.id)}" aria-label="Editar quadro da cena ${c.num}">
        <div class="frame-art">
          <span class="tag">${esc(c.plano || 'Plano')}</span>
          <span class="big">${esc(c.visual || '🎬')}</span>
          <span class="dur">${fmtDur(c.dur)}</span>
        </div>
        <div class="frame-cap">
          <b>${String(c.num).padStart(2, '0')} · ${esc(c.titulo)}</b>
          <span>${esc([c.angulo, c.movimento].filter(Boolean).join(' · ') || 'Sem decupagem')}</span>
        </div>
      </button>`).join('')}
  </div>`;
}

/* --- personagens --- */
function tabPersonagens(p) {
  return `
  <div class="page-head" style="margin-bottom:16px">
    <p class="page-sub" style="margin:0">Quem sustenta a história: elenco, vozes e figuração com referências de direção.</p>
    <div class="spacer"></div>
    <button class="btn btn-primary" data-act="new-personagem">${icon('plus')} Adicionar</button>
  </div>
  ${listaPersonagens(p)}`;
}

function listaPersonagens(p) {
  if (!p.personagens.length) {
    return `<div class="empty"><div class="big">👥</div><h4>Nenhum personagem</h4><p>Cadastre protagonistas, coadjuvantes e narração com referências de tom e visual.</p><button class="btn btn-primary" data-act="new-personagem">${icon('plus')} Adicionar personagem</button></div>`;
  }
  return `<div class="grid grid-2">
    ${p.personagens.map((c) => {
      const cenas = p.cenas.filter((s) => s.personagens.includes(c.id));
      const eps = [];
      cenas.forEach((s) => {
        const e = p.episodios.find((x) => x.id === s.episodioId);
        if (e && !eps.some((x) => x.id === e.id)) eps.push(e);
      });
      const dur = cenas.reduce((t, s) => t + (Number(s.dur) || 0), 0);
      return `
      <div class="person">
        <div class="avatar">${esc(iniciais(c.nome))}</div>
        <div style="min-width:0">
          <h4>${esc(c.nome)} <span class="papel">${esc(c.papel || '')}</span></h4>
          <p>${esc(c.descricao || '')}</p>
          ${c.arco ? `<div class="arc">${esc(c.arco)}</div>` : ''}
          ${c.refs ? `<p class="muted" style="font-size:12.5px;margin-top:8px">Refs: ${esc(c.refs)}</p>` : ''}
          ${c.dna ? `<div class="dna ${c.dnaTravado ? 'locked' : ''}">
            <div class="dna-h">
              <span>${icon(c.dnaTravado ? 'lock' : 'unlock')} DNA ${c.dnaTravado ? 'travado' : 'livre'}</span>
              <button class="btn btn-sm btn-icon btn-ghost" data-act="copy-dna" data-id="${esc(c.id)}" title="Copiar DNA" aria-label="Copiar DNA do personagem">${icon('copy')}</button>
            </div>
            <p>${esc(c.dna)}</p>
          </div>` : ''}
          <div class="person-meta">
            <span class="chip">${icon('film')} ${cenas.length} cena${cenas.length === 1 ? '' : 's'}</span>
            ${dur ? `<span class="chip">${fmtDur(dur)}</span>` : ''}
            ${eps.length ? `<span class="chip accent">${eps.map((e) => 'EP ' + pad2(e.num)).join(' · ')}</span>` : ''}
          </div>
        </div>
        <div class="edit">
          <button class="btn btn-sm btn-icon btn-ghost" data-act="edit-personagem" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}">${icon('pencil')}</button>
          <button class="btn btn-sm btn-icon btn-ghost" data-act="del-personagem" data-id="${esc(c.id)}" aria-label="Excluir ${esc(c.nome)}">${icon('trash')}</button>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

// Pagina propria de personagens (#personagem), com elenco e aparicoes.
function viewPersonagem(p) {
  const total = p.personagens.length;
  const protagonistas = p.personagens.filter((c) => c.papel === 'Protagonista').length;
  const comElenco = p.cenas.filter((c) => c.personagens.length).length;
  const travados = p.personagens.filter((c) => c.dna && c.dnaTravado).length;
  return `
  <div class="page-head">
    <div>
      <h1 class="page-title">Personagens</h1>
      <p class="page-sub">Quem sustenta a história: elenco, vozes e figuração, com as cenas e episódios em que aparecem.</p>
    </div>
    <div class="spacer"></div>
    <span class="chip">${total} personagen${total === 1 ? '' : 's'}</span>
    <button class="btn btn-primary" data-act="new-personagem">${icon('plus')} Adicionar</button>
  </div>
  <div class="grid grid-4" style="margin-bottom:18px">
    <div class="card stat"><span class="k">Elenco</span><span class="v">${total}</span><span class="hint">${protagonistas} protagonista${protagonistas === 1 ? '' : 's'}</span></div>
    <div class="card stat"><span class="k">Cenas com elenco</span><span class="v">${comElenco}</span><span class="hint">de ${p.cenas.length} cenas</span></div>
    <div class="card stat"><span class="k">Episódios</span><span class="v">${p.episodios.length}</span><span class="hint">na série</span></div>
    <div class="card stat"><span class="k">DNA travado</span><span class="v">${travados}</span><span class="hint">identidade fixa</span></div>
  </div>
  ${listaPersonagens(p)}`;
}

function iniciais(nome) {
  return String(nome || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

/* --- locações --- */
function tabLocacoes(p) {
  return `
  <div class="page-head" style="margin-bottom:16px">
    <p class="page-sub" style="margin:0">Onde cada cena acontece: endereço, contato, custo e observações de produção.</p>
    <div class="spacer"></div>
    <button class="btn btn-primary" data-act="new-locacao">${icon('plus')} Adicionar</button>
  </div>
  ${p.locacoes.length ? `<div class="grid grid-3">
    ${p.locacoes.map((l) => {
      const usos = p.cenas.filter((c) => c.locacaoId === l.id).length;
      return `<div class="place">
        <div class="place-top">
          <span class="chip ${l.tipo === 'Externa' ? 'accent' : ''}">${esc(l.tipo || 'Local')}</span>
          <b>${esc(l.nome)}</b>
          <div class="edit" style="margin-left:auto">
            <button class="btn btn-sm btn-icon btn-ghost" data-act="edit-locacao" data-id="${esc(l.id)}" aria-label="Editar ${esc(l.nome)}">${icon('pencil')}</button>
            <button class="btn btn-sm btn-icon btn-ghost" data-act="del-locacao" data-id="${esc(l.id)}" aria-label="Excluir ${esc(l.nome)}">${icon('trash')}</button>
          </div>
        </div>
        <div class="addr">${icon('pin')} ${esc(l.endereco || 'Endereço a definir')}</div>
        <div class="rows">
          ${l.contato ? `<span><b>Contato:</b> ${esc(l.contato)}</span>` : ''}
          ${l.custo ? `<span><b>Custo:</b> ${esc(l.custo)}</span>` : ''}
          <span><b>Usada em:</b> ${usos} cena${usos === 1 ? '' : 's'}</span>
        </div>
        ${l.obs ? `<p class="muted" style="font-size:12.5px">${esc(l.obs)}</p>` : ''}
      </div>`;
    }).join('')}
  </div>` : `<div class="empty"><div class="big">📍</div><h4>Nenhuma locação</h4><p>Cadastre os lugares de filmagem com contato e custo para fechar a produção.</p><button class="btn btn-primary" data-act="new-locacao">${icon('plus')} Adicionar locação</button></div>`}`;
}

/* --- cronograma --- */
function tabCronograma(p) {
  const semDia = p.cenas.filter((c) => !c.diaId || !p.dias.some((d) => d.id === c.diaId));
  return `
  <div class="page-head" style="margin-bottom:16px">
    <p class="page-sub" style="margin:0">Distribua as cenas por diária, com data e locação principal.</p>
    <div class="spacer"></div>
    <button class="btn btn-primary" data-act="new-dia">${icon('plus')} Nova diária</button>
  </div>

  ${p.dias.length ? `<div class="days">
    ${p.dias.map((d) => {
      const cenas = p.cenas.filter((c) => c.diaId === d.id);
      const loc = p.locacoes.find((l) => l.id === d.locacaoId);
      return `<div class="day">
        <div class="day-h">
          <span class="tag">${esc(d.nome)}</span>
          <span class="date">${dateBR(d.data)}</span>
          <div style="margin-left:auto;display:flex;gap:2px">
            <button class="btn btn-sm btn-icon btn-ghost" data-act="edit-dia" data-id="${esc(d.id)}" aria-label="Editar diária">${icon('pencil')}</button>
            <button class="btn btn-sm btn-icon btn-ghost" data-act="del-dia" data-id="${esc(d.id)}" aria-label="Excluir diária">${icon('trash')}</button>
          </div>
        </div>
        <p class="muted" style="font-size:12.5px;margin:-6px 0 12px">${icon('pin')} ${esc(loc ? loc.nome : 'Locação a definir')} · ${cenas.length} cena${cenas.length === 1 ? '' : 's'}</p>
        ${cenas.length ? cenas.map((c) => `
          <div class="slot">
            <span class="n">${String(c.num).padStart(2, '0')}</span>
            <span class="t">${esc(c.titulo)}</span>
            <span class="m">${fmtDur(c.dur)}</span>
            <button class="btn btn-sm btn-icon btn-ghost" data-act="unassign-scene" data-id="${esc(c.id)}" aria-label="Remover da diária" title="Remover da diária">${icon('x')}</button>
          </div>`).join('') : '<div class="empty-slot">Nenhuma cena atribuída</div>'}
        ${semDia.length ? `<div class="check-add" style="margin-top:12px">
          <select class="t-in" data-act="assign-scene" data-day="${esc(d.id)}" aria-label="Adicionar cena nesta diária">
            <option value="">+ adicionar cena…</option>
            ${semDia.map((c) => `<option value="${esc(c.id)}">${String(c.num).padStart(2, '0')} · ${esc(c.titulo)}</option>`).join('')}
          </select>
        </div>` : ''}
      </div>`;
    }).join('')}
  </div>` : `<div class="empty"><div class="big">📅</div><h4>Nenhuma diária</h4><p>Crie os dias de gravação e distribua as cenas. Cada diária pode ter data e locação principal.</p><button class="btn btn-primary" data-act="new-dia">${icon('plus')} Nova diária</button></div>`}

  ${semDia.length ? `<div class="unassigned card card-pad">
    <div class="card-h"><h3>Cenas sem diária</h3><span class="chip">${semDia.length}</span></div>
    ${semDia.map((c) => `
      <div class="slot">
        <span class="n">${String(c.num).padStart(2, '0')}</span>
        <span class="t">${esc(c.titulo)}</span>
        <span class="m">${fmtDur(c.dur)}</span>
        <select class="t-in" data-act="assign-scene" data-scene="${esc(c.id)}" style="max-width:170px" aria-label="Atribuir cena a uma diária">
          <option value="">mover para…</option>
          ${p.dias.map((d) => `<option value="${esc(d.id)}">${esc(d.nome)}</option>`).join('')}
        </select>
      </div>`).join('')}
  </div>` : ''}`;
}

/* --- checklist --- */
function tabChecklist(p) {
  const done = p.checklist.filter((c) => c.feito).length;
  const pct = p.checklist.length ? Math.round((done / p.checklist.length) * 100) : 0;
  return `
  <div class="page-head" style="margin-bottom:16px">
    <p class="page-sub" style="margin:0">O que precisa estar resolvido antes do primeiro dia de filmagem.</p>
    <div class="spacer"></div>
    <span class="chip ${pct === 100 ? 'ok' : ''}">${done}/${p.checklist.length} · ${pct}%</span>
  </div>
  <div class="grid" style="grid-template-columns:1fr;margin-bottom:16px">
    <div class="bar"><i style="width:${pct}%"></i></div>
  </div>
  <div class="check-groups">
    ${FASES.map((fase) => {
      const itens = p.checklist.filter((c) => c.fase === fase);
      if (!itens.length) return '';
      const fdone = itens.filter((c) => c.feito).length;
      const fpct = Math.round((fdone / itens.length) * 100);
      return `<div class="card check-card">
        <h4>${esc(fase)} <span class="bar"><i style="width:${fpct}%"></i></span><span class="muted" style="font-size:11px">${fdone}/${itens.length}</span></h4>
        ${itens.map((x) => `
          <div class="check-item ${x.feito ? 'done' : ''}">
            <input type="checkbox" id="ck_${esc(x.id)}" data-act="toggle-check" data-id="${esc(x.id)}" ${x.feito ? 'checked' : ''}>
            <label for="ck_${esc(x.id)}">${esc(x.texto)}</label>
            <button class="btn btn-sm btn-icon btn-ghost del" data-act="del-check" data-id="${esc(x.id)}" aria-label="Excluir item">${icon('x')}</button>
          </div>`).join('')}
        <form class="check-add" data-act="add-check" data-fase="${esc(fase)}">
          <input type="text" name="texto" placeholder="Novo item…" aria-label="Novo item em ${esc(fase)}" autocomplete="off">
          <button class="btn btn-sm" type="submit" aria-label="Adicionar item">${icon('plus')}</button>
        </form>
      </div>`;
    }).join('')}
  </div>`;
}

function emptyState(emoji, titulo, texto, tab) {
  return `<div class="empty">
    <div class="big">${emoji}</div>
    <h4>${titulo}</h4>
    <p>${texto}</p>
    <button class="btn btn-primary" data-act="tab" data-tab="${tab}">Ir para o roteiro ${icon('arrow')}</button>
  </div>`;
}

/* ------------------------------------------------------------------ produção */
function viewProducao(p) {
  const filmadas = p.cenas.filter((c) => c.status === 'filmado').length;
  return `
  <div class="page-head">
    <div>
      <h1 class="page-title">Produção</h1>
      <p class="page-sub">Acompanhamento das diárias: o que já foi filmado e o que ainda falta rodar.</p>
    </div>
    <div class="spacer"></div>
    <span class="chip">${filmadas} de ${p.cenas.length} cenas filmadas</span>
  </div>

  ${p.dias.length ? `<div class="days">
    ${p.dias.map((d) => {
      const cenas = p.cenas.filter((c) => c.diaId === d.id);
      const loc = p.locacoes.find((l) => l.id === d.locacaoId);
      const film = cenas.filter((c) => c.status === 'filmado').length;
      return `<div class="day">
        <div class="day-h">
          <span class="tag">${esc(d.nome)}</span>
          <span class="date">${dateBR(d.data)}</span>
        </div>
        <p class="muted" style="font-size:12.5px;margin:-6px 0 12px">${icon('pin')} ${esc(loc ? loc.nome : 'Locação a definir')}</p>
        <div class="bar" style="margin-bottom:12px"><i style="width:${cenas.length ? (film / cenas.length) * 100 : 0}%"></i></div>
        ${cenas.length ? cenas.map((c) => `
          <div class="slot">
            <span class="n">${String(c.num).padStart(2, '0')}</span>
            <span class="t">${esc(c.titulo)}</span>
            <button class="status" data-status="${c.status}" data-act="cycle-status" data-id="${esc(c.id)}" title="Avançar status"><span class="sdot"></span>${STATUS[c.status].label}</button>
          </div>`).join('') : '<div class="empty-slot">Nenhuma cena</div>'}
      </div>`;
    }).join('')}
  </div>` : `<div class="empty"><div class="big">🎬</div><h4>Sem diárias</h4><p>Crie o cronograma na pré-produção para acompanhar a filmagem aqui.</p><a class="btn btn-primary" href="#preproducao/cronograma">Ir para o cronograma ${icon('arrow')}</a></div>`}`;
}

/* ------------------------------------------------------------------ pós */
function viewPos(p) {
  return `
  <div class="page-head">
    <div>
      <h1 class="page-title">Pós-produção</h1>
      <p class="page-sub">Montagem, som, cor e entrega — módulo em preparação no Lia Studio.</p>
    </div>
  </div>
  <div class="grid grid-3">
    ${[
      ['🎞️', 'Montagem', 'Decupagem aprovada e timeline inicial.'],
      ['🎚️', 'Som & trilha', 'Mixagem, locução e licenciamento musical.'],
      ['🎨', 'Cor & finalização', 'LUT, ajustes finos e masterização.'],
    ].map(([e, t, d]) => `
      <div class="card card-pad">
        <div style="font-size:26px;margin-bottom:8px">${e}</div>
        <h3 style="font-size:15px">${t}</h3>
        <p class="muted" style="font-size:13px;margin-top:6px">${d}</p>
        <span class="chip" style="margin-top:12px">em breve</span>
      </div>`).join('')}
  </div>
  <div class="card card-pad" style="margin-top:18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
    <div>
      <h3 style="font-size:15px">Pacote de entrega</h3>
      <p class="muted" style="font-size:13px">Exporte roteiro, decupagem, elenco, locações e checklist em um único documento.</p>
    </div>
    <div style="margin-left:auto"><button class="btn btn-primary" data-act="export">${icon('download')} Exportar pacote</button></div>
  </div>`;
}

/* ------------------------------------------------------------------ modais */
function openModal({ title, body, footer = '', wide = false }) {
  const root = $('#modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" data-act="close-modal-bg">
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}" style="${wide ? 'width:min(760px,100%)' : ''}">
        <div class="modal-h"><h3>${esc(title)}</h3>
          <button class="btn btn-icon btn-ghost x" data-act="close-modal" aria-label="Fechar">${icon('x')}</button>
        </div>
        <div class="modal-b">${body}</div>
        ${footer ? `<div class="modal-f">${footer}</div>` : ''}
      </div>
    </div>`;
  const first = root.querySelector('input,select,textarea,button');
  if (first) first.focus();
}

function closeModal() {
  $('#modal-root').innerHTML = '';
}

function modalForm({ title, fields, values = {}, submitLabel = 'Salvar', onSubmit, wide = false, onReady }) {
  const body = fields.map((f) => {
    const v = values[f.name] != null ? values[f.name] : (f.default != null ? f.default : '');
    if (f.type === 'check') {
      return `<div class="field"><label class="check-line">
        <input type="checkbox" id="f_${f.name}" name="${f.name}" ${v ? 'checked' : ''}>
        <span>${f.label}</span>
      </label>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
    }
    if (f.type === 'textarea') {
      return `<div class="field"><label for="f_${f.name}">${f.label}</label>
        <textarea id="f_${f.name}" name="${f.name}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}">${esc(v)}</textarea>
        ${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
    }
    if (f.type === 'select') {
      return `<div class="field"><label for="f_${f.name}">${f.label}</label>
        <select id="f_${f.name}" name="${f.name}">
          ${f.options.map((o) => {
            const val = typeof o === 'string' ? o : o.value;
            const lab = typeof o === 'string' ? o : o.label;
            return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`;
          }).join('')}
        </select>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
    }
    if (f.type === 'multi') {
      const arr = Array.isArray(v) ? v : [];
      return `<div class="field"><label for="f_${f.name}">${f.label}</label>
        <select id="f_${f.name}" name="${f.name}" multiple size="${f.size || 4}">
          ${f.options.map((o) => `<option value="${esc(o.value)}" ${arr.includes(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
        </select>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
    }
    return `<div class="field"><label for="f_${f.name}">${f.label}</label>
      <input id="f_${f.name}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''}>
      ${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
  }).join('');

  openModal({
    title,
    wide,
    body: `<form id="modal-form" style="display:flex;flex-direction:column;gap:14px">${body}</form>`,
    footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button>
             <button class="btn btn-primary" type="submit" form="modal-form">${submitLabel}</button>`,
  });

  const form = $('#modal-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {};
    fields.forEach((f) => {
      const el = form.elements[f.name];
      if (!el) return;
      if (f.type === 'multi') data[f.name] = Array.from(el.selectedOptions).map((o) => o.value);
      else if (f.type === 'check') data[f.name] = !!el.checked;
      else if (f.type === 'number') data[f.name] = Number(el.value) || 0;
      else data[f.name] = el.value;
    });
    closeModal();
    onSubmit(data);
  });

  if (onReady) onReady(form);
}

/* ------------------------------------------------------------------ ações */
function toast(msg) {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast ok';
  el.innerHTML = `<span class="dot"></span><span>${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(12px)'; el.style.transition = 'all .25s'; }, 2600);
  setTimeout(() => el.remove(), 3000);
}

function nextStatus(s) { return STATUS[s] ? STATUS[s].next : 'ideia'; }

function handleAction(act, ds) {
  const p = project();
  switch (act) {
    case 'toggle-menu':
      document.body.classList.toggle('nav-open');
      return;
    case 'nav':
      go(ds.hash);
      return;
    case 'go': go(ds.hash); return;
    case 'tab': setTab(ds.tab); return;
    case 'switch-project':
      state.activeId = ds.id; persist(); render(); return;
    case 'new-project': return formProject(null);
    case 'edit-project': return formProject(p);
    case 'new-scene': return formScene(p, null);
    case 'new-scene-ep': return formScene(p, null, { episodioId: ds.ep });
    case 'edit-scene': {
      const c = p.cenas.find((x) => x.id === ds.id);
      if (c) formScene(p, c);
      return;
    }
    case 'new-episodio': return formEpisodio(p, null);
    case 'edit-episodio': {
      const e = p.episodios.find((x) => x.id === ds.id);
      if (e) formEpisodio(p, e);
      return;
    }
    case 'del-episodio': {
      const e = p.episodios.find((x) => x.id === ds.id);
      if (!e) return;
      if (!confirm(`Excluir o episódio "${e.titulo}"? As cenas dele ficam sem episódio.`)) return;
      update((pp) => {
        pp.episodios = pp.episodios.filter((x) => x.id !== ds.id);
        pp.cenas.forEach((c) => { if (c.episodioId === ds.id) c.episodioId = ''; });
      });
      toast('Episódio excluído');
      return;
    }
    case 'cycle-ep': {
      const e = p.episodios.find((x) => x.id === ds.id);
      if (!e) return;
      update((pp) => {
        const s = pp.episodios.find((x) => x.id === ds.id);
        s.status = STATUS[s.status] ? STATUS[s.status].next : 'ideia';
      });
      toast('Episódio: ' + EP_STATUS[project().episodios.find((x) => x.id === ds.id).status]);
      return;
    }
    case 'cycle-status': {
      const c = p.cenas.find((x) => x.id === ds.id);
      if (!c) return;
      update((pp) => { const s = pp.cenas.find((x) => x.id === ds.id); s.status = nextStatus(s.status); });
      toast('Status: ' + STATUS[project().cenas.find((x) => x.id === ds.id).status].label);
      return;
    }
    case 'move-scene': {
      const dir = Number(ds.dir);
      update((pp) => {
        const i = pp.cenas.findIndex((x) => x.id === ds.id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= pp.cenas.length) return;
        [pp.cenas[i], pp.cenas[j]] = [pp.cenas[j], pp.cenas[i]];
        pp.cenas.forEach((x, k) => { x.num = k + 1; });
      });
      return;
    }
    case 'dup-scene': {
      const c = p.cenas.find((x) => x.id === ds.id);
      if (!c) return;
      update((pp) => {
        const i = pp.cenas.findIndex((x) => x.id === ds.id);
        const copia = JSON.parse(JSON.stringify(c));
        copia.id = uid('cn'); copia.titulo += ' (cópia)'; copia.status = 'ideia';
        pp.cenas.splice(i + 1, 0, copia);
        pp.cenas.forEach((x, k) => { x.num = k + 1; });
      });
      toast('Cena duplicada');
      return;
    }
    case 'del-scene': {
      const c = p.cenas.find((x) => x.id === ds.id);
      if (!c) return;
      if (!confirm(`Excluir a cena "${c.titulo}"?`)) return;
      update((pp) => {
        pp.cenas = pp.cenas.filter((x) => x.id !== ds.id);
        pp.cenas.forEach((x, k) => { x.num = k + 1; });
      });
      toast('Cena excluída');
      return;
    }
    case 'filter': roteiroFilter = ds.filter; render(); return;
    case 'copy-dna': {
      const c = p.personagens.find((x) => x.id === ds.id);
      if (!c || !c.dna) return;
      const texto = c.dna;
      const aviso = () => toast('DNA copiado');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(aviso).catch(() => toast('Não consegui copiar'));
      } else {
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); aviso(); } catch (e) { toast('Não consegui copiar'); }
        area.remove();
      }
      return;
    }
    case 'new-personagem': return formPersonagem(p, null);
    case 'edit-personagem': {
      const c = p.personagens.find((x) => x.id === ds.id);
      if (c) formPersonagem(p, c);
      return;
    }
    case 'del-personagem': {
      if (!confirm('Excluir este personagem?')) return;
      update((pp) => {
        pp.personagens = pp.personagens.filter((x) => x.id !== ds.id);
        pp.cenas.forEach((c) => { c.personagens = c.personagens.filter((id) => id !== ds.id); });
      });
      toast('Personagem excluído');
      return;
    }
    case 'new-locacao': return formLocacao(p, null);
    case 'edit-locacao': {
      const l = p.locacoes.find((x) => x.id === ds.id);
      if (l) formLocacao(p, l);
      return;
    }
    case 'del-locacao': {
      if (!confirm('Excluir esta locação? As cenas ficam sem locação.')) return;
      update((pp) => {
        pp.locacoes = pp.locacoes.filter((x) => x.id !== ds.id);
        pp.cenas.forEach((c) => { if (c.locacaoId === ds.id) c.locacaoId = ''; });
        pp.dias.forEach((d) => { if (d.locacaoId === ds.id) d.locacaoId = ''; });
      });
      toast('Locação excluída');
      return;
    }
    case 'new-dia': return formDia(p, null);
    case 'edit-dia': {
      const d = p.dias.find((x) => x.id === ds.id);
      if (d) formDia(p, d);
      return;
    }
    case 'del-dia': {
      if (!confirm('Excluir esta diária? As cenas voltam para "sem diária".')) return;
      update((pp) => {
        pp.dias = pp.dias.filter((x) => x.id !== ds.id);
        pp.cenas.forEach((c) => { if (c.diaId === ds.id) c.diaId = ''; });
      });
      toast('Diária excluída');
      return;
    }
    case 'unassign-scene':
      update((pp) => { const c = pp.cenas.find((x) => x.id === ds.id); if (c) c.diaId = ''; });
      return;
    case 'del-check':
      update((pp) => { pp.checklist = pp.checklist.filter((x) => x.id !== ds.id); });
      return;
    case 'export': return modalExport(p);
    case 'export-md': closeModal(); exportarMarkdown(p); return;
    case 'export-json': closeModal(); exportarJSON(p); return;
    case 'close-modal': closeModal(); return;
    default: return;
  }
}

/* ------------------------------------------------------------------ forms */
function formProject(p) {
  modalForm({
    title: p ? 'Editar projeto' : 'Novo projeto',
    submitLabel: p ? 'Salvar alterações' : 'Criar projeto',
    fields: [
      { name: 'nome', label: 'Nome do projeto', placeholder: 'Ex.: Maré Alta' },
      { name: 'cliente', label: 'Cliente', placeholder: 'Ex.: Instituto Maré' },
      { name: 'formato', label: 'Formato', placeholder: 'Ex.: Institucional · 60s' },
      { name: 'duracao', label: 'Duração alvo (segundos)', type: 'number', min: 1, placeholder: '60' },
      { name: 'prazo', label: 'Prazo de entrega', type: 'date' },
      { name: 'sinopse', label: 'Sinopse', type: 'textarea', placeholder: 'Em uma frase: do que trata o filme?' },
    ],
    values: p ? { ...p } : { prazo: isoDate(new Date(Date.now() + 30 * 86400000)), duracao: 60 },
    onSubmit: (data) => {
      if (!data.nome.trim()) { toast('Informe o nome do projeto.'); return; }
      if (p) {
        update((pp) => Object.assign(pp, data));
        toast('Projeto atualizado');
      } else {
        const novo = seedEmpty(data);
        state.projects.unshift(novo);
        state.activeId = novo.id;
        persist(); render();
        toast('Projeto criado');
        go('#preproducao');
      }
    },
  });
}

function seedEmpty(data) {
  return {
    id: uid('p'),
    ...data,
    criadoEm: new Date().toISOString(),
    cenas: [], episodios: [], personagens: [], locacoes: [], dias: [],
    checklist: [],
  };
}

function formEpisodio(p, e) {
  const maiorNum = p.episodios.reduce((m, x) => Math.max(m, Number(x.num) || 0), 0);
  modalForm({
    title: e ? 'Editar episódio' : 'Novo episódio',
    submitLabel: e ? 'Salvar episódio' : 'Criar episódio',
    fields: [
      { name: 'num', label: 'Número do episódio', type: 'number', min: 1 },
      { name: 'titulo', label: 'Título', placeholder: 'Ex.: A maré que ensina' },
      { name: 'status', label: 'Status', type: 'select', options: Object.keys(EP_STATUS).map((k) => ({ value: k, label: EP_STATUS[k] })) },
      { name: 'prazo', label: 'Prazo (opcional)', type: 'date' },
      { name: 'sinopse', label: 'Sinopse', type: 'textarea', rows: 2, placeholder: 'Do que trata este episódio?' },
    ],
    values: e || { num: maiorNum + 1, status: 'ideia', prazo: '', sinopse: '' },
    onSubmit: (data) => {
      if (!data.titulo.trim()) { toast('Informe o título do episódio.'); return; }
      data.num = Number(data.num) || maiorNum + 1;
      if (e) {
        update((pp) => { const s = pp.episodios.find((x) => x.id === e.id); Object.assign(s, data); });
        toast('Episódio salvo');
      } else {
        update((pp) => pp.episodios.push({ id: uid('ep'), ...data }));
        toast('Episódio criado');
      }
    },
  });
}

function formScene(p, c, preset = {}) {
  const pessoasOpt = p.personagens.map((x) => ({ value: x.id, label: x.nome }));
  const locOpt = [{ value: '', label: '—' }, ...p.locacoes.map((l) => ({ value: l.id, label: l.nome }))];
  const epOpt = [{ value: '', label: '—' }, ...p.episodios.slice().sort((a, b) => a.num - b.num)
    .map((e) => ({ value: e.id, label: `EP ${pad2(e.num)} · ${e.titulo}` }))];
  modalForm({
    title: c ? 'Editar cena' : 'Nova cena',
    wide: true,
    submitLabel: c ? 'Salvar cena' : 'Adicionar cena',
    fields: [
      { name: 'titulo', label: 'Título', placeholder: 'Ex.: Abertura — o mar ao amanhecer' },
      { name: 'descricao', label: 'Descrição / ação', type: 'textarea', placeholder: 'O que acontece no quadro?' },
      { name: 'dur', label: 'Duração (s)', type: 'number', min: 1 },
      { name: 'status', label: 'Status', type: 'select', options: Object.keys(STATUS).map((k) => ({ value: k, label: STATUS[k].label })) },
      { name: 'episodioId', label: 'Episódio', type: 'select', options: epOpt },
      { name: 'locacaoId', label: 'Locação', type: 'select', options: locOpt },
      { name: 'visual', label: 'Ícone do storyboard', type: 'select', options: VISUAIS.map((v) => ({ value: v, label: v })) },
      { name: 'plano', label: 'Plano', type: 'select', options: PLANOS },
      { name: 'angulo', label: 'Ângulo', type: 'select', options: ANGULOS },
      { name: 'movimento', label: 'Movimento', type: 'select', options: MOVIMENTOS },
      { name: 'lente', label: 'Lente', type: 'select', options: LENTES },
      { name: 'audio', label: 'Áudio', type: 'text', placeholder: 'Som direto, trilha, locução…' },
      { name: 'diaId', label: 'Diária', type: 'select', options: [{ value: '', label: '—' }, ...p.dias.map((d) => ({ value: d.id, label: d.nome }))] },
      { name: 'nota', label: 'Nota de direção', type: 'textarea', rows: 2, placeholder: 'Observações rápidas para a equipe' },
      { name: 'personagens', label: 'Personagens', type: 'multi', options: pessoasOpt, hint: 'Ctrl/Cmd para selecionar mais de um.' },
    ],
    values: c || {
      dur: 10, status: 'ideia', visual: '🎬', plano: 'Plano médio', angulo: 'Frontal',
      movimento: 'Fixo', lente: '35mm', personagens: [], episodioId: '', ...preset,
    },
    onSubmit: (data) => {
      if (!data.titulo.trim()) { toast('Informe o título da cena.'); return; }
      if (c) {
        update((pp) => { const s = pp.cenas.find((x) => x.id === c.id); Object.assign(s, data); });
        toast('Cena salva');
      } else {
        update((pp) => {
          const nova = { id: uid('cn'), num: pp.cenas.length + 1, ...data };
          pp.cenas.push(nova);
        });
        toast('Cena adicionada');
      }
    },
  });
}

function formPersonagem(p, c) {
  modalForm({
    title: c ? 'Editar personagem' : 'Novo personagem',
    fields: [
      { name: 'nome', label: 'Nome', placeholder: 'Ex.: Dona Zilda' },
      { name: 'papel', label: 'Papel', type: 'select', options: ['Protagonista', 'Coadjuvante', 'Participação', 'Voz off', 'Figuração'].map((x) => ({ value: x, label: x })) },
      { name: 'descricao', label: 'Quem é', type: 'textarea', placeholder: 'Trajetória, idade, o que quer…' },
      { name: 'arco', label: 'Arco na história', type: 'textarea', rows: 2, placeholder: 'Como o personagem muda do início ao fim?' },
      { name: 'refs', label: 'Referências de direção', placeholder: 'Tom de voz, figurino, sotaque…' },
      { name: 'dna', label: 'DNA visual (identidade fixa)', type: 'textarea', rows: 3,
        placeholder: 'Ex.: mulher, 62 anos, pele morena, coque grisalho, camisa floral azul…',
        hint: 'Descrição usada para manter o personagem igual em todas as cenas e episódios.' },
      { name: 'dnaTravado', label: 'Travar DNA (não muda até destravar)', type: 'check',
        hint: 'Com o DNA travado, o campo acima fica bloqueado para edição.' },
    ],
    values: c || { dna: '', dnaTravado: false },
    onReady: (form) => {
      const trava = form.elements['dnaTravado'];
      const dna = form.elements['dna'];
      if (!trava || !dna) return;
      const sincronizar = () => { dna.disabled = !!(c && c.dnaTravado && trava.checked); };
      sincronizar();
      trava.addEventListener('change', sincronizar);
    },
    onSubmit: (data) => {
      if (!data.nome.trim()) { toast('Informe o nome.'); return; }
      if (c) {
        update((pp) => { const s = pp.personagens.find((x) => x.id === c.id); Object.assign(s, data); });
        toast('Personagem salvo');
      } else {
        update((pp) => pp.personagens.push({ id: uid('ch'), ...data }));
        toast('Personagem adicionado');
      }
    },
  });
}

function formLocacao(p, l) {
  modalForm({
    title: l ? 'Editar locação' : 'Nova locação',
    fields: [
      { name: 'nome', label: 'Nome', placeholder: 'Ex.: Praia do Farol' },
      { name: 'tipo', label: 'Tipo', type: 'select', options: ['Externa', 'Interna', 'Estúdio', 'Outro'].map((x) => ({ value: x, label: x })) },
      { name: 'endereco', label: 'Endereço', placeholder: 'Rua, número, bairro' },
      { name: 'contato', label: 'Contato', placeholder: 'Nome · telefone' },
      { name: 'custo', label: 'Custo ', placeholder: 'R$ 0 / diária' },
      { name: 'obs', label: 'Observações', type: 'textarea', rows: 2, placeholder: 'Horário de luz, regras de acesso…' },
    ],
    values: l || { tipo: 'Externa' },
    onSubmit: (data) => {
      if (!data.nome.trim()) { toast('Informe o nome da locação.'); return; }
      if (l) {
        update((pp) => { const s = pp.locacoes.find((x) => x.id === l.id); Object.assign(s, data); });
        toast('Locação salva');
      } else {
        update((pp) => pp.locacoes.push({ id: uid('lc'), ...data }));
        toast('Locação adicionada');
      }
    },
  });
}

function formDia(p, d) {
  modalForm({
    title: d ? 'Editar diária' : 'Nova diária',
    fields: [
      { name: 'nome', label: 'Nome', placeholder: 'Dia ' + (p.dias.length + 1) },
      { name: 'data', label: 'Data', type: 'date' },
      { name: 'locacaoId', label: 'Locação principal', type: 'select', options: [{ value: '', label: '—' }, ...p.locacoes.map((l) => ({ value: l.id, label: l.nome }))] },
    ],
    values: d || { nome: 'Dia ' + (p.dias.length + 1), data: isoDate(new Date(Date.now() + 7 * 86400000)) },
    onSubmit: (data) => {
      if (!data.nome.trim()) { toast('Informe o nome da diária.'); return; }
      if (d) {
        update((pp) => { const s = pp.dias.find((x) => x.id === d.id); Object.assign(s, data); });
        toast('Diária salva');
      } else {
        update((pp) => pp.dias.push({ id: uid('d'), ...data }));
        toast('Diária criada');
      }
    },
  });
}

function modalExport(p) {
  openModal({
    title: 'Exportar projeto',
    body: `<p class="muted" style="font-size:13.5px;margin-bottom:4px">Gere um pacote de pré-produção de <b>${esc(p.nome)}</b> com roteiro, decupagem, elenco, locações e checklist.</p>`,
    footer: `<button class="btn" type="button" data-act="close-modal">Cancelar</button>
      <button class="btn" data-act="export-json">JSON</button>
      <button class="btn btn-primary" data-act="export-md">${icon('download')} Markdown</button>`,
  });
}

function exportarMarkdown(p) {
  const linhas = [];
  linhas.push(`# ${p.nome}`, '');
  if (p.cliente) linhas.push(`- **Cliente:** ${p.cliente}`);
  if (p.formato) linhas.push(`- **Formato:** ${p.formato}`);
  if (p.duracao) linhas.push(`- **Duração alvo:** ${fmtDur(p.duracao)}`);
  if (p.prazo) linhas.push(`- **Prazo:** ${dateBR(p.prazo)}`);
  linhas.push('', '## Sinopse', '', p.sinopse || '—', '');
  linhas.push('## Personagens', '');
  p.personagens.forEach((c) => {
    linhas.push(`### ${c.nome}${c.papel ? ` — ${c.papel}` : ''}`, '');
    if (c.descricao) linhas.push(c.descricao, '');
    if (c.arco) linhas.push(`**Arco:** ${c.arco}`, '');
    if (c.refs) linhas.push(`**Refs:** ${c.refs}`, '');
    if (c.dna) linhas.push(`**DNA${c.dnaTravado ? ' (travado)' : ''}:** ${c.dna}`, '');
  });
  linhas.push('## Locações', '');
  p.locacoes.forEach((l) => {
    linhas.push(`- **${l.nome}** (${l.tipo})${l.endereco ? ` — ${l.endereco}` : ''}`);
    if (l.contato) linhas.push(`  - Contato: ${l.contato}`);
    if (l.custo) linhas.push(`  - Custo: ${l.custo}`);
    if (l.obs) linhas.push(`  - Obs.: ${l.obs}`);
  });
  linhas.push('', '## Episódios', '');
  p.episodios.slice().sort((a, b) => a.num - b.num).forEach((ep) => {
    const cenasEp = p.cenas.filter((c) => c.episodioId === ep.id);
    linhas.push(`### EP ${pad2(ep.num)} · ${ep.titulo} — ${EP_STATUS[ep.status] || ep.status}`);
    if (ep.sinopse) linhas.push('', ep.sinopse);
    if (ep.prazo) linhas.push('', `**Prazo:** ${dateBR(ep.prazo)}`);
    cenasEp.forEach((c) => linhas.push(`- [ ] ${pad2(c.num)} · ${c.titulo} (${fmtDur(c.dur)}, ${STATUS[c.status].label})`));
    linhas.push('');
  });
  linhas.push('## Roteiro & decupagem', '');
  linhas.push('| # | Cena | Dur. | Plano | Ângulo | Movimento | Locação | Status |');
  linhas.push('|---|------|------|------|------|------|------|------|');
  const nomeLoc = (id) => (p.locacoes.find((l) => l.id === id) || {}).nome || '';
  p.cenas.forEach((c) => {
    linhas.push(`| ${String(c.num).padStart(2, '0')} | ${c.titulo} | ${fmtDur(c.dur)} | ${c.plano} | ${c.angulo} | ${c.movimento} | ${nomeLoc(c.locacaoId)} | ${STATUS[c.status].label} |`);
    if (c.descricao) linhas.push(`| | ${c.descricao} | | | | | | |`);
  });
  linhas.push('', '## Cronograma', '');
  p.dias.forEach((d) => {
    const loc = (p.locacoes.find((l) => l.id === d.locacaoId) || {}).nome || 'locação a definir';
    linhas.push(`### ${d.nome} — ${dateBR(d.data)} (${loc})`);
    p.cenas.filter((c) => c.diaId === d.id).forEach((c) => {
      linhas.push(`- [ ] ${String(c.num).padStart(2, '0')} · ${c.titulo} (${fmtDur(c.dur)})`);
    });
    linhas.push('');
  });
  linhas.push('## Checklist de pré-produção', '');
  FASES.forEach((f) => {
    const itens = p.checklist.filter((c) => c.fase === f);
    if (!itens.length) return;
    linhas.push(`### ${f}`);
    itens.forEach((i) => linhas.push(`- [${i.feito ? 'x' : ' '}] ${i.texto}`));
    linhas.push('');
  });
  linhas.push('---', `Gerado pelo Lia Studio em ${new Date().toLocaleString('pt-BR')}`);

  download(`${slug(p.nome)}.md`, linhas.join('\n'), 'text/markdown');
  toast('Pacote Markdown exportado');
}

function exportarJSON(p) {
  download(`${slug(p.nome)}.json`, JSON.stringify(p, null, 2), 'application/json');
  toast('Projeto exportado em JSON');
}

function slug(s) {
  return String(s || 'projeto').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projeto';
}

function download(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ------------------------------------------------------------------ eventos */
document.addEventListener('click', (e) => {
  if (document.body.classList.contains('nav-open') &&
      !e.target.closest('.sidebar') && !e.target.closest('[data-act="toggle-menu"]')) {
    document.body.classList.remove('nav-open');
    if (!e.target.closest('[data-act]')) return;
  }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;

  if (act === 'close-modal-bg') {
    if (e.target === el) closeModal();
    return;
  }
  if (act === 'toggle-check') return; // tratado no change
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
    if (act !== 'nav' && act !== 'toggle-menu') return;
  }

  e.preventDefault();
  handleAction(act, el.dataset);
});

document.addEventListener('change', (e) => {
  const el = e.target;
  const p = project();

  if (el.dataset.act === 'toggle-check') {
    update((pp) => {
      const item = pp.checklist.find((x) => x.id === el.dataset.id);
      if (item) item.feito = el.checked;
    });
    return;
  }

  if (el.dataset.act === 'scene-field') {
    const { id, field } = el.dataset;
    update((pp) => {
      const c = pp.cenas.find((x) => x.id === id);
      if (!c) return;
      c[field] = el.value;
    });
    return;
  }

  if (el.dataset.act === 'assign-scene') {
    const diaId = el.dataset.day || el.value;
    const sceneId = el.dataset.scene || el.value;
    if (!el.value && el.dataset.scene) return;
    update((pp) => {
      const c = pp.cenas.find((x) => x.id === sceneId);
      if (c) c.diaId = el.dataset.scene ? el.value : diaId;
      pp.cenas.forEach((x, k) => { x.num = k + 1; });
    });
    return;
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-act="add-check"]');
  if (!form) {
    if (e.target.id === 'modal-form') return; // tratado no modal
    return;
  }
  e.preventDefault();
  const input = form.querySelector('input[name="texto"]');
  const texto = input.value.trim();
  if (!texto) return;
  const fase = form.dataset.fase;
  const p = project();
  update((pp) => pp.checklist.push({ id: uid('ck'), fase, texto, feito: false }));
  render();
  toast('Item adicionado');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

window.addEventListener('hashchange', () => { render(); });
window.addEventListener('beforeunload', () => persist());

/* ------------------------------------------------------------------ init */
loadState();
if (!location.hash) location.replace('#inicio');
render();

// PWA: registra o service worker quando servido por http(s)
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* segue sem PWA */ });
  });
}
