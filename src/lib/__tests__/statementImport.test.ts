import { describe, it, expect } from 'vitest';
import {
  parseCsvStatement,
  parseOfxStatement,
  parseStatementFile,
  parseStatementDate,
  parseStatementAmount,
  applyStatementMode,
  buildTransactionsFromImportRows,
  type ParsedStatementRow,
} from '../statementImport';
import type { Transaction } from '../../types';
import type { CustomCategory } from '../settings';

describe('statementImport', () => {
  describe('parseStatementDate & parseStatementAmount', () => {
    it('interpreta datas ISO, PT-BR e OFX e rejeita datas inválidas', () => {
      expect(parseStatementDate('2026-11-05')).toBe('2026-11-05');
      expect(parseStatementDate('05/11/2026')).toBe('2026-11-05');
      expect(parseStatementDate('05/11/26')).toBe('2026-11-05');
      expect(parseStatementDate('20261105120000[-3:BRT]')).toBe('2026-11-05');
      expect(parseStatementDate('31/02/2026')).toBeNull();
      expect(parseStatementDate('')).toBeNull();
    });

    it('interpreta valores monetários PT-BR, EN, negativos contábeis e sufixo D/C', () => {
      expect(parseStatementAmount('1.250,90')).toEqual({ value: 1250.9, creditDebitHint: undefined });
      expect(parseStatementAmount('-R$ 1.250,90')).toEqual({ value: -1250.9, creditDebitHint: undefined });
      expect(parseStatementAmount('1250.90')).toEqual({ value: 1250.9, creditDebitHint: undefined });
      expect(parseStatementAmount('(120,50)')).toEqual({ value: -120.5, creditDebitHint: undefined });
      expect(parseStatementAmount('49,90-')).toEqual({ value: -49.9, creditDebitHint: undefined });
      expect(parseStatementAmount('150,00 D')).toEqual({ value: -150, creditDebitHint: 'debit' });
      expect(parseStatementAmount('300,00 C')).toEqual({ value: 300, creditDebitHint: 'credit' });
      expect(parseStatementAmount('-')).toBeNull();
    });
  });

  describe('parseCsvStatement', () => {
    it('importa fatura estilo Nubank (vírgula, ISO, valores positivos = despesa, negativos = estorno/crédito)', () => {
      const nubankCsv = [
        'date,category,title,amount',
        '2026-11-03,transporte,Uber *Trip,34.90',
        '2026-11-04,servicos,Netflix.com,55.90',
        '2026-11-05,outros,Estorno Loja Exemplo,-20.00',
      ].join('\n');

      const result = parseCsvStatement(nubankCsv, { fileName: 'nubank-fatura-nov.csv' });

      expect(result.format).toBe('csv');
      expect(result.detectedDelimiter).toBe(',');
      expect(result.detectedMode).toBe('card_invoice');
      expect(result.warnings).toEqual([]);
      expect(result.rows).toHaveLength(3);

      expect(result.rows[0]).toMatchObject({
        date: '2026-11-03',
        description: 'Uber *Trip',
        amount: 34.9,
        rawAmount: 34.9,
        type: 'expense',
        category: 'transporte',
        categoryAutoDetected: true,
        selected: true,
        isDuplicate: false,
      });

      expect(result.rows[1]).toMatchObject({
        description: 'Netflix.com',
        amount: 55.9,
        type: 'expense',
        category: 'lazer',
        categoryAutoDetected: true,
      });

      expect(result.rows[2]).toMatchObject({
        description: 'Estorno Loja Exemplo',
        amount: 20,
        rawAmount: -20,
        type: 'income',
      });
    });

    it('importa extrato bancário brasileiro com ponto e vírgula, datas PT-BR e moeda 1.250,90', () => {
      const bankCsv = [
        'Data;Histórico;Valor',
        '01/11/2026;Saldo anterior;4.500,00',
        '02/11/2026;Supermercado Extra;-1.250,90',
        '05/11/2026;Salário Empresa LTDA;5.800,00',
        '06/11/2026;Farmácia Drogasil;-R$ 89,50',
        '30/11/2026;Saldo final;8.959,60',
      ].join('\r\n');

      const result = parseCsvStatement(bankCsv, { fileName: 'extrato-itau.csv' });

      expect(result.detectedDelimiter).toBe(';');
      expect(result.detectedMode).toBe('bank_statement');
      expect(result.skippedCount).toBe(2); // Saldo anterior e Saldo final
      expect(result.rows).toHaveLength(3);

      expect(result.rows[0]).toMatchObject({
        date: '2026-11-02',
        description: 'Supermercado Extra',
        amount: 1250.9,
        rawAmount: -1250.9,
        type: 'expense',
        category: 'alimentacao',
        categoryAutoDetected: true,
      });

      expect(result.rows[1]).toMatchObject({
        date: '2026-11-05',
        description: 'Salário Empresa LTDA',
        amount: 5800,
        rawAmount: 5800,
        type: 'income',
      });

      expect(result.rows[2]).toMatchObject({
        date: '2026-11-06',
        description: 'Farmácia Drogasil',
        amount: 89.5,
        rawAmount: -89.5,
        type: 'expense',
        category: 'saude',
        categoryAutoDetected: true,
      });
    });

    it('permite alternar entre modo fatura de cartão e extrato bancário via options.mode e applyStatementMode', () => {
      const csv = [
        'Data;Descrição;Valor',
        '10/11/2026;Compra Loja A;150,00',
        '11/11/2026;Crédito Pagamento;-150,00',
      ].join('\n');

      const asCard = parseCsvStatement(csv, { mode: 'card_invoice' });
      expect(asCard.detectedMode).toBe('card_invoice');
      expect(asCard.rows.map((r) => r.type)).toEqual(['expense', 'income']);

      const asBank = parseCsvStatement(csv, { mode: 'bank_statement' });
      expect(asBank.detectedMode).toBe('bank_statement');
      expect(asBank.rows.map((r) => r.type)).toEqual(['income', 'expense']);

      const switched = applyStatementMode(asCard.rows, 'bank_statement');
      expect(switched.map((r) => r.type)).toEqual(['income', 'expense']);
    });

    it('retorna aviso claro para CSV vazio ou sem colunas válidas', () => {
      const empty = parseCsvStatement('   ');
      expect(empty.rows).toEqual([]);
      expect(empty.warnings.length).toBeGreaterThan(0);

      const invalid = parseCsvStatement('ColunaA;ColunaB\nfoo;bar');
      expect(invalid.rows).toEqual([]);
      expect(invalid.warnings.length).toBeGreaterThan(0);
    });
  });

  describe('parseOfxStatement', () => {
    it('interpreta OFX SGML com tags sem fechamento, datas com fuso e valores negativos/positivos', () => {
      const sgmlOfx = `
OFXHEADER:100
DATA:OFXSGML
<OFX>
  <SIGNONMSGSRSV1>
    <SONRS>
      <FI>
        <ORG>Banco Inter
      </FI>
    </SONRS>
  </SIGNONMSGSRSV1>
  <BANKMSGSRSV1>
    <STMTTRNRS>
      <STMTRS>
        <BANKACCTFROM>
          <ACCTID>123456789
        </BANKACCTFROM>
        <BANKTRANLIST>
          <STMTTRN>
            <TRNTYPE>DEBIT
            <DTPOSTED>20261110120000[-3:BRT]
            <TRNAMT>-245.50
            <FITID>FIT001
            <MEMO>Farmácia São Paulo
          <STMTTRN>
            <TRNTYPE>CREDIT
            <DTPOSTED>20261112
            <TRNAMT>3200.00
            <FITID>FIT002
            <NAME>PIX Recebido
            <MEMO>Cliente Acme
        </BANKTRANLIST>
      </STMTRS>
    </STMTTRNRS>
  </BANKMSGSRSV1>
</OFX>`;

      const result = parseStatementFile(sgmlOfx, { fileName: 'extrato.ofx' });

      expect(result.format).toBe('ofx');
      expect(result.detectedMode).toBe('bank_statement');
      expect(result.accountHint).toBe('Banco Inter •••• 6789');
      expect(result.rows).toHaveLength(2);

      expect(result.rows[0]).toMatchObject({
        date: '2026-11-10',
        description: 'Farmácia São Paulo',
        amount: 245.5,
        rawAmount: -245.5,
        type: 'expense',
        category: 'saude',
        categoryAutoDetected: true,
        fitId: 'FIT001',
        sourceFormat: 'ofx',
      });

      expect(result.rows[1]).toMatchObject({
        date: '2026-11-12',
        description: 'PIX Recebido - Cliente Acme',
        amount: 3200,
        rawAmount: 3200,
        type: 'income',
        fitId: 'FIT002',
      });
    });

    it('interpreta OFX XML com tags fechadas, entidades XML e ignora lançamentos inválidos/zerados', () => {
      const xmlOfx = `<?xml version="1.0" encoding="UTF-8"?>
<OFX>
  <CREDITCARDMSGSRSV1>
    <CCSTMTTRNRS>
      <CCSTMTRS>
        <BANKTRANLIST>
          <STMTTRN>
            <TRNTYPE>DEBIT</TRNTYPE>
            <DTPOSTED>20261118000000</DTPOSTED>
            <TRNAMT>-89.90</TRNAMT>
            <FITID>XML01</FITID>
            <NAME>C&amp;A Modas</NAME>
          </STMTTRN>
          <STMTTRN>
            <TRNTYPE>OTHER</TRNTYPE>
            <DTPOSTED>20261119</DTPOSTED>
            <TRNAMT>0.00</TRNAMT>
            <NAME>Lançamento Zerado</NAME>
          </STMTTRN>
          <STMTTRN>
            <TRNTYPE>CREDIT</TRNTYPE>
            <DTPOSTED>20261120</DTPOSTED>
            <TRNAMT>45.00</TRNAMT>
            <FITID>XML02</FITID>
            <NAME>Estorno Cashback</NAME>
          </STMTTRN>
        </BANKTRANLIST>
      </CCSTMTRS>
    </CCSTMTTRNRS>
  </CREDITCARDMSGSRSV1>
</OFX>`;

      const result = parseOfxStatement(xmlOfx);
      expect(result.format).toBe('ofx');
      expect(result.skippedCount).toBe(1);
      expect(result.rows).toHaveLength(2);
      expect(result.rows[0]).toMatchObject({
        date: '2026-11-18',
        description: 'C&A Modas',
        amount: 89.9,
        type: 'expense',
        fitId: 'XML01',
      });
      expect(result.rows[1]).toMatchObject({
        date: '2026-11-20',
        description: 'Estorno Cashback',
        amount: 45,
        type: 'income',
      });
    });

    it('retorna aviso quando nenhum bloco <STMTTRN> existe no arquivo OFX', () => {
      const result = parseOfxStatement('<OFX><BANKMSGSRSV1></BANKMSGSRSV1></OFX>');
      expect(result.rows).toEqual([]);
      expect(result.warnings[0]).toContain('<STMTTRN>');
    });

    it('decodifica entidades XML hexadecimais (&#x...;) em descrições OFX', () => {
      const ofx = `
        <OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
          <STMTTRN>
            <TRNTYPE>DEBIT</TRNTYPE>
            <DTPOSTED>20261201</DTPOSTED>
            <TRNAMT>-64.50</TRNAMT>
            <NAME>Farm&#xE1;cia S&#xE3;o Jo&#xE3;o</NAME>
          </STMTTRN>
        </BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>
      `;
      const result = parseOfxStatement(ofx);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].description).toBe('Farmácia São João');
      expect(result.rows[0].category).toBe('saude');
    });
  });

  describe('detecção de duplicatas e categorização automática', () => {
    it('marca possíveis duplicatas contra transações existentes e desmarca seleção por padrão', () => {
      const existing: Transaction[] = [
        {
          id: 'tx-existing-1',
          description: 'Supermercado Extra',
          amount: 215.4,
          type: 'expense',
          category: 'alimentacao',
          date: '2026-11-08',
          isFixed: false,
          isPaid: true,
        },
      ];

      const csv = [
        'Data;Descrição;Valor',
        '08/11/2026;SUPERMERCADO EXTRA LJ 12;-215,40',
        '08/11/2026;Supermercado Extra;-310,00', // Valor diferente -> não duplicada
        '09/11/2026;Supermercado Extra;-215,40', // Data diferente -> não duplicada
      ].join('\n');

      const result = parseCsvStatement(csv, { existingTransactions: existing });

      expect(result.duplicateCount).toBe(1);
      expect(result.rows[0].isDuplicate).toBe(true);
      expect(result.rows[0].selected).toBe(false);
      expect(result.rows[0].duplicateReason).toContain('Supermercado Extra');

      expect(result.rows[1].isDuplicate).toBe(false);
      expect(result.rows[1].selected).toBe(true);
      expect(result.rows[2].isDuplicate).toBe(false);
      expect(result.rows[2].selected).toBe(true);
    });

    it('aplica palavras-chave de categorias personalizadas na importação', () => {
      const customCategories: CustomCategory[] = [
        { id: 'assinaturas_vip', label: 'Assinaturas VIP', color: '#6366f1', keywords: ['academia smartfit'] },
        { id: 'outros', label: 'Outros', color: '#6b7280' },
      ];

      const csv = [
        'Data;Descrição;Valor',
        '10/11/2026;Academia Smartfit Mensalidade;-119,90',
        '11/11/2026;Compra Aleatória Desconhecida;-50,00',
      ].join('\n');

      const result = parseCsvStatement(csv, { categories: customCategories });
      expect(result.rows[0].category).toBe('assinaturas_vip');
      expect(result.rows[0].categoryAutoDetected).toBe(true);
      expect(result.rows[1].category).toBe('outros');
      expect(result.rows[1].categoryAutoDetected).toBe(false);
    });
  });

  describe('buildTransactionsFromImportRows', () => {
    it('converte apenas linhas selecionadas válidas aplicando conta, grupo e status de pagamento padrão', () => {
      const rows: ParsedStatementRow[] = [
        {
          rowId: 'r1',
          date: '2026-11-10',
          description: 'Uber Viagem',
          amount: 28.456,
          rawAmount: -28.456,
          type: 'expense',
          category: 'transporte',
          categoryAutoDetected: true,
          isDuplicate: false,
          selected: true,
          sourceFormat: 'csv',
        },
        {
          rowId: 'r2',
          date: '2026-11-11',
          description: 'Duplicada ignorada',
          amount: 50,
          rawAmount: -50,
          type: 'expense',
          category: 'outros',
          categoryAutoDetected: false,
          isDuplicate: true,
          selected: false,
          sourceFormat: 'csv',
        },
        {
          rowId: 'r3',
          date: '2026-11-12',
          description: '   ',
          amount: 1200,
          rawAmount: 1200,
          type: 'income',
          category: '',
          categoryAutoDetected: false,
          isDuplicate: false,
          selected: true,
          sourceFormat: 'ofx',
        },
        {
          rowId: 'r4',
          date: '2026-11-13',
          description: 'Valor zero',
          amount: 0,
          rawAmount: 0,
          type: 'expense',
          category: 'outros',
          categoryAutoDetected: false,
          isDuplicate: false,
          selected: true,
          sourceFormat: 'csv',
        },
      ];

      const built = buildTransactionsFromImportRows(rows, {
        defaultAccount: ' Nubank ',
        defaultGroup: ' Casa ',
        defaultPaid: true,
      });

      expect(built).toHaveLength(2);
      expect(built[0]).toMatchObject({
        date: '2026-11-10',
        description: 'Uber Viagem',
        amount: 28.46,
        totalAmount: 28.46,
        currentInstallment: 1,
        totalInstallments: 1,
        type: 'expense',
        category: 'transporte',
        isFixed: false,
        isPaid: true,
        account: 'Nubank',
        group: 'Casa',
      });
      expect(built[0].id).toMatch(/^tx_/);

      expect(built[1]).toMatchObject({
        date: '2026-11-12',
        description: 'Receita importada',
        amount: 1200,
        type: 'income',
        category: 'outros',
        isPaid: true,
      });
      expect(built[1].id).not.toBe(built[0].id);
    });
  });
});
