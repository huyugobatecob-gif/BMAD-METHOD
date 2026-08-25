import React, { useState } from 'react';
import './GlobalDashboard.css';

export default function GlobalDashboard({ projects = [], onNewProject }) {
  const handleNewProject = () => {
    if (onNewProject) {
      onNewProject();
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Global Dashboard</h1>
        <div className="dashboard-actions">
          <button className="btn-primary" onClick={handleNewProject}>
            + Новый проект
          </button>
        </div>
      </header>
      
      <main className="dashboard-content">
        {projects.length === 0 ? (
          <div className="empty-state card">
            <h2>Нет активных проектов</h2>
            <p>Создайте новый проект для начала работы и проведения SEO-аудита.</p>
            <button className="btn-primary" onClick={handleNewProject}>
              Новый проект
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => (
              <div key={project.id} className="project-card card">
                <h3>{project.name}</h3>
                <span className={`status-badge ${project.status.toLowerCase().replace(' ', '-')}`}>
                  {project.status}
                </span>
                <div className="project-actions">
                  <button className="btn-secondary btn-small">Открыть</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
