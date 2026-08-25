import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import GlobalDashboard from './GlobalDashboard';

describe('GlobalDashboard', () => {
  it('renders empty state initially', () => {
    render(<GlobalDashboard projects={[]} />);
    // Initial state is empty, so we expect empty state message
    expect(screen.getByText('Нет активных проектов')).toBeInTheDocument();
    expect(screen.getByText('Создайте новый проект для начала работы и проведения SEO-аудита.')).toBeInTheDocument();
  });

  it('renders projects grid when projects are provided', () => {
    const mockProjects = [
      { id: 1, name: 'Demo SEO Project', status: 'In Progress' },
      { id: 2, name: 'Legacy Migration', status: 'Backlog' },
    ];
    render(<GlobalDashboard projects={mockProjects} />);

    // Mock projects should be displayed
    expect(screen.getByText('Demo SEO Project')).toBeInTheDocument();
    expect(screen.getByText('Legacy Migration')).toBeInTheDocument();
  });
});
