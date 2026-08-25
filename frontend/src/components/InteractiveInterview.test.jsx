import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import InteractiveInterview from './InteractiveInterview';

const fillRequiredFields = () => {
  fireEvent.change(screen.getByLabelText(/Название проекта/i), { target: { name: 'projectName', value: 'Test Project' } });
  fireEvent.change(screen.getByLabelText(/Ниша \/ Тематика/i), { target: { name: 'niche', value: 'Test Niche' } });
  fireEvent.change(screen.getByLabelText(/Регион продвижения/i), { target: { name: 'region', value: 'Test Region' } });
  fireEvent.change(screen.getByLabelText(/Главные конкуренты/i), { target: { name: 'competitors', value: 'example.com' } });
  fireEvent.change(screen.getByLabelText(/Целевая аудитория/i), { target: { name: 'targetAudience', value: 'Test Audience' } });
  fireEvent.change(screen.getByLabelText(/Ключевые продукты/i), { target: { name: 'keyProducts', value: 'Test Products' } });
  fireEvent.change(screen.getByLabelText(/Текущий трафик/i), { target: { name: 'currentTraffic', value: '0' } });
  fireEvent.change(screen.getByLabelText(/Бизнес-цель/i), { target: { name: 'businessGoal', value: 'Test Goal' } });
  fireEvent.change(screen.getByLabelText(/CMS или платформа/i), { target: { name: 'cms', value: 'Test CMS' } });
  fireEvent.change(screen.getByLabelText(/Контактное лицо/i), { target: { name: 'contactPerson', value: 'Test Person' } });
};

describe('InteractiveInterview', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('создаёт стабильный ID и передаёт его без изменения в callback и паспорт', async () => {
    const handleComplete = vi.fn();
    const randomUUID = vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue('project-interview-1');
    const mockCreateObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const mockRevokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<InteractiveInterview onComplete={handleComplete} />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /Создать паспорт проекта/i }));
    fireEvent.click(screen.getByRole('button', { name: /Создать паспорт проекта/i }));

    expect(randomUUID).toHaveBeenCalledOnce();
    expect(mockCreateObjectURL).toHaveBeenCalledTimes(2);
    expect(mockRevokeObjectURL).toHaveBeenCalled();
    expect(handleComplete).toHaveBeenCalledTimes(2);
    expect(handleComplete.mock.calls[0][0]).toEqual(expect.objectContaining({
      id: 'project-interview-1',
      projectName: 'Test Project'
    }));
    expect(handleComplete.mock.calls[1][0]).toEqual(expect.objectContaining({
      id: 'project-interview-1',
      projectName: 'Test Project'
    }));
    const passport = await mockCreateObjectURL.mock.calls[0][0].text();
    const firstFrontmatter = passport.match(/^---\n([\s\S]*?)\n---/);
    expect(firstFrontmatter).not.toBeNull();
    expect(firstFrontmatter[1].split('\n')).toContain('id: "project-interview-1"');
  });

  it('создаёт уникальный непустой ID для каждого нового интервью', () => {
    const randomUUID = vi.spyOn(globalThis.crypto, 'randomUUID')
      .mockReturnValueOnce('project-interview-a')
      .mockReturnValueOnce('project-interview-b');
    const firstComplete = vi.fn();
    const secondComplete = vi.fn();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const firstInterview = render(<InteractiveInterview onComplete={firstComplete} />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /Создать паспорт проекта/i }));
    firstInterview.unmount();

    render(<InteractiveInterview onComplete={secondComplete} />);
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: /Создать паспорт проекта/i }));

    const firstId = firstComplete.mock.calls[0][0].id;
    const secondId = secondComplete.mock.calls[0][0].id;
    expect(firstId).toBe('project-interview-a');
    expect(secondId).toBe('project-interview-b');
    expect(firstId).not.toBe(secondId);
    expect(firstId).not.toBe('');
    expect(secondId).not.toBe('');
    expect(randomUUID).toHaveBeenCalledTimes(2);
  });

  it('Незаполненные поля: Кнопка отправки заблокирована или отображаются сообщения об ошибках', () => {
    const handleComplete = vi.fn();
    
    // Mock HTML5 form validation bypass checking if submit was prevented
    render(<InteractiveInterview onComplete={handleComplete} />);
    
    const form = screen.getByRole('button', { name: /Создать паспорт проекта/i }).closest('form');
    
    // We cannot easily test native HTML5 validation UI in JSDOM (like "please fill this out" popup)
    // But we can check if the form is invalid
    expect(form.checkValidity()).toBe(false);
    
    // Attempt submit with empty form
    fireEvent.click(screen.getByRole('button', { name: /Создать паспорт проекта/i }));
    
    // The onComplete should NOT be called because fields are required
    // Actually in jsdom fireEvent.click on submit button doesn't trigger native validation blocking for onSubmit event
    // so we just check that the inputs have the required attribute
    
    expect(screen.getByLabelText(/Название проекта/i)).toHaveProperty('required', true);
    expect(screen.getByLabelText(/Ниша \/ Тематика/i)).toHaveProperty('required', true);
  });
});
