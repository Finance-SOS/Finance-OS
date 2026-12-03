import { describe, it, expect } from 'vitest';
import {
  detectCategoryFromDescription,
  normalizeForCategoryMatch,
} from '../categoryDetection';
import type { CustomCategory } from '../settings';
import type { Transaction } from '../../types';

describe('categoryDetection', () => {
  it('normaliza acentos e pontuação preservando & e +', () => {
    expect(normalizeForCategoryMatch('Farmácia & C&A — Disney+!')).toBe('farmacia & c&a disney+');
  });

  it('reconhece palavras com acentos e variações comuns em português', () => {
    expect(detectCategoryFromDescription('Farmácia Drogasil')).toBe('saude');
    expect(detectCategoryFromDescription('Condomínio mensal')).toBe('moradia');
    expect(detectCategoryFromDescription('Conta de Água Sabesp')).toBe('moradia');
    expect(detectCategoryFromDescription('Açougue do bairro')).toBe('alimentacao');
    expect(detectCategoryFromDescription('Tênis de corrida Nike')).toBe('vestuario');
    expect(detectCategoryFromDescription('Veterinário e ração')).toBe('pet');
    expect(detectCategoryFromDescription('Pedágio rodovia')).toBe('transporte');
    expect(detectCategoryFromDescription('Móveis e decoração')).toBe('casa');
    expect(detectCategoryFromDescription('Cartório reconhecimento de firma')).toBe('impostos');
  });

  it('evita falsos positivos clássicos por substring', () => {
    // Antes "net" em moradia capturava "Netflix" e "bar" em alimentacao capturava "Barbearia"
    expect(detectCategoryFromDescription('Netflix')).toBe('lazer');
    expect(detectCategoryFromDescription('Barbearia do Zé')).toBe('beleza');
    expect(detectCategoryFromDescription('Cappuccino na cafeteria')).toBe('alimentacao');
    expect(detectCategoryFromDescription('Estimativa de orçamento')).toBeNull();
    expect(detectCategoryFromDescription('Gasto avulso diverso')).toBeNull();
  });

  it('desambigua expressões compostas com maior especificidade', () => {
    expect(detectCategoryFromDescription('Uber Eats jantar')).toBe('alimentacao');
    expect(detectCategoryFromDescription('Apple TV mensal')).toBe('lazer');
    expect(detectCategoryFromDescription('Conta de celular Vivo')).toBe('moradia');
    expect(detectCategoryFromDescription('Conserto celular iPhone')).toBe('tecnologia');
    expect(detectCategoryFromDescription('Seguro auto mensal')).toBe('transporte');
    expect(detectCategoryFromDescription('Banho e tosa cachorro')).toBe('pet');
  });

  it('reconhece plurais e flexões de palavras-chave com radical >= 4 letras', () => {
    expect(detectCategoryFromDescription('Supermercados da semana')).toBe('alimentacao');
    expect(detectCategoryFromDescription('Medicamentos manipulados')).toBe('saude');
    expect(detectCategoryFromDescription('Presentes de aniversário')).toBe('presentes');
  });

  it('suporta categorias personalizadas criadas pelo usuário', () => {
    const customCategories: CustomCategory[] = [
      { id: 'alimentacao', label: 'Alimentação', color: '#f97316' },
      { id: 'assinaturas_custom', label: 'Assinaturas', color: '#6366f1' },
      { id: 'salario_custom', label: 'Salário', color: '#10b981' },
      { id: 'outros', label: 'Outros', color: '#6b7280' },
    ];

    expect(
      detectCategoryFromDescription('Salário empresa', { categories: customCategories }),
    ).toBe('salario_custom');
    expect(
      detectCategoryFromDescription('Assinaturas digitais', { categories: customCategories }),
    ).toBe('assinaturas_custom');
    // Não deve sugerir categoria removida pelo usuário
    expect(
      detectCategoryFromDescription('Cinema com amigos', { categories: customCategories }),
    ).toBeNull();
  });

  it('prioriza keywords definidas pelo usuário em CustomCategory sobre o dicionário padrão', () => {
    const customCategories: CustomCategory[] = [
      { id: 'transporte', label: 'Transporte', color: '#3b82f6' },
      { id: 'lazer', label: 'Lazer', color: '#8b5cf6' },
      {
        id: 'trabalho_reembolso',
        label: 'Reembolso Trabalho',
        color: '#0ea5e9',
        keywords: ['uber', 'café corporativo', 'almoço cliente'],
      },
      {
        id: 'assinaturas_familia',
        label: 'Família Streaming',
        color: '#ec4899',
        keywords: ['netflix'],
      },
      { id: 'outros', label: 'Outros', color: '#6b7280' },
    ];

    // Sem keywords customizadas, "Uber" -> transporte e "Netflix" -> lazer.
    // Com keywords do usuário, a regra personalizada deve prevalecer.
    expect(
      detectCategoryFromDescription('Uber corrida centro', { categories: customCategories }),
    ).toBe('trabalho_reembolso');
    expect(
      detectCategoryFromDescription('Netflix plano família', { categories: customCategories }),
    ).toBe('assinaturas_familia');
    expect(
      detectCategoryFromDescription('Cafe corporativo reuniao', { categories: customCategories }),
    ).toBe('trabalho_reembolso');
  });

  it('aprende com o histórico de transações do mesmo tipo ignorando "outros"', () => {
    const history: Transaction[] = [
      {
        id: '1',
        description: 'Padaria Estrela',
        amount: 25,
        type: 'expense',
        category: 'alimentacao',
        date: '2026-11-01',
        isFixed: false,
        isPaid: true,
      },
      {
        id: '2',
        description: 'Projeto Cliente Acme',
        amount: 3500,
        type: 'income',
        category: 'freelance',
        date: '2026-11-05',
        isFixed: false,
        isPaid: true,
      },
      {
        id: '3',
        description: 'Compra Genérica X',
        amount: 100,
        type: 'expense',
        category: 'outros',
        date: '2026-11-06',
        isFixed: false,
        isPaid: true,
      },
    ];

    expect(
      detectCategoryFromDescription('Padaria Estrela', {
        transactions: history,
        txType: 'expense',
      }),
    ).toBe('alimentacao');

    expect(
      detectCategoryFromDescription('Projeto Cliente Acme', {
        transactions: history,
        txType: 'income',
      }),
    ).toBe('freelance');

    // Não vaza categoria de receita para despesa
    expect(
      detectCategoryFromDescription('Projeto Cliente Acme', {
        transactions: history,
        txType: 'expense',
      }),
    ).toBeNull();

    // Ignora histórico marcado como "outros"
    expect(
      detectCategoryFromDescription('Compra Genérica X', {
        transactions: history,
        txType: 'expense',
      }),
    ).toBeNull();
  });
});
