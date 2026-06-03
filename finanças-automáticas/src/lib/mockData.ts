import { Transaction } from '../types';
import { getLocalISODate } from './utils';

export const generateMockTransactions = (): Transaction[] => {
  const date = getLocalISODate();
  
  return [
    {
      id: '1',
      date,
      description: 'Spotify',
      amount: 12.90,
      totalAmount: 12.90,
      currentInstallment: 1,
      totalInstallments: 1,
      category: 'lazer',
      type: 'expense',
      isFixed: true
    },
    {
      id: '2',
      date,
      description: 'Telefone',
      amount: 360.41,
      totalAmount: 4325.00,
      currentInstallment: 10,
      totalInstallments: 12,
      category: 'outros',
      type: 'expense'
    },
    {
      id: '3',
      date,
      description: 'Camisa',
      amount: 86.65,
      totalAmount: 259.96,
      currentInstallment: 2,
      totalInstallments: 3,
      category: 'outros',
      type: 'expense'
    },
    {
      id: '4',
      date,
      description: 'Game',
      amount: 39.99,
      totalAmount: 240.00,
      currentInstallment: 4,
      totalInstallments: 6,
      category: 'lazer',
      type: 'expense'
    },
    {
      id: '5',
      date,
      description: 'Gustavo',
      amount: 239.93,
      totalAmount: 1199.65,
      currentInstallment: 2,
      totalInstallments: 5,
      category: 'outros',
      type: 'expense'
    },
    {
      id: '6',
      date,
      description: 'Gustavo',
      amount: 278.04,
      totalAmount: 2780.47,
      currentInstallment: 5,
      totalInstallments: 10,
      category: 'outros',
      type: 'expense'
    },
    {
      id: '7',
      date,
      description: 'Internet/Celular',
      amount: 160.00,
      category: 'moradia',
      type: 'expense',
      isFixed: true
    },
    {
      id: '8',
      date,
      description: 'Aluguel/Energia',
      amount: 770.00,
      category: 'moradia',
      type: 'expense',
      isFixed: true
    },
    {
      id: '9',
      date,
      description: 'Celular Ana',
      amount: 41.00,
      category: 'outros',
      type: 'expense',
      isFixed: true
    }
  ];
};
