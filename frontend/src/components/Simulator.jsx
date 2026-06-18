import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Settings2, BarChart2, Globe } from 'lucide-react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

// 3D Scene Component
function System3D({ planetRadius, stellarRadius, period, type }) {
  const planetRef = useRef();
  const starRef = useRef();
  
  // Real parameters scaled for visualization
  const scaledStarRadius = Math.max(0.5, stellarRadius * 1.5);
  // Planet radius is in Earth Radii, Star is in Solar Radii. Make planet visible but small
  const scaledPlanetRadius = Math.max(0.1, (planetRadius / 109) * 1.5 * 10); 
  const orbitDistance = scaledStarRadius + 2.0;
  
  // Speed of orbit based on period
  const speed = 1 / Math.max(1, period);

  let starColor = "#ffffff";
  if (stellarRadius < 0.5) starColor = "#ff4444";
  else if (stellarRadius < 0.8) starColor = "#ffaa44";
  else if (stellarRadius < 1.2) starColor = "#ffffaa";
  else if (stellarRadius < 2.0) starColor = "#ffffff";
  else starColor = "#aaffff";

  let planetColor = "#3b82f6"; // earth-like
  if (planetRadius > 5.0) planetColor = "#d4a373"; // gas giant
  else if (planetRadius > 2.0) planetColor = "#44aaff"; // mini-neptune

  useFrame((state, delta) => {
    // Rotate star
    if (starRef.current) {
      starRef.current.rotation.y += delta * 0.1;
    }
    // Orbit planet
    if (planetRef.current && type !== 'starspot') {
      const angle = state.clock.elapsedTime * speed;
      planetRef.current.position.x = Math.cos(angle) * orbitDistance;
      planetRef.current.position.z = Math.sin(angle) * orbitDistance;
      planetRef.current.rotation.y += delta;
    }
    // If binary, maybe add a second star? For now, we simulate binary by just orbiting a large object
    if (planetRef.current && type === 'binary') {
        planetRef.current.scale.set(3,3,3); // make it look like a star
    } else if (planetRef.current) {
        planetRef.current.scale.set(1,1,1);
    }
  });

  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 0, 0]} intensity={2} color="#ffffff" />
      
      {/* Central Star */}
      <mesh ref={starRef}>
        <sphereGeometry args={[scaledStarRadius, 32, 32]} />
        <meshBasicMaterial color={type === 'starspot' ? "#ffcc00" : starColor} wireframe={type === 'starspot'} />
      </mesh>

      {/* Orbiting Body */}
      {type !== 'starspot' && (
        <mesh ref={planetRef} position={[orbitDistance, 0, 0]}>
          <sphereGeometry args={[scaledPlanetRadius, 32, 32]} />
          <meshStandardMaterial color={type === 'binary' ? "#ff8800" : planetColor} emissive={type === 'binary' ? "#aa4400" : "#000000"} />
        </mesh>
      )}

      {/* Orbit Path */}
      {type !== 'starspot' && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[orbitDistance - 0.02, orbitDistance + 0.02, 64]} />
          <meshBasicMaterial color="#333333" side={THREE.DoubleSide} transparent opacity={0.5} />
        </mesh>
      )}
    </>
  );
}

export default function Simulator() {
  const [params, setParams] = useState({
    planetRadius: 10.0,
    stellarRadius: 1.0,
    period: 5.0,
    noise: 0.001,
    type: 'exoplanet'
  });
  const [result, setResult] = useState(null);

  const fetchSimulation = async () => {
    try {
      const res = await axios.get(`http://localhost:8000/api/simulate?planet_radius=${params.planetRadius}&stellar_radius=${params.stellarRadius}&period=${params.period}&noise=${params.noise}&type=${params.type}`);
      setResult(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchSimulation();
    }, 300);
    return () => clearTimeout(handler);
  }, [params]);

  let chartData = [];
  if (result) {
    chartData = result.time.map((t, i) => ({
      time: t,
      flux: result.flux[i]
    }));
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', padding: '10px', fontSize: '0.75rem' }}>
          <p className="mono" style={{ color: 'var(--text-secondary)' }}>T: {label.toFixed(4)}</p>
          <p className="mono" style={{ color: 'var(--accent-blue)' }}>FLUX: {payload[0].value.toFixed(6)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>PHYSICS SIMULATOR</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.875rem' }}>Generate synthetic light curves and visualize the 3D star system.</p>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        
        {/* Parameters Column */}
        <div className="glass-card" style={{ flex: '1', minWidth: '300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
            <Settings2 size={16} color="var(--accent-blue)" />
            <h3 className="metric-label" style={{ margin: 0 }}>System Parameters</h3>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Target Phenomenon</span>
            </div>
            <select value={params.type} onChange={e => setParams({...params, type: e.target.value})}>
              <option value="exoplanet">Exoplanet Transit (U-Shape)</option>
              <option value="binary">Eclipsing Binary (V-Shape + Secondary)</option>
              <option value="starspot">Stellar Activity (Starspots)</option>
            </select>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Target Radius (R⊕)</span>
              <span className="mono">{params.planetRadius.toFixed(1)}</span>
            </div>
            <input type="range" min="0.5" max="50" step="0.5" value={params.planetRadius} onChange={e => setParams({...params, planetRadius: parseFloat(e.target.value)})} />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Stellar Radius (R☉)</span>
              <span className="mono">{params.stellarRadius.toFixed(1)}</span>
            </div>
            <input type="range" min="0.1" max="5.0" step="0.1" value={params.stellarRadius} onChange={e => setParams({...params, stellarRadius: parseFloat(e.target.value)})} />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Orbital Period (Days)</span>
              <span className="mono">{params.period.toFixed(1)}</span>
            </div>
            <input type="range" min="1.0" max="30.0" step="0.5" value={params.period} onChange={e => setParams({...params, period: parseFloat(e.target.value)})} />
          </div>

          <div style={{ marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.75rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Instrumental Noise</span>
              <span className="mono">{params.noise.toFixed(4)}</span>
            </div>
            <input type="range" min="0.0001" max="0.0100" step="0.0001" value={params.noise} onChange={e => setParams({...params, noise: parseFloat(e.target.value)})} />
          </div>
        </div>

        {/* Visualizations Column */}
        <div style={{ flex: '2', display: 'flex', flexDirection: 'column', gap: '16px', minWidth: '400px' }}>
          
          {/* 3D Canvas */}
          <div className="glass-card" style={{ height: '300px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Globe size={16} color="var(--accent-cyan)" />
              <h3 className="metric-label" style={{ margin: 0 }}>Live System Render</h3>
            </div>
            <div style={{ flex: 1, backgroundColor: '#000', borderRadius: '4px', overflow: 'hidden' }}>
              <Canvas camera={{ position: [0, 4, 8], fov: 45 }}>
                <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
                <OrbitControls enableZoom={true} enablePan={false} autoRotate={false} />
                <System3D 
                  planetRadius={params.planetRadius} 
                  stellarRadius={params.stellarRadius} 
                  period={params.period} 
                  type={params.type} 
                />
              </Canvas>
            </div>
          </div>

          {/* Telemetry Chart */}
          <div className="glass-card" style={{ height: '300px', display: 'flex', flexDirection: 'column' }}>
             <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
               <BarChart2 size={16} color="var(--accent-blue)" />
               <h3 className="metric-label" style={{ margin: 0 }}>Simulated Telemetry</h3>
             </div>
             <div style={{ flex: 1 }}>
               <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="2 2" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="time" stroke="var(--text-secondary)" tick={{fontSize: 10, fontFamily: 'Roboto Mono'}} axisLine={false} tickLine={false} />
                    <YAxis domain={['auto', 'auto']} stroke="var(--text-secondary)" tick={{fontSize: 10, fontFamily: 'Roboto Mono'}} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }} />
                    <Line type="linear" dataKey="flux" stroke="var(--accent-blue)" dot={false} strokeWidth={1} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
             </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
