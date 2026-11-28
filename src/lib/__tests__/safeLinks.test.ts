import { describe, it, expect } from 'vitest';
import {
  isSafeRasterDataImage,
  getSafeExternalUrl,
  escapeCsvCell,
} from '../safeLinks';

describe('safeLinks & CSV helpers', () => {
  it('aceita apenas imagens raster em base64 e bloqueia SVG/HTML/XSS', () => {
    expect(isSafeRasterDataImage('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeRasterDataImage('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isSafeRasterDataImage('data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4=')).toBe(false);
    expect(isSafeRasterDataImage('data:image/png;base64,abc" onerror="alert(1)')).toBe(false);
    expect(isSafeRasterDataImage('javascript:alert(1)')).toBe(false);
  });

  it('valida URLs externas e bloqueia protocolos perigosos', () => {
    expect(getSafeExternalUrl('https://loja.exemplo.com/produto')).toBe('https://loja.exemplo.com/produto');
    expect(getSafeExternalUrl('http://localhost:3000/recibo')).toBe('http://localhost:3000/recibo');
    expect(getSafeExternalUrl('loja.exemplo.com/tv', { autoHttps: true })).toBe('https://loja.exemplo.com/tv');
    expect(getSafeExternalUrl('javascript:alert(1)', { autoHttps: true })).toBeNull();
    expect(getSafeExternalUrl('data:text/html,<script>alert(1)</script>', { autoHttps: true })).toBeNull();
    expect(getSafeExternalUrl('vbscript:msgbox(1)', { autoHttps: true })).toBeNull();
    expect(getSafeExternalUrl('nota comum sem link')).toBeNull();
  });

  it('escapa células CSV e neutraliza CSV Formula Injection', () => {
    expect(escapeCsvCell('Mercado; Central "Sul"')).toBe('"Mercado; Central ""Sul"""');
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(escapeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"');
    expect(escapeCsvCell('125,50')).toBe('"125,50"');
  });
});
