import React, { useState } from 'react';
import Papa from 'papaparse';
import { UploadCloud, FileType, CheckCircle, Database, Search } from 'lucide-react';
import axios from 'axios';

export default function DataUpload({ setData }) {
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState('IDLE');
  const [nasaTarget, setNasaTarget] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileName(file.name);
      setStatus('PROCESSING');
      
      Papa.parse(file, {
        header: true,
        complete: (results) => {
          setStatus('READY');
          setData(file); // Pass the raw file to the pipeline
        },
        error: (err) => {
          console.error(err);
          setStatus('ERROR');
        }
      });
    }
  };

  const handleNasaSearch = async () => {
    if (!nasaTarget) return;
    setLoading(true);
    setStatus('FETCHING FROM NASA MAST...');
    try {
      const res = await axios.get(`http://localhost:8000/api/fetch-nasa?target=${nasaTarget}`);
      if (res.data.error) {
        setStatus('ERROR');
        alert("NASA Fetch Error: " + res.data.error);
        setLoading(false);
        return;
      }
      
      // Convert JSON response back to a Blob CSV so the DenoisingEngine can process it as a "file"
      const csvContent = "TIME,FLUX\n" + res.data.time.map((t, i) => `${t},${res.data.flux[i]}`).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const file = new File([blob], `${nasaTarget}_MAST_Data.csv`, { type: 'text/csv' });
      
      setFileName(`${nasaTarget}_MAST_Data.csv`);
      setStatus('READY');
      setData(file);
    } catch (err) {
      console.error(err);
      setStatus('ERROR: NOT FOUND');
      alert(`Could not fetch target from NASA. Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>DATA INGESTION</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '0.875rem' }}>Upload telemetry CSVs or fetch live from NASA MAST archive.</p>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
        
        {/* Local CSV Upload */}
        <div className="glass-card" style={{ flex: '1', minWidth: '300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <FileType size={16} color="var(--accent-blue)" />
            <h3 className="metric-label" style={{ margin: 0 }}>Local Telemetry File</h3>
          </div>
          
          <label style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px dashed var(--border-subtle)',
            padding: '40px 20px',
            cursor: 'pointer',
            backgroundColor: 'rgba(255,255,255,0.02)',
            transition: 'background-color 0.2s',
            marginBottom: '16px'
          }}>
            <UploadCloud size={32} color="var(--text-secondary)" style={{ marginBottom: '12px' }} />
            <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>SELECT CSV DATASET</span>
            <input type="file" accept=".csv" onChange={handleFileUpload} style={{ display: 'none' }} />
          </label>
        </div>

        {/* Live NASA Fetch */}
        <div className="glass-card" style={{ flex: '1', minWidth: '300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Database size={16} color="var(--accent-cyan)" />
            <h3 className="metric-label" style={{ margin: 0 }}>Live NASA MAST Integration</h3>
          </div>
          
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
            Directly query the Mikulski Archive for Space Telescopes to download real Kepler or TESS light curves.
          </p>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input 
              type="text" 
              placeholder="e.g. Kepler-10, TRAPPIST-1" 
              value={nasaTarget}
              onChange={(e) => setNasaTarget(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', background: 'rgba(0,0,0,0.5)', border: '1px solid var(--border-subtle)', color: 'white', fontFamily: 'Roboto Mono', fontSize: '0.875rem' }}
            />
            <button className="btn-primary" onClick={handleNasaSearch} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Search size={14} /> FETCH
            </button>
          </div>
        </div>

      </div>

      <div className="glass-card" style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div className="metric-label">Active Data Stream</div>
          <div className="metric-value">{fileName || 'NONE SELECTED'}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="metric-label">Ingestion Status</div>
          {status === 'READY' ? (
            <div className="status-badge success"><CheckCircle size={12} /> READY FOR ANALYSIS</div>
          ) : (
            <div className="status-badge" style={{ color: 'var(--text-secondary)' }}>{status}</div>
          )}
        </div>
      </div>
    </div>
  );
}
