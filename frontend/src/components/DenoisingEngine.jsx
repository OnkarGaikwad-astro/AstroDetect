import React, { useState } from 'react';
import axios from 'axios';
import { LineChart, Line, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Zap, CheckCircle2, AlertTriangle, Disc, Target, Layers, Thermometer, Volume2 } from 'lucide-react';

export default function DenoisingEngine({ data, inferenceResult, setInferenceResult }) {
  const [method, setMethod] = useState('wavelet');
  const [loading, setLoading] = useState(false);

  const handleProcess = async () => {
    if (!data) return alert("Please upload or fetch data first!");
    
    setLoading(true);
    const formData = new FormData();
    formData.append('file', data);
    formData.append('method', method);

    try {
      const res = await axios.post('http://localhost:8000/api/denoise', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.error) {
        alert("Error: " + res.data.error);
      } else {
        setInferenceResult(res.data);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to process data.");
    } finally {
      setLoading(false);
    }
  };

  let chartData = [];
  let foldedData = [];
  
  if (inferenceResult) {
    chartData = inferenceResult.time.map((t, i) => ({
      time: t,
      raw: inferenceResult.flux_raw[i],
      denoised: inferenceResult.flux_denoised[i]
    }));
    
    if (inferenceResult.phase_folded_time && inferenceResult.phase_folded_time.length > 0) {
      foldedData = inferenceResult.phase_folded_time.map((t, i) => ({
        phase: t,
        flux: inferenceResult.phase_folded_flux[i]
      }));
    }
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', padding: '10px', fontSize: '0.75rem' }}>
          <p className="mono" style={{ color: 'var(--text-secondary)' }}>T: {label.toFixed(4)}</p>
          <p className="mono" style={{ color: 'var(--text-secondary)' }}>RAW: {payload[0].value.toFixed(6)}</p>
          <p className="mono" style={{ color: 'var(--accent-cyan)' }}>FLX: {payload[1].value.toFixed(6)}</p>
        </div>
      );
    }
    return null;
  };
  
  const FoldedTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', padding: '10px', fontSize: '0.75rem' }}>
          <p className="mono" style={{ color: 'var(--text-secondary)' }}>PHASE: {payload[0].payload.phase.toFixed(4)}</p>
          <p className="mono" style={{ color: 'var(--accent-blue)' }}>FLUX: {payload[0].value.toFixed(6)}</p>
        </div>
      );
    }
    return null;
  };

  const getStatusBadge = (classification) => {
    switch (classification) {
      case 'exoplanet':
        return <div className="status-badge success"><Target size={12}/> CONFIRMED EXOPLANET</div>;
      case 'binary':
        return <div className="status-badge danger"><Disc size={12}/> FALSE POSITIVE: ECLIPSING BINARY</div>;
      case 'starspot':
        return <div className="status-badge danger"><Activity size={12}/> FALSE POSITIVE: STELLAR ACTIVITY</div>;
      default:
        return <div className="status-badge" style={{color: 'var(--text-secondary)'}}>NO SIGNIFICANT SIGNAL</div>;
    }
  };

  return (
    <div style={{ paddingBottom: '40px' }}>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>ANALYSIS ENGINE</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.875rem' }}>Disentangle distinct astronomical phenomena from noisy light curves.</p>

      {!data && (
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertTriangle size={16} color="var(--accent-red)" />
          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>AWAITING DATA STREAM</span>
        </div>
      )}

      {data && (
        <div className="dashboard-grid">
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Activity size={16} color="var(--accent-blue)" />
              <h3 className="metric-label" style={{ margin: 0 }}>Filter Configuration</h3>
            </div>
            <select value={method} onChange={(e) => setMethod(e.target.value)} style={{ marginBottom: '24px' }}>
              <option value="wavelet">1D Wavelet Transform</option>
              <option value="autoencoder">Deep Convolutional Autoencoder</option>
            </select>
            <button className="btn-primary" onClick={handleProcess} disabled={loading} style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
              <Zap size={16} />
              {loading ? "EXECUTING..." : "EXECUTE PIPELINE"}
            </button>
          </div>

          {inferenceResult && (
            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <CheckCircle2 size={16} color="var(--accent-blue)" />
                <h3 className="metric-label" style={{ margin: 0 }}>Phenomenon Classification</h3>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="metric-label">Confidence</div>
                  <div className="metric-value">{inferenceResult.explanation.Confidence}</div>
                  <div style={{marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '4px'}}>
                     <span className="mono" style={{fontSize: '0.7rem', color: 'var(--text-secondary)'}}>U-SHAPE: {inferenceResult.explanation['U-Shape Ratio']}</span>
                     <span className="mono" style={{fontSize: '0.7rem', color: 'var(--text-secondary)'}}>SEC ECLIPSE: {inferenceResult.explanation['Secondary Eclipse']}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  {getStatusBadge(inferenceResult.classification)}
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', maxWidth: '220px', marginTop: '12px', lineHeight: '1.5', textAlign: 'right' }}>
                    {inferenceResult.explanation.Reason}
                  </p>
                </div>
              </div>
            </div>
          )}
          {inferenceResult && inferenceResult.habitability && (
            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Thermometer size={16} color="var(--accent-red)" />
                <h3 className="metric-label" style={{ margin: 0 }}>Habitability & Climate</h3>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="metric-label">Estimated Type</div>
                  <div className="metric-value" style={{fontSize: '1rem'}}>{inferenceResult.habitability.planet_type}</div>
                  <div style={{marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '4px'}}>
                     <span className="mono" style={{fontSize: '0.7rem', color: 'var(--text-secondary)'}}>RADIUS: {inferenceResult.habitability.planet_radius_earth} R⊕</span>
                     <span className="mono" style={{fontSize: '0.7rem', color: 'var(--text-secondary)'}}>ORBIT: {inferenceResult.habitability.semi_major_axis_au} AU</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <div className={`status-badge ${inferenceResult.habitability.hab_status === 'HABITABLE ZONE' ? 'success' : 'danger'}`}>
                     {inferenceResult.habitability.hab_status}
                  </div>
                  <div style={{marginTop: '12px'}}>
                    <span className="mono" style={{fontSize: '1.25rem', color: inferenceResult.habitability.hab_status === 'HABITABLE ZONE' ? 'var(--accent-cyan)' : 'var(--accent-red)'}}>
                        {inferenceResult.habitability.eq_temp_c}°C
                    </span>
                    <br/>
                    <span className="metric-label">Eq. Temperature</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {inferenceResult && inferenceResult.sonification_audio && (
            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Volume2 size={16} color="var(--accent-cyan)" />
                <h3 className="metric-label" style={{ margin: 0 }}>Data Sonification</h3>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
                Listen to the light curve. Pitch drops proportionally with the brightness during the transit event.
              </p>
              <audio controls src={inferenceResult.sonification_audio} style={{ width: '100%', outline: 'none', height: '40px' }} />
            </div>
          )}

          {inferenceResult && (
            <div className="glass-card" style={{ marginTop: '16px', gridColumn: '1 / -1' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <CheckCircle2 size={16} color="var(--accent-green)" />
                <h3 className="metric-label" style={{ margin: 0 }}>Official Mission Report</h3>
              </div>
              <button className="btn-primary" onClick={() => {
                const report = `====================================================
ASTRODETECT V2.0.0-PRO : OFFICIAL DISCOVERY REPORT
====================================================
CLASSIFICATION: ${inferenceResult.classification.toUpperCase()}
CONFIDENCE: ${(inferenceResult.probability * 100).toFixed(2)}%

--- SIGNAL MORPHOLOGY ---
U-Shape Ratio: ${inferenceResult.explanation['U-Shape Ratio']}
Secondary Eclipse Depth: ${inferenceResult.explanation['Secondary Eclipse']}
Signal-to-Noise Ratio: ${inferenceResult.features.snr.toFixed(2)}

${inferenceResult.habitability ? `--- CLIMATE & HABITABILITY ---
Estimated Type: ${inferenceResult.habitability.planet_type}
Radius (Earth Radii): ${inferenceResult.habitability.planet_radius_earth}
Orbital Distance (AU): ${inferenceResult.habitability.semi_major_axis_au}
Equilibrium Temperature: ${inferenceResult.habitability.eq_temp_c}°C
Status: ${inferenceResult.habitability.hab_status}
` : ''}
====================================================
GENERATED BY ASTRODETECT AI
`;
                const blob = new Blob([report], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `AstroDetect_Report_${Date.now()}.txt`;
                a.click();
              }} style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', backgroundColor: 'var(--accent-blue)', color: '#fff' }}>
                DOWNLOAD MISSION REPORT
              </button>
            </div>
          )}
        </div>
      )}

      {inferenceResult && (
        <>
          <div className="glass-card" style={{ marginTop: '16px' }}>
            <h3 className="metric-label" style={{ marginBottom: '24px' }}>Signal Processing Telemetry</h3>
            <div style={{ height: '350px', width: '100%' }}>
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="time" stroke="var(--text-secondary)" tick={{fontSize: 10, fontFamily: 'Roboto Mono'}} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} stroke="var(--text-secondary)" tick={{fontSize: 10, fontFamily: 'Roboto Mono'}} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }} />
                  <Line type="step" dataKey="raw" stroke="var(--border-subtle)" dot={false} strokeWidth={1} name="Raw Signal" isAnimationActive={false} />
                  <Line type="linear" dataKey="denoised" stroke="var(--accent-cyan)" dot={false} strokeWidth={1} name="Filtered Signal" isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {foldedData.length > 0 && (
            <div className="glass-card" style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
                <Layers size={16} color="var(--accent-blue)" />
                <h3 className="metric-label" style={{ margin: 0 }}>Phase Folded Light Curve</h3>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
                The time series data folded over the detected orbital period ({inferenceResult.explanation['Estimated Period']}). Stacking the transits clearly visualizes the morphology (U-shape vs V-shape).
              </p>
              <div style={{ height: '300px', width: '100%' }}>
                <ResponsiveContainer>
                  <ScatterChart margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="2 2" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis type="number" dataKey="phase" name="Phase" domain={[0, 1]} stroke="var(--text-secondary)" tick={{fontSize: 10, fontFamily: 'Roboto Mono'}} axisLine={false} tickLine={false} />
                    <YAxis type="number" dataKey="flux" name="Flux" domain={['auto', 'auto']} stroke="var(--text-secondary)" tick={{fontSize: 10, fontFamily: 'Roboto Mono'}} axisLine={false} tickLine={false} />
                    <Tooltip content={<FoldedTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="Folded Data" data={foldedData} fill="var(--accent-blue)" s={10} isAnimationActive={false} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
