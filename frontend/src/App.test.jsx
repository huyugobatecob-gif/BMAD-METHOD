import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import App from './App';

// Mock components to simplify App testing
vi.mock('./components/GlobalDashboard', () => ({
  default: ({ onNewProject }) => (
    <div data-testid="dashboard">
      <button onClick={onNewProject}>New Project</button>
    </div>
  )
}));

vi.mock('./components/InteractiveInterview', () => ({
  default: ({ onComplete }) => (
    <div data-testid="interview">
      <button onClick={() => onComplete({ id: 'interview-project-id', projectName: 'Test Project' })}>Complete</button>
    </div>
  )
}));

vi.mock('./components/ProjectWorkspace', () => ({
  default: ({ activeProject }) => (
    <div data-testid="workspace-component" data-project-id={activeProject?.id}>
      {activeProject?.projectName}
    </div>
  )
}));

vi.mock('./components/PipelineTracker', () => ({
  default: ({ currentStage }) => <div data-testid="pipeline-tracker">Stage: {currentStage}</div>
}));

describe('App', () => {
  it('renders PipelineTracker and ProjectWorkspace when currentView is workspace', () => {
    render(<App />);
    
    // Initial view should be dashboard
    expect(screen.getByTestId('dashboard')).toBeInTheDocument();
    
    // Navigate to interview
    fireEvent.click(screen.getByText('New Project'));
    expect(screen.getByTestId('interview')).toBeInTheDocument();
    
    // Complete interview to navigate to workspace
    fireEvent.click(screen.getByText('Complete'));
    
    // Now workspace view should be active
    expect(screen.getByTestId('pipeline-tracker')).toBeInTheDocument();
    expect(screen.getByTestId('workspace-component')).toBeInTheDocument();
    expect(screen.getByTestId('workspace-component')).toHaveAttribute('data-project-id', 'interview-project-id');
    expect(screen.getByText('Test Project')).toBeInTheDocument();
    
    // Navigate back to dashboard
    fireEvent.click(screen.getByText('К дашборду'));
    expect(screen.getByTestId('dashboard')).toBeInTheDocument();
    expect(screen.queryByTestId('workspace-component')).not.toBeInTheDocument();
  });
});
