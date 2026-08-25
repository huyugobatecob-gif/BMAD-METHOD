import React, { useId } from 'react';
import PropTypes from 'prop-types';
import {
  CONTEXT_CLASSIFICATIONS,
  compressExternalContext,
  extractContextCandidates
} from '../utils/contextCompression';

const CLASSIFICATION_OPTIONS = [
  { value: CONTEXT_CLASSIFICATIONS.FACT, label: 'Подтверждённый факт' },
  { value: CONTEXT_CLASSIFICATIONS.HYPOTHESIS, label: 'Гипотеза' },
  { value: CONTEXT_CLASSIFICATIONS.EXCLUDED, label: 'Исключить' }
];

const ContextCompressionPanel = ({ topic, value, onChange }) => {
  const instanceId = useId();
  const rawResponseId = `${instanceId}-raw-response`;
  const previewTitleId = `${instanceId}-preview-title`;

  const updateValue = (patch) => onChange({ ...value, ...patch });

  const extractCandidates = () => {
    const candidates = extractContextCandidates(value.rawResponse);
    const artifactStale = Boolean(value.markdown);

    if (candidates.length === 0) {
      updateValue({
        candidates: [],
        classifications: {},
        artifactStale,
        error: 'Вставьте непустой ответ внешней LLM, чтобы выделить тезисы.'
      });
      return;
    }

    updateValue({ candidates, classifications: {}, artifactStale, error: '' });
  };

  const classifyCandidate = (candidateId, classification) => {
    updateValue({
      classifications: {
        ...value.classifications,
        [candidateId]: classification
      },
      artifactStale: Boolean(value.markdown),
      error: ''
    });
  };

  const buildMarkdown = () => {
    const result = compressExternalContext({
      topicId: topic.id,
      topicTitle: topic.title,
      candidates: value.candidates.map((candidate) => ({
        ...candidate,
        classification: value.classifications[candidate.id]
      }))
    });

    if (!result.ok) {
      updateValue({
        artifactStale: Boolean(value.markdown),
        error: value.markdown ? `${result.error} Предыдущий Markdown сохранён.` : result.error
      });
      return;
    }

    updateValue({
      markdown: result.markdown,
      filename: result.filename,
      artifactStale: false,
      error: ''
    });
  };

  const updateRawResponse = (rawResponse) => {
    updateValue({
      rawResponse,
      candidates: [],
      classifications: {},
      artifactStale: Boolean(value.markdown),
      error: ''
    });
  };

  const downloadMarkdown = () => {
    const blobUrl = URL.createObjectURL(new Blob([value.markdown], { type: 'text/markdown;charset=utf-8' }));
    const downloadLink = document.createElement('a');
    downloadLink.href = blobUrl;
    downloadLink.download = value.filename;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    URL.revokeObjectURL(blobUrl);
  };

  return (
    <section className="context-compression" aria-label="Сжатие контекста внешней LLM">
      <div className="compression-heading">
        <div>
          <span className="compression-eyebrow">Universal Context</span>
          <h3>Сжатие ответа внешней LLM</h3>
        </div>
        <span className="operator-decision">Решение Оператора</span>
      </div>
      <p className="compression-description">
        Выделите тезисы механически, затем явно определите судьбу каждого. Система не выполняет фактчекинг.
      </p>

      <label className="compression-label" htmlFor={rawResponseId}>Сырой ответ внешней LLM</label>
      <textarea
        id={rawResponseId}
        className="compression-raw-input"
        value={value.rawResponse}
        onChange={(event) => updateRawResponse(event.target.value)}
        placeholder="Вставьте ответ Gemini или другой внешней LLM…"
      />
      <button type="button" className="secondary-button compression-extract" onClick={extractCandidates}>
        Выделить тезисы
      </button>

      {value.error && <div className="compression-warning" role="alert">{value.error}</div>}

      {value.candidates.length > 0 && (
        <div className="compression-candidates">
          <div className="candidate-list-heading">
            <h4>Тезисы ({value.candidates.length})</h4>
            <span>Статусы не назначаются автоматически</span>
          </div>
          <ol className="candidate-list">
            {value.candidates.map((candidate) => (
              <li key={candidate.id} className="candidate-card">
                <p>{candidate.text}</p>
                <fieldset>
                  <legend className="visually-hidden">Классификация: {candidate.text}</legend>
                  <div className="classification-options">
                    {CLASSIFICATION_OPTIONS.map((option) => (
                      <label key={option.value}>
                        <input
                          type="radio"
                          name={`${instanceId}-${candidate.id}`}
                          value={option.value}
                          checked={value.classifications[candidate.id] === option.value}
                          onChange={() => classifyCandidate(candidate.id, option.value)}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
          <button type="button" className="primary-button" onClick={buildMarkdown}>
            Сформировать Markdown
          </button>
        </div>
      )}

      {value.markdown && (
        <section className="compression-result" aria-labelledby={previewTitleId}>
          <div className="compression-result-heading">
            <div>
              <span className={value.artifactStale ? 'compression-stale' : 'compression-success'}>
                {value.artifactStale ? 'Предыдущая версия' : 'Готово'}
              </span>
              <h4 id={previewTitleId}>
                {value.artifactStale ? 'Сохранённый Universal Context' : 'Предпросмотр Universal Context'}
              </h4>
            </div>
            <button type="button" className="secondary-button" onClick={downloadMarkdown}>
              {value.artifactStale ? 'Скачать предыдущий Markdown' : 'Скачать Markdown'}
            </button>
          </div>
          <pre aria-label="Предпросмотр Universal Context">{value.markdown}</pre>
        </section>
      )}
    </section>
  );
};

ContextCompressionPanel.propTypes = {
  topic: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired
  }).isRequired,
  value: PropTypes.shape({
    rawResponse: PropTypes.string.isRequired,
    candidates: PropTypes.arrayOf(PropTypes.shape({
      id: PropTypes.string.isRequired,
      text: PropTypes.string.isRequired
    })).isRequired,
    classifications: PropTypes.objectOf(PropTypes.string).isRequired,
    markdown: PropTypes.string.isRequired,
    filename: PropTypes.string.isRequired,
    artifactStale: PropTypes.bool.isRequired,
    error: PropTypes.string.isRequired
  }).isRequired,
  onChange: PropTypes.func.isRequired
};

export default ContextCompressionPanel;
