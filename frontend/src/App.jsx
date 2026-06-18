import React, { useState } from 'react';
import { LayoutDashboard, Database, ActivitySquare, SlidersHorizontal, Orbit } from 'lucide-react';
import { motion } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';

import Overview from './components/Overview';
import DataUpload from './components/DataUpload';
import DenoisingEngine from './components/DenoisingEngine';
import Simulator from './components/Simulator';

function App() {
  const [activeTab, setActiveTab] = useState('overview');
  
  const [data, setData] = useState(null);
  const [inferenceResult, setInferenceResult] = useState(null);

  const tabs = [
    { id: 'overview', label: 'System Overview', icon: LayoutDashboard },
    { id: 'upload', label: 'Data Ingestion', icon: Database },
    { id: 'denoise', label: 'Analysis Engine', icon: ActivitySquare },
    { id: 'simulator', label: 'Physics Simulator', icon: SlidersHorizontal },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <Overview setActiveTab={setActiveTab} />;
      case 'upload': return <DataUpload data={data} setData={setData} />;
      case 'denoise': return <DenoisingEngine data={data} inferenceResult={inferenceResult} setInferenceResult={setInferenceResult} />;
      case 'simulator': return <Simulator />;
      default: return <Overview />;
    }
  };

  return (
    <>
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: -1, background: '#050505' }}>
        <Canvas>
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        </Canvas>
      </div>
      <div className="app-container">
        <div className="sidebar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px', padding: '0 8px' }}>
            <Orbit size={24} color="var(--accent-blue)" />
            <div>
              <h2 style={{ fontSize: '0.875rem', margin: 0, fontWeight: 600, letterSpacing: '0.05em' }}>ASTRODETECT</h2>
              <span className="mono" style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>V2.0.0-PRO</span>
            </div>
          </div>
          
          {tabs.map(tab => (
            <div 
              key={tab.id}
              className={`sidebar-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon size={16} />
              {tab.label}
            </div>
          ))}
        </div>
        
        <div className="main-content">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            {renderContent()}
          </motion.div>
        </div>
      </div>
    </>
  );
}

export default App;
