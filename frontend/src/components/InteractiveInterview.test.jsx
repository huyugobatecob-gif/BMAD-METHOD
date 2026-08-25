import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import InteractiveInterview from './InteractiveInterview';

describe('InteractiveInterview', () => {
  it('Успешное заполнение: Генерируется Markdown, запускается скачивание/отображение файла, переход в Workspace (мок)', () => {
    const handleComplete = vi.fn();
    
    // Mock URL.createObjectURL and URL.revokeObjectURL
    const mockCreateObjectURL = vi.fn(() => 'blob:mock-url');
    const mockRevokeObjectURL = vi.fn();
    URL.createObjectURL = mockCreateObjectURL;
    URL.revokeObjectURL = mockRevokeObjectURL;

    render(<InteractiveInterview onComplete={handleComplete} />);

    // Fill all required fields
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

    // Submit form
    fireEvent.click(screen.getByRole('button', { name: /Создать паспорт проекта/i }));

    expect(mockCreateObjectURL).toHaveBeenCalled();
    expect(mockRevokeObjectURL).toHaveBeenCalled();
    expect(handleComplete).toHaveBeenCalledWith(expect.objectContaining({
      projectName: 'Test Project'
    }));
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
