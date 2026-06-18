import React from 'react';
import { Terminal, Cpu, Filter, LineChart } from 'lucide-react';

export default function Overview({ setActiveTab }) {
  return (
    <div>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>SYSTEM OVERVIEW</h1>
      <h3 style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.875rem', fontWeight: 400 }}>Automated Exoplanet Detection Pipeline</h3>
      
      <div className="glass-card" style={{ marginBottom: '32px', fontSize: '0.875rem', lineHeight: '1.6', maxWidth: '800px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Terminal size={16} color="var(--accent-blue)" />
          <span className="mono" style={{ color: 'var(--accent-blue)' }}>STATUS: ONLINE</span>
        </div>
        The AstroDetect pipeline ingests raw photometric time-series data from orbital telescopes (e.g., Kepler, TESS). It applies rigorous sigma-clipping, normalization, and advanced 1D Wavelet / Deep Autoencoder denoising to isolate transit signals from stellar variability and instrumental noise. Processed data is then fed into a hybrid Neural Network / Random Forest classifier to identify exoplanetary signatures.
      </div>
      
      <div className="dashboard-grid" style={{ maxWidth: '800px' }}>
        <div className="glass-card">
          <h3 className="metric-label" style={{ marginBottom: '16px' }}>Pipeline Architecture</h3>
          <ul style={{ listStyleType: 'none', padding: 0, lineHeight: '2.5', fontSize: '0.875rem' }}>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><Database size={16} /> <strong>Ingestion:</strong> Raw photometric series</li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><Filter size={16} /> <strong>Preprocessing:</strong> Outlier clipping</li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><LineChart size={16} /> <strong>Denoising:</strong> 1D Wavelet transforms</li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><Cpu size={16} /> <strong>Classification:</strong> Hybrid ML Engine</li>
          </ul>
        </div>
        
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
          <h3 className="metric-label" style={{ marginBottom: '16px' }}>Initialization</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Ready to receive data streams. Proceed to ingestion to begin the analysis cycle.
          </p>
          <button className="btn-primary" onClick={() => setActiveTab('upload')}>
            INITIALIZE PIPELINE
          </button>
        </div>
      </div>
    </div>
  );
}

// Need to import Database in Overview since I used it
import { Database } from 'lucide-react';
