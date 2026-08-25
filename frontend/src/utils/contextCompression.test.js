import { describe, expect, it } from 'vitest';
import {
  CONTEXT_CLASSIFICATIONS,
  compressExternalContext,
  extractContextCandidates,
  normalizeCandidateText
} from './contextCompression';

describe('contextCompression', () => {
  it('выделяет непустые тезисы, снимает Markdown-маркеры и стабильно удаляет повторы', () => {
    const result = extractContextCandidates(`
      # Первый факт
      -   Второй   факт

      1. Гипотеза
      * второй факт
      > Ещё один тезис
    `);

    expect(result).toEqual([
      { id: 'candidate-1', text: 'Первый факт' },
      { id: 'candidate-2', text: 'Второй факт' },
      { id: 'candidate-3', text: 'Гипотеза' },
      { id: 'candidate-4', text: 'Ещё один тезис' }
    ]);
    expect(normalizeCandidateText('- [x]   Проверенный   тезис ')).toBe('Проверенный тезис');
  });

  it('не создаёт кандидатов для пустого ответа', () => {
    expect(extractContextCandidates(' \n\t\n ')).toEqual([]);
  });

  it('поддерживает CR-разделители, Unicode-дубликаты и сохраняет год в начале тезиса', () => {
    expect(extractContextCandidates('2026. Рынок вырос\rКафе\rCafe\u0301\rCafé\r\u200B')).toEqual([
      { id: 'candidate-1', text: '2026. Рынок вырос' },
      { id: 'candidate-2', text: 'Кафе' },
      { id: 'candidate-3', text: 'Café' }
    ]);
  });

  it('формирует точный Universal Context Markdown только из явно выбранных фактов и гипотез', () => {
    const result = compressExternalContext({
      topicId: 'niche-overview',
      topicTitle: 'Обзор ниши',
      candidates: [
        { text: 'Подтверждённый факт', classification: CONTEXT_CLASSIFICATIONS.FACT },
        { text: 'Рабочая гипотеза', classification: CONTEXT_CLASSIFICATIONS.HYPOTHESIS },
        { text: 'Сырой исключённый текст', classification: CONTEXT_CLASSIFICATIONS.EXCLUDED }
      ]
    });

    expect(result).toEqual({
      ok: true,
      filename: 'niche-overview-universal-context.md',
      markdown: `---
type: universal-context
topic_id: niche-overview
source: external-llm
---

# Обзор ниши

### Validated Facts

- Подтверждённый факт

### Hypotheses

- Рабочая гипотеза
`
    });
    expect(result.markdown).not.toContain('Сырой исключённый текст');
  });

  it('требует явной классификации каждого выделенного тезиса', () => {
    const result = compressExternalContext({
      topicId: 'niche-overview',
      topicTitle: 'Обзор ниши',
      candidates: [
        { text: 'Подтверждённый факт', classification: CONTEXT_CLASSIFICATIONS.FACT },
        { text: 'Без решения оператора' }
      ]
    });

    expect(result.ok).toBe(false);
    expect(result.error).toContain('Классифицируйте каждый тезис');
    expect(result).not.toHaveProperty('markdown');
  });

  it('допускает пустую секцию гипотез и нормализует выбранные тезисы', () => {
    const result = compressExternalContext({
      topicId: 'seo-opportunities',
      topicTitle: 'SEO-возможности',
      candidates: [
        { text: '- Факт   с пробелами', classification: CONTEXT_CLASSIFICATIONS.FACT },
        { text: 'факт с пробелами', classification: CONTEXT_CLASSIFICATIONS.FACT }
      ]
    });

    expect(result.ok).toBe(true);
    expect(result.markdown.match(/Факт с пробелами/gi)).toHaveLength(1);
    expect(result.markdown).toContain('### Hypotheses\n\n');
  });

  it('возвращает ошибку и не создаёт Markdown без подтверждённых фактов', () => {
    const result = compressExternalContext({
      topicId: 'niche-overview',
      topicTitle: 'Обзор ниши',
      candidates: [
        { text: 'Только гипотеза', classification: CONTEXT_CLASSIFICATIONS.HYPOTHESIS },
        { text: 'Исключено', classification: CONTEXT_CLASSIFICATIONS.EXCLUDED }
      ]
    });

    expect(result.ok).toBe(false);
    expect(result.error).toContain('хотя бы один подтверждённый факт');
    expect(result).not.toHaveProperty('markdown');
  });

  it('сохраняет порядок первого появления внутри секций результата', () => {
    const result = compressExternalContext({
      topicId: 'niche-overview',
      topicTitle: 'Обзор ниши',
      candidates: [
        { text: 'Факт Б', classification: CONTEXT_CLASSIFICATIONS.FACT },
        { text: 'Гипотеза Б', classification: CONTEXT_CLASSIFICATIONS.HYPOTHESIS },
        { text: 'Факт А', classification: CONTEXT_CLASSIFICATIONS.FACT },
        { text: 'Гипотеза А', classification: CONTEXT_CLASSIFICATIONS.HYPOTHESIS }
      ]
    });

    expect(result.markdown.indexOf('- Факт Б')).toBeLessThan(result.markdown.indexOf('- Факт А'));
    expect(result.markdown.indexOf('- Гипотеза Б')).toBeLessThan(result.markdown.indexOf('- Гипотеза А'));
  });
});
