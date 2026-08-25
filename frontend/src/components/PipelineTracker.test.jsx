import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import PipelineTracker from './PipelineTracker';

describe('PipelineTracker', () => {
  const stages = ['Stage 1', 'Stage 2', 'Stage 3'];

  it('assigns correct classes based on currentStage', () => {
    const { container } = render(<PipelineTracker currentStage={1} stages={stages} />);
    
    // Select the stage wrappers
    const stageElements = container.querySelectorAll('.pipeline-stage');
    
    // Stage 1 (index 0) should be past
    expect(stageElements[0].className).toContain('past');
    expect(stageElements[0].className).not.toContain('active');

    // Stage 2 (index 1) should be active
    expect(stageElements[1].className).toContain('active');
    expect(stageElements[1].className).not.toContain('past');

    // Stage 3 (index 2) should be neither
    expect(stageElements[2].className).not.toContain('active');
    expect(stageElements[2].className).not.toContain('past');
  });

  it('renders checkmarks for past stages', () => {
    const { container } = render(<PipelineTracker currentStage={1} stages={stages} />);
    
    const indicators = container.querySelectorAll('.stage-indicator');
    
    // Stage 1 is past, should have checkmark
    expect(indicators[0].textContent).toBe('✓');
    
    // Stage 2 is active, should have number 2
    expect(indicators[1].textContent).toBe('2');
    
    // Stage 3 is future, should have number 3
    expect(indicators[2].textContent).toBe('3');
  });
});
