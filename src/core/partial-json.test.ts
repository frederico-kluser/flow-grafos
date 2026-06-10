import { describe, expect, it } from 'vitest';
import { extractFirstJsonObject, extractMessageFromPartialJson } from './partial-json';

describe('extractMessageFromPartialJson', () => {
  it('retorna vazio antes do campo message começar', () => {
    expect(extractMessageFromPartialJson('')).toBe('');
    expect(extractMessageFromPartialJson('{"mess')).toBe('');
    expect(extractMessageFromPartialJson('{"message"')).toBe('');
    expect(extractMessageFromPartialJson('{"message": ')).toBe('');
  });

  it('extrai prefixo parcial enquanto streama', () => {
    expect(extractMessageFromPartialJson('{"message": "Olá, vamos apre')).toBe('Olá, vamos apre');
  });

  it('para no fechamento da string', () => {
    expect(
      extractMessageFromPartialJson('{"message": "Pronto.", "operations": [{"op": "add_no'),
    ).toBe('Pronto.');
  });

  it('desescapa \\n, \\" e \\uXXXX', () => {
    expect(extractMessageFromPartialJson('{"message": "linha1\\nlinha2 \\"aspas\\" \\u00e9')).toBe(
      'linha1\nlinha2 "aspas" é',
    );
  });

  it('não quebra com escape cortado no fim do buffer', () => {
    expect(extractMessageFromPartialJson('{"message": "corte\\')).toBe('corte');
    expect(extractMessageFromPartialJson('{"message": "corte\\u00')).toBe('corte');
  });

  it('acha message mesmo não sendo a primeira chave', () => {
    expect(extractMessageFromPartialJson('{"operations": [], "message": "oi')).toBe('oi');
  });
});

describe('extractFirstJsonObject', () => {
  it('extrai objeto cercado por prosa e fences', () => {
    const text = 'Aqui está:\n```json\n{"message": "oi", "operations": []}\n```\nfim';
    expect(extractFirstJsonObject(text)).toEqual({ message: 'oi', operations: [] });
  });

  it('ignora chaves dentro de strings', () => {
    const text = '{"message": "tem { e } aqui", "operations": []}';
    expect(extractFirstJsonObject(text)).toEqual({ message: 'tem { e } aqui', operations: [] });
  });

  it('retorna null sem objeto balanceado', () => {
    expect(extractFirstJsonObject('sem json')).toBeNull();
    expect(extractFirstJsonObject('{"aberto": ')).toBeNull();
  });
});
