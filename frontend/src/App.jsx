import React, { useState } from 'react';
import GlobalDashboard from './components/GlobalDashboard';
import InteractiveInterview from './components/InteractiveInterview';
import ProjectWorkspace from './components/ProjectWorkspace';
import PipelineTracker from './components/PipelineTracker';

const MOCK_PROJECTS = [
  { id: '1', name: 'Demo SEO Project', status: 'Инициализация' },
  { id: '2', name: 'Legacy Migration', status: 'Backlog' },
];

function App() {
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard', 'interview', 'workspace'
  const [activeProject, setActiveProject] = useState(null);
  const [projects, setProjects] = useState(MOCK_PROJECTS);

  const updateProject = (projectId, newStatus) => {
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, status: newStatus } : p));
  };

  const handleNewProject = () => {
    setCurrentView('interview');
  };

  const handleInterviewComplete = (projectData) => {
    setActiveProject(projectData);
    setCurrentView('workspace');
  };

  const handleInterviewCancel = () => {
    setCurrentView('dashboard');
  };

  return (
    <div className="app-root">
      {currentView === 'dashboard' && (
        <GlobalDashboard projects={projects} onNewProject={handleNewProject} />
      )}
      
      {currentView === 'interview' && (
        <div style={{ padding: '40px 20px' }}>
          <InteractiveInterview 
            onComplete={handleInterviewComplete} 
            onCancel={handleInterviewCancel} 
          />
        </div>
      )}

      {currentView === 'workspace' && (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff' }}>
            <PipelineTracker 
              currentStage={0} 
              stages={["Инициализация", "Сбор данных", "Производство", "Отчетность"]} 
            />
            <button className="btn-primary" onClick={() => setCurrentView('dashboard')}>
              К дашборду
            </button>
          </div>
          <ProjectWorkspace 
            activeProject={activeProject || projects[0]} 
            onUpdateProject={updateProject} 
          />
        </div>
      )}
    </div>
  );
}

export default App;
