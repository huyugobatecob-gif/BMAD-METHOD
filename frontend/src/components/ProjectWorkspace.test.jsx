import React from 'react';
import { act, render, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import ProjectWorkspace from './ProjectWorkspace';

describe('ProjectWorkspace', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('resizes panels when dragging resizer', () => {
    const { container } = render(<ProjectWorkspace activeProject={{ projectName: 'Test' }} />);
    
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
    const { container } = render(<ProjectWorkspace activeProject={{ projectName: 'Test' }} />);
    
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
    const { container, getByText, queryByText } = render(<ProjectWorkspace activeProject={{ projectName: 'Test' }} />);
    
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
    const { container, getByRole, getByText, queryByRole, rerender } = render(
      <ProjectWorkspace activeProject={{ id: 1, projectName: 'Test' }} />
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

    rerender(<ProjectWorkspace activeProject={{ id: 2, projectName: 'Other' }} />);
    expect(queryByRole('textbox', { name: 'Фактура топика' })).toBeNull();
    fireEvent.click(getByRole('button', { name: /SEO-возможности/ }));
    expect(getByRole('textbox', { name: 'Фактура топика' }).value).toBe('');

    fireEvent.click(getByRole('button', { name: 'Вернуться к аудиту' }));
    expect(queryByRole('heading', { name: 'Выберите топик' })).toBeNull();
    expect(queryByRole('textbox', { name: 'Фактура топика' })).toBeNull();
    expect(getByRole('button', { name: 'Новый сайт: Аудит ниши' })).toBeTruthy();
    expect(getByText(/extra\.csv/)).toBeTruthy();
  });

  it('keeps a failed E-E-A-T quality gate in the audit state', () => {
    vi.useFakeTimers();
    const { container, getByRole, getByText, queryByRole } = render(
      <ProjectWorkspace activeProject={{ id: 1, projectName: 'Test' }} />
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
  });
});
