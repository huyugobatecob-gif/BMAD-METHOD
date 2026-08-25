import React, { useState, useRef, useEffect, useId } from 'react';
import PropTypes from 'prop-types';
import ContextCompressionPanel from './ContextCompressionPanel';
import './ProjectWorkspace.css';

const CONTENT_TOPICS = [
  {
    id: 'niche-overview',
    title: 'Обзор ниши',
    description: 'Ключевые факты о рынке, аудитории и конкурентах.',
    entities: [
      { id: 'niche-description', text: 'Описание ниши', matchWords: ['ниша'] },
      { id: 'competitors', text: 'Конкуренты', matchWords: ['конкурент'] },
      { id: 'audience', text: 'Целевая аудитория', matchWords: ['аудитория'] }
    ]
  },
  {
    id: 'seo-opportunities',
    title: 'SEO-возможности',
    description: 'Поисковый спрос, семантика и точки роста.',
    entities: [
      { id: 'search-demand', text: 'Поисковый спрос', matchWords: ['спрос'] },
      { id: 'semantics', text: 'Семантика', matchWords: ['семантик'] },
      { id: 'growth-points', text: 'Точки роста', matchWords: ['точки роста', 'точка роста'] }
    ]
  }
];

const createEmptyCompressionState = () => ({
  rawResponse: '',
  candidates: [],
  classifications: {},
  markdown: '',
  filename: '',
  artifactStale: false,
  error: ''
});

const ProjectWorkspaceSession = ({ activeProject, onUpdateProject }) => {
  const containerRef = useRef(null);
  const factureEditorRef = useRef(null);
  const auditTimerRef = useRef(null);
  const instanceId = useId();
  const factureEditorId = `${instanceId}-facture-editor`;
  const stageFourTitleId = `${instanceId}-stage-four-title`;
  const evidencePackTitleId = `${instanceId}-evidence-pack-title`;
  const topicListTitleId = `${instanceId}-topic-list-title`;
  
  // Initial widths in percentages
  const [copilotWidth, setCopilotWidth] = useState(25);
  const [editorWidth, setEditorWidth] = useState(50);
  
  const [isResizing, setIsResizing] = useState(false);
  const [currentResizer, setCurrentResizer] = useState(null);

  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState(null);
  const [selectedTopicId, setSelectedTopicId] = useState(null);
  const [topicDrafts, setTopicDrafts] = useState({});
  const [compressionDrafts, setCompressionDrafts] = useState({});

  const [messages, setMessages] = useState([
    { id: 1, role: 'ai', text: 'Привет! Я твой Copilot. Готов помочь с проектом. Текущий этап: Инициализация.' },
    { id: 2, role: 'user', text: 'Покажи, какие данные у нас есть.' },
    { id: 3, role: 'alert', text: 'Внимание: отсутствует описание конкурентов.' }
  ]);

  useEffect(() => () => {
    if (auditTimerRef.current) {
      clearTimeout(auditTimerRef.current);
      auditTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (selectedTopicId) {
      factureEditorRef.current?.focus();
    }
  }, [selectedTopicId]);

  const startResize = (resizer, e) => {
    setIsResizing(true);
    setCurrentResizer(resizer);
    e.preventDefault();
  };

  const widthsRef = useRef({ copilotWidth, editorWidth });
  useEffect(() => {
    widthsRef.current = { copilotWidth, editorWidth };
  }, [copilotWidth, editorWidth]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing || !containerRef.current) return;
      
      const containerRect = containerRef.current.getBoundingClientRect();
      const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
      
      const { copilotWidth: currentCopilot, editorWidth: currentEditor } = widthsRef.current;

      if (currentResizer === 'left') {
        if (newWidth > 10 && newWidth < 80 - (100 - currentCopilot - currentEditor)) {
          const diff = newWidth - currentCopilot;
          setCopilotWidth(newWidth);
          setEditorWidth(currentEditor - diff);
        }
      } else if (currentResizer === 'right') {
        const leftTotal = currentCopilot;
        const editorNewWidth = newWidth - leftTotal;
        
        if (editorNewWidth > 10 && (100 - newWidth) > 10) {
          setEditorWidth(editorNewWidth);
        }
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setCurrentResizer(null);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, currentResizer]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDraggingFiles(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDraggingFiles(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    
    const files = Array.from(e.dataTransfer.files || []);
    const validFiles = files.filter(file => file.type === 'text/csv' || file.name.endsWith('.csv'));
    
    if (validFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...validFiles]);
      console.log('Files passed to Python scripts for validation:', validFiles.map(f => f.name));
    } else if (files.length > 0) {
      console.error('Invalid file type. Only CSV files are allowed.');
    }
  };

  const runAudit = () => {
    setIsAuditing(true);
    setAuditResult(null);
    setSelectedTopicId(null);
    
    // Simulate python script run (Layer 3 Niche Audit)
    auditTimerRef.current = setTimeout(() => {
      auditTimerRef.current = null;
      setIsAuditing(false);
      setAuditResult({
        status: 'success',
        message: 'Аудит ниши успешно завершен. Результаты сохранены.',
        report: 'audit_report.md'
      });
      if (onUpdateProject && activeProject?.id) {
        onUpdateProject(activeProject.id, 'Сбор семантики');
      }
    }, 3000);
  };

  const runEEATAudit = () => {
    setIsAuditing(true);
    setAuditResult(null);
    setSelectedTopicId(null);
    
    // Simulate python script run (Layer 3 E-E-A-T Validation)
    auditTimerRef.current = setTimeout(() => {
      auditTimerRef.current = null;
      setIsAuditing(false);
      setAuditResult({
        status: 'error',
        message: 'Quality Gate Failed: Обнаружены критические проблемы E-E-A-T (отсутствует страница About, нет авторов).',
        report: 'eeat_report.md'
      });
      // Optionally notify copilot
      setMessages(prev => [...prev, {
        id: Date.now(),
        role: 'ai',
        text: 'Внимание! Обнаружены критические ошибки E-E-A-T. Процесс приостановлен (Quality Gate Failed). Решите проблемы, описанные в отчете, перед продолжением.'
      }]);
      if (onUpdateProject && activeProject?.id) {
        onUpdateProject(activeProject.id, 'Заблокирован (E-E-A-T)');
      }
    }, 3000);
  };

  const returnToAudit = () => {
    setAuditResult(null);
    setSelectedTopicId(null);
  };

  const isStageFour = auditResult?.status === 'success';
  const selectedTopic = CONTENT_TOPICS.find((topic) => topic.id === selectedTopicId) || null;
  const selectedDraft = selectedTopic ? topicDrafts[selectedTopic.id] || '' : '';
  const selectedCompression = selectedTopic
    ? compressionDrafts[selectedTopic.id] || createEmptyCompressionState()
    : null;
  const normalizedDraft = selectedDraft.toLocaleLowerCase('ru-RU');
  const evidencePack = selectedTopic
    ? selectedTopic.entities.map((entity) => ({
        ...entity,
        used: entity.matchWords.some((word) => normalizedDraft.includes(word.toLocaleLowerCase('ru-RU')))
      }))
    : [];
  const usedEvidenceCount = evidencePack.filter((entity) => entity.used).length;

  const updateSelectedDraft = (event) => {
    const nextDraft = event.target.value;
    setTopicDrafts((currentDrafts) => ({
      ...currentDrafts,
      [selectedTopic.id]: nextDraft
    }));
  };

  const updateSelectedCompression = (nextCompression) => {
    setCompressionDrafts((currentDrafts) => ({
      ...currentDrafts,
      [selectedTopic.id]: nextCompression
    }));
  };

  return (
    <div className="workspace-container" ref={containerRef}>
      <div 
        className="workspace-panel copilot-panel" 
        style={{ width: `${copilotWidth}%`, minWidth: '200px' }}
      >
        <div className="panel-header">Copilot Chat</div>
        <div className="panel-content" style={{ display: 'flex', flexDirection: 'column' }}>
          <p style={{ fontWeight: 600, marginBottom: '16px' }}>
            {activeProject?.projectName || 'Новый проект'}
          </p>
          <div className="messages-container" style={{ flex: 1, overflowY: 'auto' }}>
            {messages.map((msg) => (
              <div key={msg.id} className={`copilot-message message-${msg.role}`}>
                {msg.text}
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div 
        className="workspace-resizer" 
        onMouseDown={(e) => startResize('left', e)}
        role="separator"
        aria-orientation="vertical"
        tabIndex={0}
      ></div>
      
      <div 
        className="workspace-panel editor-panel"
        style={{ width: `${editorWidth}%`, minWidth: '200px' }}
      >
        <div className="panel-header">Главный редактор</div>
        <div 
          className={`panel-content ${isDraggingFiles ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isStageFour ? (
            <section className="stage-four-editor" aria-labelledby={stageFourTitleId}>
              <div className="stage-four-toolbar">
                <div className="stage-badge">Stage 4 · Фактура</div>
                <button type="button" className="text-button" onClick={returnToAudit}>
                  Вернуться к аудиту
                </button>
              </div>
              <div className="stage-four-sources" aria-label="Источники аудита">
                <div className="stage-four-success">
                  <p>{auditResult.message}</p>
                  <a href="#" className="report-link">Открыть {auditResult.report} в Obsidian</a>
                </div>
                <div>
                  <h3>Источники ({uploadedFiles.length})</h3>
                  <ul className="stage-four-source-list">
                    {uploadedFiles.map((file, index) => (
                      <li key={`${file.name}-${file.lastModified}-${index}`}>{file.name}</li>
                    ))}
                  </ul>
                </div>
              </div>
              {selectedTopic ? (
                <>
                  <div className="stage-four-heading">
                    <div>
                      <h2 id={stageFourTitleId}>{selectedTopic.title}</h2>
                      <p>{selectedTopic.description}</p>
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setSelectedTopicId(null)}
                    >
                      Сменить топик
                    </button>
                  </div>
                  <label className="facture-label" htmlFor={factureEditorId}>Фактура топика</label>
                  <textarea
                    ref={factureEditorRef}
                    id={factureEditorId}
                    className="facture-editor"
                    value={selectedDraft}
                    onChange={updateSelectedDraft}
                    placeholder="Соберите здесь факты, выводы и сигналы из Evidence Pack…"
                  />
                  <ContextCompressionPanel
                    topic={selectedTopic}
                    value={selectedCompression}
                    onChange={updateSelectedCompression}
                  />
                </>
              ) : (
                <div className="stage-four-empty">
                  <h2 id={stageFourTitleId}>Аудит завершён</h2>
                  <p>Выберите топик в боковой панели, чтобы начать писать фактуру.</p>
                </div>
              )}
            </section>
          ) : uploadedFiles.length === 0 ? (
            <div className="editor-placeholder">
              Awaiting Data. Начни писать контент или перетащи сюда файлы (CSV)
            </div>
          ) : (
            <div className="uploaded-files-container">
              <h4>Загруженные файлы:</h4>
              <ul>
                {uploadedFiles.map((f, i) => (
                  <li key={i}>{f.name} ({(f.size / 1024).toFixed(1)} KB)</li>
                ))}
              </ul>
              
              <div className="audit-actions">
                {!isAuditing && !auditResult && (
                  <div className="audit-buttons">
                    <button className="primary-button" onClick={runAudit}>
                      Новый сайт: Аудит ниши
                    </button>
                    <button className="secondary-button" onClick={runEEATAudit}>
                      Существующий: E-E-A-T валидация
                    </button>
                  </div>
                )}
                
                {isAuditing && (
                  <div className="audit-progress">
                    <div className="spinner"></div>
                    <span>Audit in Progress... Идет обработка файлов (Layer 3)</span>
                  </div>
                )}
                
                {auditResult && (
                  <div className={`audit-result ${auditResult.status}`}>
                    <p>{auditResult.message}</p>
                    <a href="#" className="report-link">Открыть {auditResult.report} в Obsidian</a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      
      <div 
        className="workspace-resizer" 
        onMouseDown={(e) => startResize('right', e)}
        role="separator"
        aria-orientation="vertical"
        tabIndex={0}
      ></div>
      
      <div 
        className="workspace-panel sidebar-panel"
        style={{ width: `${Math.max(0, 100 - copilotWidth - editorWidth)}%`, minWidth: '150px' }}
      >
        <div className="panel-header">Context / Task Sidebar</div>
        <div className="panel-content sidebar-content">
          {!isStageFour ? (
            <div className="sidebar-empty-state">
              <span className="sidebar-empty-kicker">Evidence Pack</span>
              <p>Панель станет доступна после успешного аудита ниши.</p>
            </div>
          ) : selectedTopic ? (
            <section aria-labelledby={evidencePackTitleId}>
              <div className="evidence-pack-heading">
                <div>
                  <span className="sidebar-eyebrow">Топик</span>
                  <h2 id={evidencePackTitleId}>Evidence Pack</h2>
                </div>
                <span className="evidence-count">
                  {usedEvidenceCount}/{evidencePack.length}
                </span>
              </div>
              <span className="evidence-progress" role="status" aria-live="polite">
                Evidence Pack: {usedEvidenceCount} из {evidencePack.length} сущностей использовано
              </span>
              <p className="evidence-topic-name">{selectedTopic.title}</p>
              <ul className="evidence-list">
                {evidencePack.map((entity) => (
                  <li key={entity.id} className={entity.used ? 'evidence-item used' : 'evidence-item'}>
                    <label>
                      <input
                        type="checkbox"
                        checked={entity.used}
                        disabled
                        readOnly
                        aria-label={`${entity.text}: ${entity.used ? 'использовано' : 'не использовано'}`}
                      />
                      <span>{entity.text}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section aria-labelledby={topicListTitleId}>
              <span className="sidebar-eyebrow">Stage 4</span>
              <h2 id={topicListTitleId} className="sidebar-title">Выберите топик</h2>
              <p className="sidebar-description">Evidence Pack будет отслеживать фактуру только выбранного топика.</p>
              <div className="topic-list">
                {CONTENT_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    className="topic-card"
                    onClick={() => setSelectedTopicId(topic.id)}
                  >
                    <span className="topic-card-title">{topic.title}</span>
                    <span className="topic-card-description">{topic.description}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

ProjectWorkspaceSession.propTypes = {
  activeProject: PropTypes.shape({
    id: PropTypes.string.isRequired,
    projectName: PropTypes.string
  }).isRequired,
  onUpdateProject: PropTypes.func
};

const ProjectWorkspace = ({ activeProject, onUpdateProject }) => {
  const projectId = activeProject?.id;

  if (typeof projectId !== 'string' || projectId.trim() === '') {
    throw new TypeError('ProjectWorkspace требует непустой строковый activeProject.id.');
  }

  return (
    <ProjectWorkspaceSession
      key={projectId}
      activeProject={activeProject}
      onUpdateProject={onUpdateProject}
    />
  );
};

ProjectWorkspace.propTypes = {
  activeProject: PropTypes.shape({
    id: PropTypes.string.isRequired,
    projectName: PropTypes.string
  }).isRequired,
  onUpdateProject: PropTypes.func
};

export default ProjectWorkspace;
