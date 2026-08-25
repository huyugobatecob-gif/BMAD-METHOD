export const CONTEXT_CLASSIFICATIONS = {
  FACT: 'fact',
  HYPOTHESIS: 'hypothesis',
  EXCLUDED: 'excluded'
};

const MARKDOWN_PREFIX = /^(?:#{1,6}\s+|>\s*|[-+*]\s+(?:\[[ xX]\]\s*)?|(?:\d+|[A-Za-zА-Яа-яЁё])[.)]\s+)/;
const VALID_CLASSIFICATIONS = new Set(Object.values(CONTEXT_CLASSIFICATIONS));

export const normalizeCandidateText = (value) => {
  let normalized = String(value ?? '')
    .normalize('NFC')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  if (/^\d{4}[.)]\s+/.test(normalized)) return normalized;

  while (MARKDOWN_PREFIX.test(normalized)) {
    normalized = normalized.replace(MARKDOWN_PREFIX, '').trim();
  }

  return normalized;
};

const deduplicateTexts = (values) => {
  const seen = new Set();

  return values.filter((value) => {
    const key = value.normalize('NFC').toLocaleLowerCase('ru-RU');
    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
};

export const extractContextCandidates = (rawResponse) => {
  const normalizedLines = String(rawResponse ?? '')
    .split(/\r\n?|\n/)
    .map(normalizeCandidateText)
    .filter(Boolean);

  return deduplicateTexts(normalizedLines).map((text, index) => ({
    id: `candidate-${index + 1}`,
    text
  }));
};

const toYamlScalar = (value) => {
  const normalized = String(value ?? '').trim();
  if (/^[a-z0-9][a-z0-9-]*$/i.test(normalized)) return normalized;

  return JSON.stringify(normalized);
};

export const renderUniversalContextMarkdown = ({ topicId, topicTitle, facts, hypotheses = [] }) => {
  const factLines = facts.map((fact) => `- ${fact}`).join('\n');
  const hypothesisLines = hypotheses.map((hypothesis) => `- ${hypothesis}`).join('\n');

  return [
    '---',
    'type: universal-context',
    `topic_id: ${toYamlScalar(topicId)}`,
    'source: external-llm',
    '---',
    '',
    `# ${String(topicTitle ?? '').trim()}`,
    '',
    '### Validated Facts',
    '',
    factLines,
    '',
    '### Hypotheses',
    '',
    hypothesisLines,
    ''
  ].join('\n');
};

export const compressExternalContext = ({ topicId, topicTitle, candidates }) => {
  const normalizedCandidates = (candidates ?? []).map((candidate) => ({
    ...candidate,
    text: normalizeCandidateText(candidate.text)
  })).filter((candidate) => candidate.text);

  if (normalizedCandidates.some((candidate) => !VALID_CLASSIFICATIONS.has(candidate.classification))) {
    return {
      ok: false,
      error: 'Классифицируйте каждый тезис: факт, гипотеза или исключённый материал.'
    };
  }

  const facts = deduplicateTexts(
    normalizedCandidates
      .filter((candidate) => candidate.classification === CONTEXT_CLASSIFICATIONS.FACT)
      .map((candidate) => candidate.text)
  );

  if (facts.length === 0) {
    return {
      ok: false,
      error: 'Выберите хотя бы один подтверждённый факт.'
    };
  }

  const factKeys = new Set(facts.map((fact) => fact.toLocaleLowerCase('ru-RU')));
  const hypotheses = deduplicateTexts(
    normalizedCandidates
      .filter((candidate) => candidate.classification === CONTEXT_CLASSIFICATIONS.HYPOTHESIS)
      .map((candidate) => candidate.text)
  ).filter((hypothesis) => !factKeys.has(hypothesis.toLocaleLowerCase('ru-RU')));

  return {
    ok: true,
    markdown: renderUniversalContextMarkdown({ topicId, topicTitle, facts, hypotheses }),
    filename: `${String(topicId).trim() || 'topic'}-universal-context.md`
  };
};
