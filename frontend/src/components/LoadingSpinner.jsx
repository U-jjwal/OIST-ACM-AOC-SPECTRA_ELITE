import React from 'react';

const LoadingSpinner = () => {
  const steps = [
    { label: 'Parsing campaign data...', delay: 0 },
    { label: 'Running performance analysis...', delay: 1500 },
    { label: 'Generating AI insights...', delay: 3000 },
    { label: 'Building recommendations...', delay: 5000 }
  ];

  const [activeStep, setActiveStep] = React.useState(0);

  React.useEffect(() => {
    const timers = steps.map((_, i) =>
      setTimeout(() => setActiveStep(i), steps[i].delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="loading-overlay">
      <div className="spinner-container">
        <div className="spinner-ring" />
        <div className="spinner-ring" />
        <div className="spinner-ring" />
        <div className="spinner-dot" />
      </div>
      <p className="loading-text">Analyzing your campaigns...</p>
      <div className="loading-steps">
        {steps.map((step, i) => (
          <div key={i} className={`loading-step ${i < activeStep ? 'done' : i === activeStep ? 'active' : ''}`}>
            <span>{i < activeStep ? '✓' : i === activeStep ? '⟳' : '○'}</span>
            {step.label}
          </div>
        ))}
      </div>
    </div>
  );
};

export default LoadingSpinner;
