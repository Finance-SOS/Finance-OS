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
  alimentacao: ['mercado', 'supermercado', 'padaria', 'restaurante', 'ifood', 'lanche', 'pizza', 'hamburguer', 'comida', 'açougue', 'hortifruti', 'mcdonalds', 'burger', 'bar', 'sorvete', 'bebida', 'cafe', 'café', 'doce'],
  transporte: ['uber', '99', 'taxi', 'onibus', 'ônibus', 'metrô', 'metro', 'combustivel', 'gasolina', 'posto', 'estacionamento', 'pedagio', 'carro', 'moto', 'passagem', 'voo', 'aviao', 'avião', 'trem', 'mecanico', 'oficina'],
  moradia: ['aluguel', 'condominio', 'luz', 'agua', 'internet', 'iptu', 'energia', 'celular', 'telefone', 'tv', 'vivo', 'claro', 'tim', 'gás', 'gas', 'net'],
  lazer: ['cinema', 'teatro', 'ingresso', 'show', 'netflix', 'spotify', 'prime video', 'jogo', 'steam', 'playstation', 'viagem', 'hotel', 'passeio', 'festa', 'clube', 'barzinho', 'pub'],
  saude: ['farmacia', 'medico', 'consulta', 'exame', 'dentista', 'hospital', 'convenio', 'unimed', 'remedio', 'drogaria', 'terapia', 'psicologo', 'academia', 'smartfit', 'suplemento', 'whey'],
  educacao: ['escola', 'faculdade', 'curso', 'livro', 'material', 'mensalidade', 'ingles', 'idioma', 'udemy', 'alura', 'papelaria'],
  vestuario: ['roupa', 'sapato', 'camisa', 'shopping', 'tenis', 'renner', 'c&a', 'zara', 'calça', 'vestido', 'loja', 'acessorio', 'bolsa'],
  pet: ['petshop', 'racao', 'ração', 'veterinario', 'cachorro', 'gato', 'cobasi', 'petz', 'vacina', 'banho', 'tosa'],
  casa: ['reforma', 'moveis', 'decoracao', 'limpeza', 'eletrodomestico', 'marcenaria', 'ferragem', 'tinta', 'leroy', 'tokstok'],
  impostos: ['irpf', 'ipva', 'darf', 'imposto', 'taxa', 'multa', 'juros', 'cartorio', 'despachante'],
  investimentos: ['corretora', 'selic', 'cdi', 'acoes', 'fiis', 'poupanca', 'investimento', 'nubank', 'rico', 'xp', 'tesouro', 'cripto', 'bitcoin', 'binance'],
  tecnologia: ['computador', 'celular', 'smartphone', 'software', 'app', 'aplicativo', 'fone', 'hardware', 'apple', 'samsung', 'kabum', 'pichau', 'terabyte', 'mouse', 'teclado', 'monitor'],
  beleza: ['cabelo', 'salao', 'salão', 'maquiagem', 'unha', 'manicure', 'barbearia', 'barbeiro', 'natura', 'boticario', 'perfume', 'estetica', 'skincare'],
  presentes: ['presente', 'flor', 'namorado', 'namorada', 'aniversario', 'casamento', 'doacao', 'doação', 'caridade'],
  outros: []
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
