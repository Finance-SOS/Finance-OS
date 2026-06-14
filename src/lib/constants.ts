export const categoryColors: Record<string, string> = {
  alimentacao: '#f97316', // orange-500
  transporte: '#3b82f6', // blue-500
  moradia: '#8b5cf6', // violet-500
  lazer: '#ec4899', // pink-500
  saude: '#10b981', // emerald-500
  educacao: '#f59e0b', // amber-500
  outros: '#6b7280', // gray-500
};

export const categoryLabels: Record<string, string> = {
  alimentacao: 'Alimentação',
  transporte: 'Transporte',
  moradia: 'Moradia',
  lazer: 'Lazer',
  saude: 'Saúde',
  educacao: 'Educação',
  outros: 'Outros',
};

export const paymentMethodLabels: Record<string, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  transferencia: 'Transferência'
};

export const categoryKeywords: Record<string, string[]> = {
  alimentacao: ['mercado', 'supermercado', 'padaria', 'restaurante', 'ifood', 'lanche', 'pizza', 'hamburguer', 'comida', 'açougue', 'hortifruti', 'mcdonalds', 'burger', 'bar'],
  transporte: ['uber', '99', 'taxi', 'onibus', 'metrô', 'combustivel', 'gasolina', 'posto', 'estacionamento', 'pedagio', 'carro', 'moto'],
  moradia: ['aluguel', 'condominio', 'luz', 'agua', 'internet', 'iptu', 'energia', 'celular', 'telefone', 'tv', 'vivo', 'claro', 'tim'],
  lazer: ['cinema', 'teatro', 'ingresso', 'show', 'netflix', 'spotify', 'prime video', 'jogo', 'steam', 'playstation', 'viagem', 'hotel', 'passeio', 'festa'],
  saude: ['farmacia', 'medico', 'consulta', 'exame', 'dentista', 'hospital', 'convenio', 'unimed', 'remedio', 'drogaria', 'terapia'],
  educacao: ['escola', 'faculdade', 'curso', 'livro', 'material', 'mensalidade', 'ingles', 'idioma', 'udemy'],
  outros: []
};
