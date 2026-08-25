import React from 'react';
import { act, render, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import ProjectWorkspace from './ProjectWorkspace';

describe('ProjectWorkspace', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    ['отсутствующий', { projectName: 'Test' }],
    ['числовой', { id: 1, projectName: 'Test' }],
    ['пустой', { id: '   ', projectName: 'Test' }]
  ])('отклоняет %s ID проекта', (_label, activeProject) => {
    expect(() => render(<ProjectWorkspace activeProject={activeProject} />))
      .toThrow('ProjectWorkspace требует непустой строковый activeProject.id.');
  });

  it('resizes panels when dragging resizer', () => {
    const { container } = render(<ProjectWorkspace activeProject={{ id: 'project-resize-left', projectName: 'Test' }} />);
    
    // Find the panels and resizer
    const copilotPanel = container.querySelector('.copilot-panel');
    const editorPanel = container.querySelector('.editor-panel');
    const leftResizer = container.querySelectorAll('.workspace-resizer')[0];
    
    // Check initial styles
    expect(copilotPanel.style.width).toBe('25%');
    expect(editorPanel.style.width).toBe('50%');
    
    // Mock getBoundingClientRect to allow math to work
    const containerDiv = container.querySelector('.workspace-container');
    vi.spyOn(containerDiv, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 1000,
      right: 1000,
      top: 0,
      bottom: 500,
      height: 500,
    });

    // Simulate drag
    fireEvent.mouseDown(leftResizer, { clientX: 250 });
    // Move to 300px (30%)
    fireEvent.mouseMove(document, { clientX: 300 });
    
    // Copilot should be 30%, editor should be 45% (50 - (30 - 25))
    expect(copilotPanel.style.width).toBe('30%');
    expect(editorPanel.style.width).toBe('45%');
    
    fireEvent.mouseUp(document);
  });

  it('resizes panels when dragging right resizer', () => {
    const { container } = render(<ProjectWorkspace activeProject={{ id: 'project-resize-right', projectName: 'Test' }} />);
    
    const editorPanel = container.querySelector('.editor-panel');
    const rightResizer = container.querySelectorAll('.workspace-resizer')[1];
    
    const containerDiv = container.querySelector('.workspace-container');
    vi.spyOn(containerDiv, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 1000,
      right: 1000,
      top: 0,
      bottom: 500,
      height: 500,
    });

    // Simulate drag on right resizer (initial position is 25 + 50 = 75%)
    fireEvent.mouseDown(rightResizer, { clientX: 750 });
    // Move to 700px (70%)
    fireEvent.mouseMove(document, { clientX: 700 });
    
    // Editor should now be 45% (70 - 25)
    expect(editorPanel.style.width).toBe('45%');
    
    fireEvent.mouseUp(document);
  });

  it('handles drag and drop for CSV files', () => {
    const { container, getByText, queryByText } = render(
      <ProjectWorkspace activeProject={{ id: 'project-drop', projectName: 'Test' }} />
    );
    
    const panelContent = container.querySelector('.editor-panel .panel-content');
    
    expect(getByText(/Awaiting Data/)).toBeTruthy();
    
    fireEvent.dragOver(panelContent);
    expect(panelContent.className).toContain('dragging');
    
    fireEvent.dragLeave(panelContent);
    expect(panelContent.className).not.toContain('dragging');
    
    // Simulate drop with valid CSV
    const file = new File(['test data'], 'data.csv', { type: 'text/csv' });
    // Object.defineProperty is needed to mock file size if we want, but it defaults to length of content.
    fireEvent.drop(panelContent, {
      dataTransfer: {
        files: [file]
      }
    });
    
    expect(panelContent.className).not.toContain('dragging');
    expect(queryByText(/Awaiting Data/)).toBeNull();
    expect(getByText(/data\.csv/)).toBeTruthy();
  });

  it('opens Stage 4 after a successful audit and derives Evidence Pack from the selected topic draft', () => {
    vi.useFakeTimers();
    const onUpdateProject = vi.fn();
    const { container, getByRole, getByText, queryByRole, rerender } = render(
      <ProjectWorkspace
        activeProject={{ id: 'project-a', projectName: 'Test' }}
        onUpdateProject={onUpdateProject}
      />
    );

    const editorPanel = container.querySelector('.editor-panel .panel-content');
    const csvFile = new File(['niche data'], 'niche.csv', { type: 'text/csv' });
    fireEvent.drop(editorPanel, { dataTransfer: { files: [csvFile] } });

    expect(queryByRole('textbox', { name: 'Фактура топика' })).toBeNull();
    expect(getByText(/Evidence Pack/).closest('.sidebar-empty-state')).toBeTruthy();

    fireEvent.click(getByRole('button', { name: 'Новый сайт: Аудит ниши' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(onUpdateProject).toHaveBeenCalledWith('project-a', 'Сбор семантики');
    expect(getByText('niche.csv')).toBeTruthy();
    expect(getByText('Аудит ниши успешно завершен. Результаты сохранены.')).toBeTruthy();
    expect(getByRole('link', { name: 'Открыть audit_report.md в Obsidian' })).toBeTruthy();

    const extraCsvFile = new File(['more data'], 'extra.csv', { type: 'text/csv' });
    fireEvent.drop(editorPanel, { dataTransfer: { files: [extraCsvFile] } });
    expect(getByText('extra.csv')).toBeTruthy();

    expect(getByRole('heading', { name: 'Выберите топик' })).toBeTruthy();
    fireEvent.click(getByRole('button', { name: /Обзор ниши/ }));

    const editor = getByRole('textbox', { name: 'Фактура топика' });
    expect(document.activeElement).toBe(editor);
    const nicheCheckbox = getByRole('checkbox', { name: 'Описание ниши: не использовано' });
    const competitorsCheckbox = getByRole('checkbox', { name: 'Конкуренты: не использовано' });

    expect(nicheCheckbox.disabled).toBe(true);
    expect(nicheCheckbox.checked).toBe(false);
    expect(competitorsCheckbox.checked).toBe(false);

    fireEvent.change(editor, { target: { value: 'Эта НИША и её конкуренты' } });
    expect(getByRole('checkbox', { name: 'Описание ниши: использовано' }).checked).toBe(true);
    expect(getByRole('checkbox', { name: 'Конкуренты: использовано' }).checked).toBe(true);

    fireEvent.change(editor, { target: { value: 'Конкуренты остались' } });
    expect(getByRole('checkbox', { name: 'Описание ниши: не использовано' }).checked).toBe(false);

    fireEvent.click(getByRole('button', { name: 'Сменить топик' }));
    fireEvent.click(getByRole('button', { name: /SEO-возможности/ }));

    const seoEditor = getByRole('textbox', { name: 'Фактура топика' });
    expect(seoEditor.value).toBe('');
    expect(getByRole('checkbox', { name: 'Поисковый спрос: не использовано' }).checked).toBe(false);
    fireEvent.change(seoEditor, { target: { value: 'СЕМАНТИКА и точка роста' } });
    expect(getByRole('checkbox', { name: 'Семантика: использовано' }).checked).toBe(true);
    expect(getByRole('checkbox', { name: 'Точки роста: использовано' }).checked).toBe(true);
    expect(getByRole('status').textContent).toContain('2 из 3');

    fireEvent.click(getByRole('button', { name: 'Сменить топик' }));
    fireEvent.click(getByRole('button', { name: /Обзор ниши/ }));
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('Конкуренты остались');
    expect(getByRole('checkbox', { name: 'Конкуренты: использовано' }).checked).toBe(true);

    fireEvent.click(getByRole('button', { name: 'Сменить топик' }));
    fireEvent.click(getByRole('button', { name: /SEO-возможности/ }));
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('СЕМАНТИКА и точка роста');
    expect(getByRole('checkbox', { name: 'Семантика: использовано' }).checked).toBe(true);
    expect(getByRole('checkbox', { name: 'Точки роста: использовано' }).checked).toBe(true);

    rerender(<ProjectWorkspace activeProject={{ id: 'project-b', projectName: 'Other' }} />);
    expect(queryByRole('textbox', { name: 'Фактура топика' })).toBeNull();
    expect(queryByRole('heading', { name: 'Выберите топик' })).toBeNull();
    expect(queryByRole('button', { name: /SEO-возможности/ })).toBeNull();
    expect(getByText(/Awaiting Data/)).toBeTruthy();
    expect(queryByRole('button', { name: 'Новый сайт: Аудит ниши' })).toBeNull();
    expect(container.textContent).not.toContain('extra.csv');
  });

  it('сохраняет заполненную project-session при смене имени с неизменным ID', () => {
    vi.useFakeTimers();
    const { container, getByRole, rerender } = render(
      <ProjectWorkspace activeProject={{ id: 'stable-project-id', projectName: 'Первое имя' }} />
    );
    const editorPanel = container.querySelector('.editor-panel .panel-content');

    fireEvent.drop(editorPanel, {
      dataTransfer: { files: [new File(['niche data'], 'stable.csv', { type: 'text/csv' })] }
    });
    fireEvent.click(getByRole('button', { name: 'Новый сайт: Аудит ниши' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.click(getByRole('button', { name: /Обзор ниши/ }));
    fireEvent.change(getByRole('textbox', { name: 'Фактура топика' }), {
      target: { value: 'Сохранённая фактура' }
    });
    fireEvent.change(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }), {
      target: { value: 'Сохранённый сырой ответ' }
    });

    rerender(<ProjectWorkspace activeProject={{ id: 'stable-project-id', projectName: 'Новое имя' }} />);

    expect(container.textContent).toContain('stable.csv');
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('Сохранённая фактура');
    expect(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }).value).toBe('Сохранённый сырой ответ');
  });

  it('отменяет незавершённый аудит при смене проекта', () => {
    vi.useFakeTimers();
    const onUpdateProject = vi.fn();
    const { container, getByRole, getByText, queryByText, rerender } = render(
      <ProjectWorkspace activeProject={{ id: 'project-a', projectName: 'Одинаковое имя' }} onUpdateProject={onUpdateProject} />
    );
    const editorPanel = container.querySelector('.editor-panel .panel-content');

    fireEvent.drop(editorPanel, {
      dataTransfer: { files: [new File(['niche data'], 'niche.csv', { type: 'text/csv' })] }
    });
    fireEvent.click(getByRole('button', { name: 'Новый сайт: Аудит ниши' }));
    rerender(<ProjectWorkspace activeProject={{ id: 'project-b', projectName: 'Одинаковое имя' }} onUpdateProject={onUpdateProject} />);

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(getByText(/Awaiting Data/)).toBeTruthy();
    expect(queryByText('Аудит ниши успешно завершен. Результаты сохранены.')).toBeNull();
    expect(onUpdateProject).not.toHaveBeenCalled();
  });

  it('очищает всю project-session до показа проекта с тем же именем и топиком и не восстанавливает A', () => {
    vi.useFakeTimers();
    const sharedName = 'Одинаковое имя';
    const sharedCandidates = 'УНИКАЛЬНЫЙ-МАРКЕР-A\nКандидат проекта A';
    const { container, getByRole, getAllByRole, getByText, rerender } = render(
      <ProjectWorkspace activeProject={{ id: 'project-a', projectName: sharedName }} />
    );

    const openStageFour = (filename) => {
      const editorPanel = container.querySelector('.editor-panel .panel-content');
      fireEvent.drop(editorPanel, {
        dataTransfer: { files: [new File(['niche data'], filename, { type: 'text/csv' })] }
      });
      fireEvent.click(getByRole('button', { name: 'Новый сайт: Аудит ниши' }));
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      fireEvent.click(getByRole('button', { name: /Обзор ниши/ }));
    };

    openStageFour('a.csv');
    fireEvent.change(getByRole('textbox', { name: 'Фактура топика' }), {
      target: { value: 'Фактура проекта A: УНИКАЛЬНЫЙ-МАРКЕР-A' }
    });
    fireEvent.change(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }), {
      target: { value: sharedCandidates }
    });
    fireEvent.click(getByRole('button', { name: 'Выделить тезисы' }));
    fireEvent.click(getAllByRole('radio', { name: 'Подтверждённый факт' })[0]);
    fireEvent.click(getAllByRole('radio', { name: 'Исключить' })[1]);
    fireEvent.click(getByRole('button', { name: 'Сформировать Markdown' }));
    expect(container.querySelector('.compression-result pre').textContent).toContain('УНИКАЛЬНЫЙ-МАРКЕР-A');

    rerender(<ProjectWorkspace activeProject={{ id: 'project-b', projectName: sharedName }} />);
    expect(getByText(/Awaiting Data/)).toBeTruthy();
    expect(container.textContent).not.toContain('УНИКАЛЬНЫЙ-МАРКЕР-A');

    openStageFour('b.csv');
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('');
    expect(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }).value).toBe('');
    expect(container.querySelectorAll('.candidate-card')).toHaveLength(0);
    expect(container.querySelector('.compression-result pre')).toBeNull();
    expect(container.textContent).not.toContain('УНИКАЛЬНЫЙ-МАРКЕР-A');

    fireEvent.change(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }), {
      target: { value: sharedCandidates }
    });
    fireEvent.click(getByRole('button', { name: 'Выделить тезисы' }));
    expect(getAllByRole('radio').every((option) => option.checked === false)).toBe(true);

    rerender(<ProjectWorkspace activeProject={{ id: 'project-a', projectName: sharedName }} />);
    expect(getByText(/Awaiting Data/)).toBeTruthy();
    expect(container.querySelector('.compression-result pre')).toBeNull();
    expect(container.textContent).not.toContain('УНИКАЛЬНЫЙ-МАРКЕР-A');
  });

  it('keeps a failed E-E-A-T quality gate in the audit state', () => {
    vi.useFakeTimers();
    const { container, getByRole, getByText, queryByRole } = render(
      <ProjectWorkspace activeProject={{ id: 'project-eeat', projectName: 'Test' }} />
    );
    const editorPanel = container.querySelector('.editor-panel .panel-content');
    fireEvent.drop(editorPanel, {
      dataTransfer: { files: [new File(['site data'], 'site.csv', { type: 'text/csv' })] }
    });

    fireEvent.click(getByRole('button', { name: 'Существующий: E-E-A-T валидация' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(getByText(/Quality Gate Failed:/)).toBeTruthy();
    expect(getByRole('link', { name: 'Открыть eeat_report.md в Obsidian' })).toBeTruthy();
    expect(queryByRole('heading', { name: 'Выберите топик' })).toBeNull();
    expect(queryByRole('textbox', { name: 'Фактура топика' })).toBeNull();
    expect(queryByRole('textbox', { name: 'Сырой ответ внешней LLM' })).toBeNull();
  });

  it('сжимает внешний контекст, сохраняет успешный preview при ошибке и изолирует состояние по топику и проекту', async () => {
    vi.useFakeTimers();
    const { container, getByRole, getAllByRole, queryByLabelText, rerender } = render(
      <ProjectWorkspace activeProject={{ id: 'project-a', projectName: 'Test' }} />
    );
    const editorPanel = container.querySelector('.editor-panel .panel-content');

    expect(queryByLabelText('Сжатие контекста внешней LLM')).toBeNull();
    fireEvent.drop(editorPanel, {
      dataTransfer: { files: [new File(['niche data'], 'niche.csv', { type: 'text/csv' })] }
    });
    fireEvent.click(getByRole('button', { name: 'Новый сайт: Аудит ниши' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(queryByLabelText('Сжатие контекста внешней LLM')).toBeNull();

    fireEvent.click(getByRole('button', { name: /Обзор ниши/ }));
    const factureEditor = getByRole('textbox', { name: 'Фактура топика' });
    fireEvent.change(factureEditor, { target: { value: 'Ниша и конкуренты описаны' } });
    expect(getByRole('checkbox', { name: 'Описание ниши: использовано' }).checked).toBe(true);
    expect(getByRole('checkbox', { name: 'Конкуренты: использовано' }).checked).toBe(true);

    const rawResponse = getByRole('textbox', { name: 'Сырой ответ внешней LLM' });
    fireEvent.change(rawResponse, { target: { value: '   \n  ' } });
    fireEvent.click(getByRole('button', { name: 'Выделить тезисы' }));
    expect(getByRole('alert').textContent).toContain('непустой ответ');
    expect(container.querySelector('.compression-result pre')).toBeNull();

    fireEvent.change(rawResponse, {
      target: {
        value: '- Проверенный рыночный факт\n- Рабочая гипотеза\n- Сырой текст, который надо исключить'
      }
    });
    fireEvent.click(getByRole('button', { name: 'Выделить тезисы' }));

    const factOptions = getAllByRole('radio', { name: 'Подтверждённый факт' });
    const hypothesisOptions = getAllByRole('radio', { name: 'Гипотеза' });
    const excludedOptions = getAllByRole('radio', { name: 'Исключить' });
    expect(factOptions.every((option) => option.checked === false)).toBe(true);
    fireEvent.click(factOptions[0]);
    fireEvent.click(hypothesisOptions[1]);
    fireEvent.click(excludedOptions[2]);
    fireEvent.click(getByRole('button', { name: 'Сформировать Markdown' }));

    const preview = container.querySelector('.compression-result pre');
    const successfulMarkdown = preview.textContent;
    expect(successfulMarkdown).toContain('type: universal-context');
    expect(successfulMarkdown).toContain('topic_id: niche-overview');
    expect(successfulMarkdown).toContain('### Validated Facts\n\n- Проверенный рыночный факт');
    expect(successfulMarkdown).toContain('### Hypotheses\n\n- Рабочая гипотеза');
    expect(successfulMarkdown).not.toContain('Сырой текст, который надо исключить');

    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:universal-context');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    let clickedDownload;
    const clickDownload = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function captureDownload() {
      clickedDownload = { href: this.href, download: this.download };
    });
    fireEvent.click(getByRole('button', { name: 'Скачать Markdown' }));
    const downloadedBlob = createObjectURL.mock.calls[0][0];
    expect(downloadedBlob.type).toBe('text/markdown;charset=utf-8');
    expect(await downloadedBlob.text()).toBe(successfulMarkdown);
    expect(clickedDownload).toEqual({
      href: 'blob:universal-context',
      download: 'niche-overview-universal-context.md'
    });
    expect(clickDownload).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:universal-context');

    fireEvent.click(excludedOptions[0]);
    fireEvent.click(getByRole('button', { name: 'Сформировать Markdown' }));
    expect(getByRole('alert').textContent).toContain('хотя бы один подтверждённый факт');
    expect(container.querySelector('.compression-result pre').textContent).toBe(successfulMarkdown);
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('Ниша и конкуренты описаны');

    fireEvent.change(rawResponse, { target: { value: 'Новый факт\nНовая гипотеза' } });
    expect(container.querySelectorAll('.candidate-card')).toHaveLength(0);
    fireEvent.click(getByRole('button', { name: 'Выделить тезисы' }));
    const repeatedFactOptions = getAllByRole('radio', { name: 'Подтверждённый факт' });
    expect(repeatedFactOptions.every((option) => option.checked === false)).toBe(true);
    expect(getAllByRole('radio').every((option) => option.checked === false)).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Сформировать Markdown' }));
    expect(getByRole('alert').textContent).toContain('Классифицируйте каждый тезис');
    expect(container.querySelector('.compression-result pre').textContent).toBe(successfulMarkdown);
    expect(getByRole('button', { name: 'Скачать предыдущий Markdown' })).toBeTruthy();

    fireEvent.change(rawResponse, { target: { value: ' \n ' } });
    fireEvent.click(getByRole('button', { name: 'Выделить тезисы' }));
    expect(getByRole('alert').textContent).toContain('непустой ответ');
    expect(container.querySelector('.compression-result pre').textContent).toBe(successfulMarkdown);

    fireEvent.click(getByRole('button', { name: 'Сменить топик' }));
    fireEvent.click(getByRole('button', { name: /SEO-возможности/ }));
    expect(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }).value).toBe('');
    expect(container.querySelector('.compression-result pre')).toBeNull();

    fireEvent.click(getByRole('button', { name: 'Сменить топик' }));
    fireEvent.click(getByRole('button', { name: /Обзор ниши/ }));
    expect(getByRole('textbox', { name: 'Сырой ответ внешней LLM' }).value).toBe(' \n ');
    expect(container.querySelector('.compression-result pre').textContent).toBe(successfulMarkdown);
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('Ниша и конкуренты описаны');

    rerender(<ProjectWorkspace activeProject={{ id: 'project-b', projectName: 'Other' }} />);
    expect(queryByLabelText('Сжатие контекста внешней LLM')).toBeNull();
    expect(container.querySelector('.compression-result pre')).toBeNull();
    expect(queryByLabelText('Сырой ответ внешней LLM')).toBeNull();
    expect(container.textContent).toContain('Awaiting Data');
  });

});
