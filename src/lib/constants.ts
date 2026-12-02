export const categoryColors: Record<string, string> = {
  alimentacao: '#f97316', // orange-500
  transporte: '#3b82f6', // blue-500
  moradia: '#8b5cf6', // violet-500
  lazer: '#ec4899', // pink-500
  saude: '#10b981', // emerald-500
  educacao: '#f59e0b', // amber-500
  vestuario: '#a855f7', // purple-500
  pet: '#14b8a6', // teal-500
  casa: '#6366f1', // indigo-500
  impostos: '#ef4444', // red-500
  investimentos: '#22c55e', // green-500
  tecnologia: '#38bdf8', // sky-400
  beleza: '#f43f5e', // rose-500
  presentes: '#fbbf24', // amber-400
  outros: '#6b7280', // gray-500
};

export const categoryLabels: Record<string, string> = {
  alimentacao: 'Alimentação',
  transporte: 'Transporte',
  moradia: 'Moradia',
  lazer: 'Lazer',
  saude: 'Saúde',
  educacao: 'Educação',
  vestuario: 'Vestuário',
  pet: 'Pet / Animal',
  casa: 'Casa / Decoração',
  impostos: 'Impostos / Taxas',
  investimentos: 'Investimentos',
  tecnologia: 'Tecnologia',
  beleza: 'Beleza / Cuidados',
  presentes: 'Presentes / Doações',
  outros: 'Outros',
};

export const paymentMethodLabels: Record<string, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  transferencia: 'Transferência'
};

export const paymentMethodColors: Record<string, string> = {
  dinheiro: '#10b981',
  pix: '#14b8a6',
  cartao_credito: '#8b5cf6',
  cartao_debito: '#6366f1',
  transferencia: '#3b82f6',
};

export const categoryKeywords: Record<string, string[]> = {
  alimentacao: [
    'mercado', 'supermercado', 'hipermercado', 'atacadao', 'assai', 'carrefour', 'pao de acucar', 'hortifruti', 'sacolao', 'feira',
    'padaria', 'confeitaria', 'acougue', 'peixaria', 'restaurante', 'marmita', 'marmitex', 'almoco', 'jantar', 'refeicao',
    'ifood', 'rappi', 'uber eats', 'aiqfome', 'ze delivery', 'delivery',
    'lanche', 'lanchonete', 'pizza', 'pizzaria', 'hamburguer', 'hamburgueria', 'comida', 'mcdonalds', 'burger', 'burger king', 'kfc', 'subway', 'bobs', 'outback',
    'sushi', 'acai', 'sorvete', 'sorveteria', 'bebida', 'cerveja', 'vinho', 'cafe', 'cafeteria', 'starbucks', 'cappuccino', 'doce', 'doceria', 'chocolate',
    'bar', 'boteco', 'churrasco', 'churrascaria', 'vale alimentacao', 'vale refeicao',
  ],
  transporte: [
    'uber', '99', '99pop', 'indrive', 'cabify', 'taxi', 'onibus', 'metro', 'trem', 'cptm', 'bilhete unico',
    'combustivel', 'gasolina', 'etanol', 'diesel', 'gnv', 'posto', 'posto de gasolina', 'ipiranga', 'shell', 'petrobras',
    'estacionamento', 'zona azul', 'pedagio', 'sem parar', 'veloe', 'conectcar',
    'carro', 'moto', 'bicicleta', 'passagem', 'rodoviaria', 'voo', 'aviao', 'latam', 'gol', 'azul',
    'mecanico', 'mecanica', 'oficina', 'borracharia', 'pneu', 'troca de oleo', 'revisao', 'lava rapido', 'seguro auto', 'detran', 'cnh',
  ],
  moradia: [
    'aluguel', 'condominio', 'conta de luz', 'conta de agua', 'conta de gas', 'luz', 'agua', 'energia', 'energia eletrica', 'saneamento',
    'enel', 'cpfl', 'cemig', 'copel', 'celesc', 'neoenergia', 'light', 'energisa', 'equatorial', 'sabesp', 'sanepar', 'copasa', 'cedae', 'embasa',
    'gas', 'comgas', 'ultragaz', 'supergasbras', 'liquigas', 'botijao',
    'internet', 'fibra', 'banda larga', 'wifi', 'iptu', 'telefone', 'telefonia', 'plano celular', 'conta celular', 'conta de celular', 'seguro residencial',
    'vivo', 'claro', 'tim', 'oi', 'starlink', 'brisanet', 'algar', 'net', 'tv a cabo', 'financiamento imobiliario',
  ],
  lazer: [
    'cinema', 'cinemark', 'kinoplex', 'teatro', 'ingresso', 'show', 'festival', 'estadio', 'futebol',
    'netflix', 'spotify', 'disney', 'disney+', 'hbo', 'max', 'prime video', 'amazon prime', 'globoplay', 'paramount', 'apple tv', 'youtube premium', 'crunchyroll', 'deezer', 'tidal', 'twitch',
    'jogo', 'game', 'steam', 'playstation', 'psn', 'xbox', 'game pass', 'nintendo', 'epic games',
    'viagem', 'turismo', 'hotel', 'pousada', 'airbnb', 'booking', 'resort', 'passeio', 'parque', 'praia', 'festa', 'balada', 'clube', 'barzinho', 'pub', 'hobby', 'boliche',
  ],
  saude: [
    'farmacia', 'drogaria', 'droga raia', 'drogasil', 'pague menos', 'panvel', 'araujo', 'venancio',
    'remedio', 'medicamento', 'vitamina', 'suplemento', 'whey', 'creatina',
    'medico', 'clinica', 'consulta', 'exame', 'laboratorio', 'fleury', 'dasa', 'lavoisier',
    'dentista', 'odontologia', 'ortodontia', 'hospital', 'pronto socorro', 'cirurgia',
    'convenio', 'plano de saude', 'unimed', 'bradesco saude', 'sulamerica', 'amil', 'hapvida', 'notredame', 'intermedica',
    'terapia', 'psicologo', 'psiquiatra', 'fisioterapia', 'nutricionista', 'oftalmologista', 'oculos', 'otica',
    'academia', 'smartfit', 'bluefit', 'bodytech', 'crossfit', 'pilates', 'natacao', 'personal',
  ],
  educacao: [
    'escola', 'colegio', 'creche', 'bercario', 'faculdade', 'universidade', 'pos graduacao', 'mba', 'mestrado', 'doutorado',
    'curso', 'cursinho', 'vestibular', 'enem', 'livro', 'apostila', 'material escolar', 'papelaria', 'kalunga',
    'mensalidade', 'mensalidade escolar', 'matricula', 'ingles', 'espanhol', 'idioma', 'wizard', 'fisk', 'ccaa', 'cultura inglesa', 'cambly', 'duolingo',
    'udemy', 'alura', 'coursera', 'hotmart', 'kiwify', 'rocketseat', 'formatura',
  ],
  vestuario: [
    'roupa', 'camisa', 'camiseta', 'calca', 'bermuda', 'vestido', 'saia', 'casaco', 'jaqueta', 'moletom', 'blusa', 'pijama', 'meia', 'lingerie',
    'sapato', 'tenis', 'sandalia', 'chinelo', 'havaianas', 'bota', 'calcado', 'bolsa', 'mochila', 'acessorio', 'relogio', 'joia', 'bijuteria',
    'shopping', 'renner', 'c&a', 'riachuelo', 'zara', 'hering', 'marisa', 'centauro', 'netshoes', 'dafiti', 'shein', 'nike', 'adidas', 'puma', 'arezzo',
    'lavanderia', 'costureira',
  ],
  pet: [
    'petshop', 'pet shop', 'pet', 'racao', 'petisco', 'areia gato', 'veterinario', 'clinica vet',
    'cachorro', 'gato', 'cobasi', 'petz', 'petlove', 'vacina pet', 'antipulgas', 'vermifugo',
    'banho e tosa', 'banho pet', 'tosa', 'creche pet', 'hotel pet', 'coleira',
  ],
  casa: [
    'reforma', 'construcao', 'obra', 'pedreiro', 'eletricista', 'encanador', 'pintor', 'jardineiro',
    'diarista', 'faxina', 'limpeza', 'produto de limpeza', 'detergente', 'sabao', 'amaciante',
    'moveis', 'sofa', 'cama', 'colchao', 'mesa', 'cadeira', 'guarda roupa', 'armario', 'decoracao', 'cortina', 'tapete', 'enxoval',
    'eletrodomestico', 'geladeira', 'fogao', 'microondas', 'maquina de lavar', 'aspirador', 'ventilador', 'ar condicionado', 'airfryer', 'panela',
    'marcenaria', 'ferragem', 'ferramenta', 'tinta', 'leroy', 'leroy merlin', 'telhanorte', 'tokstok', 'tok&stok', 'mobly', 'madeira madeira',
  ],
  impostos: [
    'irpf', 'imposto de renda', 'ipva', 'licenciamento', 'darf', 'das', 'mei', 'simples nacional', 'iss', 'icms', 'iof',
    'imposto', 'tributo', 'taxa', 'tarifa', 'anuidade', 'multa', 'multa de transito', 'juros',
    'cartorio', 'certidao', 'despachante', 'contador', 'contabilidade', 'receita federal', 'prefeitura', 'alvara', 'oab', 'crm', 'crea', 'crc',
  ],
  investimentos: [
    'corretora', 'selic', 'tesouro', 'tesouro direto', 'cdi', 'cdb', 'lci', 'lca', 'cri', 'cra', 'debenture',
    'acoes', 'bolsa', 'b3', 'fiis', 'fii', 'fundo imobiliario', 'etf', 'poupanca', 'investimento', 'aporte',
    'previdencia', 'pgbl', 'vgbl', 'caixinha', 'cofrinho', 'reserva de emergencia', 'dividendo', 'rendimento',
    'rico', 'xp investimentos', 'btg', 'clear', 'nuinvest', 'avenue', 'nomad', 'cripto', 'criptomoeda', 'bitcoin', 'btc', 'ethereum', 'binance', 'renda fixa',
  ],
  tecnologia: [
    'computador', 'pc', 'notebook', 'laptop', 'macbook', 'tablet', 'ipad', 'celular', 'smartphone', 'iphone', 'galaxy', 'motorola', 'xiaomi',
    'software', 'licenca', 'antivirus', 'nuvem', 'icloud', 'google one', 'google drive', 'dropbox', 'onedrive', 'microsoft 365', 'office', 'adobe',
    'chatgpt', 'openai', 'claude', 'gemini', 'cursor', 'github', 'copilot', 'dominio', 'hospedagem', 'vercel', 'aws',
    'aplicativo', 'app', 'fone', 'fone de ouvido', 'airpods', 'headset', 'carregador', 'cabo', 'ssd', 'hardware',
    'apple', 'samsung', 'dell', 'lenovo', 'logitech', 'kabum', 'pichau', 'terabyte',
    'mouse', 'teclado', 'monitor', 'webcam', 'impressora', 'toner', 'assistencia tecnica', 'conserto celular', 'capinha', 'pelicula',
  ],
  beleza: [
    'cabelo', 'cabeleireiro', 'corte de cabelo', 'escova', 'salao', 'salao de beleza', 'barbearia', 'barbeiro', 'barba',
    'maquiagem', 'unha', 'manicure', 'pedicure', 'sobrancelha', 'cilios', 'depilacao', 'estetica', 'limpeza de pele', 'massagem', 'spa',
    'skincare', 'protetor solar', 'hidratante', 'shampoo', 'perfume', 'perfumaria', 'cosmetico',
    'natura', 'boticario', 'o boticario', 'eudora', 'avon', 'sephora',
  ],
  presentes: [
    'presente', 'lembrancinha', 'mimo', 'flor', 'floricultura', 'buque', 'cesta de cafe',
    'namorado', 'namorada', 'dia das maes', 'dia dos pais', 'dia dos namorados', 'natal', 'pascoa', 'amigo secreto',
    'aniversario', 'cha de bebe', 'cha de panela', 'casamento', 'doacao', 'caridade', 'dizimo', 'ong', 'vaquinha',
  ],
  outros: [],
};

export const APP_INFO = {
  name: 'Finanças Pessoal',
  version: '3.0.0',
  build: '2026.11',
  releaseName: 'Editorial',
  releaseDate: 'Novembro de 2026',
  policyVersion: '2026.11',
  providerName: (import.meta.env?.VITE_PROVIDER_NAME || 'Finanças Pessoal (Projeto Independente)').trim(),
  providerDoc: (import.meta.env?.VITE_PROVIDER_DOC || 'Controlador pessoa física / projeto independente — consulte canal de contato para identificação cadastral completa').trim(),
  supportEmail: (import.meta.env?.VITE_SUPPORT_EMAIL || 'suporte@planilha-financas.local').trim(),
  dpoEmail: (import.meta.env?.VITE_DPO_EMAIL || import.meta.env?.VITE_SUPPORT_EMAIL || 'privacidade@planilha-financas.local').trim(),
};
