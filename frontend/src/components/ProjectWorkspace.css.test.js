import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const workspaceStyles = readFileSync(resolve('src/components/ProjectWorkspace.css'), 'utf8');

describe('ProjectWorkspace responsive styles', () => {
  it('фиксирует адаптивный контракт панели при ширине до 900 px', () => {
    expect(workspaceStyles).toMatch(/@media\s*\(max-width:\s*900px\)/);
    expect(workspaceStyles).toMatch(/\.compression-heading,\s*\.compression-result-heading,\s*\.candidate-list-heading\s*{\s*flex-direction:\s*column;/);
    expect(workspaceStyles).toMatch(/\.classification-options\s*{[^}]*align-items:\s*stretch;[^}]*flex-direction:\s*column;/);
  });
});
