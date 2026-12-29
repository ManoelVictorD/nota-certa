import { describe, expect, it } from 'vitest';
import { EXEMPLO_COM_ERRO, EXEMPLO_VALIDO } from '../src/lib/exemplo';
import { validarXml } from '../src/lib/validator';
import { agregarResumo, totalErros } from '../src/lib/types';

// ESP-14 de 29/12/2026. Ator: quem emite NF-e e confere a pasta antes
// de emitir. Objetivo: pegar o CST ou cClassTrib errado na maquina,
// sem o XML sair dela, e exportar o resumo da varredura.
describe('caso de uso: conferir a nota antes de emitir', () => {
  it('fluxo principal: exemplo valido aprova sem erro', () => {
    const nota = validarXml(EXEMPLO_VALIDO, 'valida.xml');
    expect(nota.issues.filter((a) => a.severidade === 'erro')).toHaveLength(0);
  });

  it('fluxo alternativo: exemplo com erro aponta o campo', () => {
    const nota = validarXml(EXEMPLO_COM_ERRO, 'com-erro.xml');
    expect(totalErros(nota)).toBeGreaterThan(0);
    expect([...nota.issues, ...nota.itens.flatMap((i) => i.issues)][0].campo.length).toBeGreaterThan(0);
    const resumo = agregarResumo([nota], 0);
    expect(resumo.total_arquivos).toBe(1);
  });

  it('fluxo de excecao: arquivo que nao e nota reprova com motivo', () => {
    const nota = validarXml('<html><body>oi</body></html>', 'pagina.xml');
    expect(nota.status).toBe('Reprovada');
    expect(nota.issues.length).toBeGreaterThan(0);
  });
});

describe('adivinhacao de erro: entidade, duplicado e vazio', () => {
  it('entidade XML e recusada antes de qualquer leitura', () => {
    const nota = validarXml(
      '<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e "v">]><x>&e;</x>',
      'entidade.xml',
    );
    expect(nota.status).toBe('Reprovada');
    expect(nota.issues[0].codigo).toBe('E_ENTIDADE_XML');
  });

  it('texto vazio e lixo binario viram veredito, nunca excecao', () => {
    expect(validarXml('', 'vazio.xml').status).toBe('Reprovada');
    expect(validarXml('nao e xml', 'lixo.xml').status).toBe('Reprovada');
  });
});
