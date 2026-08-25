import React from 'react';
import PropTypes from 'prop-types';
import './PipelineTracker.css';

const PipelineTracker = ({ currentStage, stages = [] }) => {
  return (
    <div className="pipeline-tracker">
      {stages.map((stage, index) => {
        const isActive = index === currentStage;
        const isPast = index < currentStage;
        
        let stageClass = "pipeline-stage";
        if (isActive) stageClass += " active";
        if (isPast) stageClass += " past";

        return (
          <div key={stage} className="pipeline-stage-wrapper">
            <div className={stageClass}>
              <div className="stage-indicator">
                {isPast ? '✓' : index + 1}
              </div>
              <span className="stage-label">{stage}</span>
            </div>
            {index < stages.length - 1 && (
              <div className={`stage-connector ${isPast ? 'past' : ''}`}></div>
            )}
          </div>
        );
      })}
    </div>
  );
};

PipelineTracker.propTypes = {
  currentStage: PropTypes.number.isRequired,
  stages: PropTypes.arrayOf(PropTypes.string)
};

export default PipelineTracker;

PipelineTracker.propTypes = {
  currentStage: PropTypes.number.isRequired,
  stages: PropTypes.arrayOf(PropTypes.string).isRequired
};
