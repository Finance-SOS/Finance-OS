import fs from 'node:fs';
import path from 'node:path';
import { FINANCIAL_GUIDES, type FinancialGuide } from '../src/lib/financialGuides';

const SITE_ORIGIN = 'https://www.osfinance.com.br';
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderPublicNav(): string {
  return `
    <header style="border-bottom:1px solid #e4e7eb;background:#ffffff;padding:16px 24px">
      <div style="max-width:960px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
        <a href="/" style="font-weight:700;font-size:16px;color:#0f172a;text-decoration:none">Finanças — Finance OS</a>
        <nav aria-label="Navegação principal" style="display:flex;flex-wrap:wrap;gap:16px;font-size:14px">
          <a href="/guias" style="color:#156773;text-decoration:none;font-weight:600">Guias Financeiros</a>
          <a href="/calculadoras" style="color:#156773;text-decoration:none;font-weight:600">Calculadoras Gratuitas</a>
          <a href="/sobre" style="color:#475569;text-decoration:none">Sobre</a>
          <a href="/privacidade" style="color:#475569;text-decoration:none">Privacidade</a>
          <a href="/termos" style="color:#475569;text-decoration:none">Termos</a>
          <a href="/login" style="color:#0f172a;text-decoration:none;font-weight:600">Entrar</a>
        </nav>
      </div>
    </header>`;
}

function renderPublicFooter(): string {
  return `
    <footer style="border-top:1px solid #e4e7eb;margin-top:40px;padding:24px;color:#64748b;font-size:13px">
      <div style="max-width:960px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px">
        <span>Finanças — Finance OS • Educação financeira e controle pessoal gratuito</span>
        <div style="display:flex;flex-wrap:wrap;gap:14px">
          <a href="/guias" style="color:#475569">Guias</a>
          <a href="/calculadoras" style="color:#475569">Calculadoras</a>
          <a href="/sobre" style="color:#475569">Sobre</a>
          <a href="/privacidade" style="color:#475569">Privacidade</a>
          <a href="/cookies" style="color:#475569">Cookies</a>
          <a href="/termos" style="color:#475569">Termos de Uso</a>
        </div>
      </div>
    </footer>`;
}

function wrapPage(innerHtml: string): string {
  return `<div style="min-height:100vh;background:#f4f5f7;color:#111827;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;line-height:1.65">${renderPublicNav()}<main style="max-width:960px;margin:0 auto;padding:32px 24px">${innerHtml}</main>${renderPublicFooter()}</div>`;
}

function renderGuideHtml(guide: FinancialGuide): string {
  const sectionsHtml = guide.sections
    .map((sec) => {
      const paragraphs = sec.paragraphs
        .map((p) => `<p style="margin:0 0 12px;color:#334155">${escapeHtml(p)}</p>`)
        .join('');
      const bullets = sec.bullets?.length
        ? `<ul style="margin:0 0 14px;padding-left:20px;color:#334155">${sec.bullets
            .map((b) => `<li style="margin-bottom:6px">${escapeHtml(b)}</li>`)
            .join('')}</ul>`
        : '';
      const callout = sec.callout
        ? `<aside style="margin:14px 0;padding:14px 16px;background:#eef6f7;border-left:3px solid #156773;border-radius:8px;color:#0f172a"><strong>Na prática:</strong> ${escapeHtml(sec.callout)}</aside>`
        : '';
      return `<section style="margin-top:24px"><h2 style="font-size:20px;font-weight:700;margin:0 0 10px;color:#0f172a">${escapeHtml(sec.heading)}</h2>${paragraphs}${bullets}${callout}</section>`;
    })
    .join('');

  const takeawaysHtml = `<section style="margin-top:28px;padding:18px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px"><h2 style="font-size:16px;font-weight:700;margin:0 0 10px">Pontos principais para aplicar hoje</h2><ul style="margin:0;padding-left:20px;color:#334155">${guide.keyTakeaways
    .map((t) => `<li style="margin-bottom:6px">${escapeHtml(t)}</li>`)
    .join('')}</ul></section>`;

  const relatedLinks = FINANCIAL_GUIDES.filter((g) => g.slug !== guide.slug)
    .slice(0, 4)
    .map(
      (g) =>
        `<li style="margin-bottom:6px"><a href="/guias/${escapeHtml(g.slug)}" style="color:#156773;font-weight:600">${escapeHtml(g.title)}</a></li>`
    )
    .join('');

  return wrapPage(`
    <article style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px">
      <p style="font-size:12px;font-weight:700;text-transform:uppercase;color:#156773;margin:0 0 8px">${escapeHtml(guide.category)} • ${guide.readTimeMinutes} min de leitura</p>
      <h1 style="font-size:28px;line-height:1.25;margin:0 0 12px;color:#0f172a">${escapeHtml(guide.title)}</h1>
      <p style="font-size:16px;color:#475569;margin:0 0 20px">${escapeHtml(guide.summary)}</p>
      ${sectionsHtml}
      ${takeawaysHtml}
      <section style="margin-top:28px;padding-top:20px;border-top:1px solid #e2e8f0">
        <h2 style="font-size:15px;font-weight:700;margin:0 0 10px">Continue lendo</h2>
        <ul style="margin:0;padding-left:20px">${relatedLinks}</ul>
      </section>
    </article>
  `);
}

function renderGuidesIndexHtml(): string {
  const items = FINANCIAL_GUIDES.map(
    (g) => `
      <article style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:20px;margin-bottom:14px">
        <p style="font-size:12px;font-weight:700;color:#156773;margin:0 0 6px">${escapeHtml(g.category)} • ${g.readTimeMinutes} min</p>
        <h2 style="font-size:18px;margin:0 0 8px"><a href="/guias/${escapeHtml(g.slug)}" style="color:#0f172a;text-decoration:none">${escapeHtml(g.title)}</a></h2>
        <p style="font-size:14px;color:#475569;margin:0 0 10px">${escapeHtml(g.summary)}</p>
        <a href="/guias/${escapeHtml(g.slug)}" style="font-size:13px;font-weight:600;color:#156773">Ler guia completo →</a>
      </article>`
  ).join('');

  return wrapPage(`
    <h1 style="font-size:30px;margin:0 0 10px;color:#0f172a">Guias Práticos de Finanças Pessoais</h1>
    <p style="font-size:15px;color:#475569;margin:0 0 24px">Conteúdo gratuito, original e objetivo sobre orçamento mensal, método 50/30/20, reserva de emergência, cartão de crédito, quitação de dívidas e investimentos em renda fixa.</p>
    ${items}
  `);
}

function renderCalculatorsHtml(): string {
  return wrapPage(`
    <article style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px">
      <h1 style="font-size:28px;margin:0 0 10px;color:#0f172a">Calculadoras Financeiras Gratuitas</h1>
      <p style="font-size:15px;color:#475569;margin:0 0 20px">Simule suas decisões financeiras gratuitamente direto no navegador, sem cadastro e sem enviar seus dados para servidores externos.</p>
      <ul style="padding-left:20px;color:#334155">
        <li style="margin-bottom:10px"><strong>Calculadora de Juros Compostos:</strong> simule aporte inicial, aporte mensal, taxa anual equivalente e prazo em anos.</li>
        <li style="margin-bottom:10px"><strong>Distribuidor Regra 50/30/20:</strong> divida sua renda líquida mensal entre necessidades essenciais (50%), estilo de vida (30%) e metas/reserva (20%).</li>
        <li style="margin-bottom:10px"><strong>Simulador de Reserva de Emergência:</strong> calcule sua meta em meses conforme seu perfil profissional (servidor, CLT ou autônomo).</li>
        <li style="margin-bottom:10px"><strong>À Vista vs. Parcelado:</strong> compare desconto no PIX contra rendimento líquido em renda fixa (CDI).</li>
        <li style="margin-bottom:10px"><strong>Simulador de Financiamento (Tabela Price):</strong> descubra a parcela fixa mensal, o total pago e o peso real dos juros no prazo escolhido.</li>
      </ul>
      <p style="margin-top:18px"><a href="/guias" style="color:#156773;font-weight:600">Explorar todos os ${FINANCIAL_GUIDES.length} guias de educação financeira →</a></p>
    </article>
  `);
}

function renderHomeHtml(): string {
  const guideLinks = FINANCIAL_GUIDES.map(
    (g) =>
      `<li style="margin-bottom:8px"><a href="/guias/${escapeHtml(g.slug)}" style="color:#156773;font-weight:600">${escapeHtml(g.title)}</a> — <span style="color:#475569">${escapeHtml(g.summary)}</span></li>`
  ).join('');

  return wrapPage(`
    <section style="background:#164450;color:#ffffff;border-radius:18px;padding:32px;margin-bottom:28px">
      <h1 style="font-size:32px;line-height:1.2;margin:0 0 12px">Organize seu dinheiro com clareza, sem planilhas complicadas.</h1>
      <p style="font-size:16px;opacity:0.9;margin:0 0 18px">O Finance OS reúne ${FINANCIAL_GUIDES.length} guias práticos de finanças pessoais, 5 calculadoras financeiras abertas sem login e um painel completo para controlar faturas parceladas, receitas, tetos de gastos e metas de economia.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px">
        <a href="/cadastro" style="background:#ffffff;color:#164450;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px">Criar conta gratuita</a>
        <a href="/calculadoras" style="background:rgba(255,255,255,0.16);color:#ffffff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px">Usar Calculadoras</a>
        <a href="/guias" style="color:#ffffff;padding:10px 14px;text-decoration:underline;font-weight:600;font-size:14px">Ler Guias Financeiros</a>
      </div>
    </section>

    <section style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;margin-bottom:24px">
      <h2 style="font-size:20px;margin:0 0 10px;color:#0f172a">5 Calculadoras Financeiras Gratuitas (Sem Login)</h2>
      <p style="font-size:14px;color:#475569;margin:0 0 12px">Simule Juros Compostos, Regra 50/30/20, Reserva de Emergência, À Vista vs. Parcelado e Financiamento Tabela Price gratuitamente.</p>
      <a href="/calculadoras" style="color:#156773;font-weight:700;font-size:14px">Abrir Calculadoras Gratuitas →</a>
    </section>

    <section style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:24px">
      <h2 style="font-size:20px;margin:0 0 14px;color:#0f172a">Biblioteca de Guias de Educação Financeira</h2>
      <ul style="margin:0;padding-left:20px;font-size:14px">${guideLinks}</ul>
    </section>
  `);
}

function applySeoAndBody(
  template: string,
  opts: { title: string; description: string; canonicalPath: string; rootHtml: string }
): string {
  const canonicalUrl = `${SITE_ORIGIN}${opts.canonicalPath}`;
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(opts.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(opts.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(opts.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(opts.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );

  // Substitui o conteúdo inicial dentro de <div id="root">...</div> antes do <noscript> ou <script type="module">
  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>\s*(?=<noscript>|<script type="module")/,
    `<div id="root">${opts.rootHtml}</div>\n    `
  );

  return html;
}

function writeRouteHtml(routePath: string, html: string): void {
  const cleanRel = routePath.replace(/^\/+|\/+$/g, '');
  const targetDir = cleanRel ? path.join(DIST_DIR, cleanRel) : DIST_DIR;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
}

function run(): void {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`dist/index.html não encontrado em ${templatePath}`);
  }
  const template = fs.readFileSync(templatePath, 'utf-8');

  // 1. Home pública (/) — HTML semântico inicial para indexação imediata
  writeRouteHtml(
    '/',
    applySeoAndBody(template, {
      title: 'Finanças — Finance OS | Guias, Calculadoras e Controle Financeiro',
      description:
        'Educação financeira gratuita com 12 guias práticos, 5 calculadoras abertas sem login e controle completo de faturas parceladas, receitas e metas.',
      canonicalPath: '/',
      rootHtml: renderHomeHtml(),
    })
  );

  // 2. Índice de Guias (/guias)
  writeRouteHtml(
    '/guias',
    applySeoAndBody(template, {
      title: 'Guias de Finanças Pessoais | Finance OS',
      description:
        '12 guias práticos e gratuitos sobre método 50/30/20, reserva de emergência, faturas parceladas, Tesouro Selic vs. CDB, quitação de dívidas e juros compostos.',
      canonicalPath: '/guias',
      rootHtml: renderGuidesIndexHtml(),
    })
  );

  // 3. Todos os 12 artigos individuais (/guias/<slug>)
  for (const guide of FINANCIAL_GUIDES) {
    writeRouteHtml(
      `/guias/${guide.slug}`,
      applySeoAndBody(template, {
        title: `${guide.title} | Finance OS`,
        description: guide.summary,
        canonicalPath: `/guias/${guide.slug}`,
        rootHtml: renderGuideHtml(guide),
      })
    );
  }

  // 4. Calculadoras (/calculadoras)
  writeRouteHtml(
    '/calculadoras',
    applySeoAndBody(template, {
      title: 'Calculadoras Financeiras Gratuitas | Finance OS',
      description:
        '5 calculadoras financeiras gratuitas sem login: Juros Compostos, Regra 50/30/20, Reserva de Emergência, À Vista vs. Parcelado e Tabela Price.',
      canonicalPath: '/calculadoras',
      rootHtml: renderCalculatorsHtml(),
    })
  );

  // 5. Páginas institucionais/legais com SEO próprio
  const staticPages: Array<{ path: string; title: string; description: string; heading: string; body: string }> = [
    {
      path: '/sobre',
      title: 'Sobre o Finance OS | Finanças Pessoais',
      description: 'Conheça a missão, arquitetura e compromisso de privacidade LGPD do Finance OS.',
      heading: 'Sobre o Finanças — Finance OS',
      body: 'Plataforma gratuita de organização financeira pessoal com controle de faturas fixas e parceladas, receitas, simulador de compras futuras, metas de economia e educação financeira aberta.',
    },
    {
      path: '/privacidade',
      title: 'Política de Privacidade (LGPD) | Finance OS',
      description: 'Saiba como protegemos seus dados pessoais em conformidade com a LGPD (Lei nº 13.709/2018).',
      heading: 'Política de Privacidade (LGPD)',
      body: 'Seus dados financeiros são tratados com transparência, criptografia, revogação global de sessões, exportação em JSON e exclusão definitiva de conta no próprio aplicativo.',
    },
    {
      path: '/termos',
      title: 'Termos de Uso | Finance OS',
      description: 'Condições de uso da plataforma gratuita Finanças — Finance OS.',
      heading: 'Termos de Uso',
      body: 'Condições de utilização do Finanças — Finance OS, responsabilidades, disponibilidade do serviço e direitos do consumidor.',
    },
    {
      path: '/cookies',
      title: 'Política de Cookies | Finance OS',
      description: 'Entenda quais cookies essenciais, de análise e publicidade são usados e como gerenciar seu consentimento.',
      heading: 'Política de Cookies',
      body: 'Utilizamos cookies essenciais para autenticação e preferências, e solicitamos seu consentimento explícito para cookies opcionais de análise e publicidade.',
    },
  ];

  for (const page of staticPages) {
    writeRouteHtml(
      page.path,
      applySeoAndBody(template, {
        title: page.title,
        description: page.description,
        canonicalPath: page.path,
        rootHtml: wrapPage(
          `<article style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px"><h1 style="font-size:26px;margin:0 0 12px">${escapeHtml(page.heading)}</h1><p style="font-size:15px;color:#475569;margin:0">${escapeHtml(page.body)}</p></article>`
        ),
      })
    );
  }

  console.log(
    `✅ Pré-renderização SEO concluída: ${3 + FINANCIAL_GUIDES.length + staticPages.length} páginas HTML estáticas geradas em dist/.`
  );
}

run();
