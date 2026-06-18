from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import numpy as np
import io
import lightkurve as lk

from .inference import run_inference_pipeline
from .simulator import simulate_transit

app = FastAPI(title="AstroDetect AI API", version="2.0.0-PRO")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to AstroDetect AI API"}

@app.post("/api/denoise")
async def denoise(file: UploadFile = File(...), method: str = Form("wavelet")):
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
        if 'TIME' not in df.columns or 'FLUX' not in df.columns:
            return {"error": "CSV must contain 'TIME' and 'FLUX' columns."}
        
        # Handle NaNs from CSV
        df = df.dropna(subset=['TIME', 'FLUX'])
        
        time_arr = df['TIME'].values
        flux_arr = df['FLUX'].values
        
        result = run_inference_pipeline(time_arr, flux_arr, model=None, model_type='rf', denoising_method=method)
        if not result:
            return {"error": "Pipeline failed or data is invalid."}
            
        return {
            "time": result['time'].tolist(),
            "flux_raw": result['flux_raw'].tolist(),
            "flux_denoised": result['flux_denoised'].tolist(),
            "features": result['features'],
            "probability": float(result['probability']),
            "classification": result['classification'],
            "explanation": result['explanation'],
            "phase_folded_time": result.get('phase_folded_time', []),
            "phase_folded_flux": result.get('phase_folded_flux', [])
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/simulate")
def simulate(planet_radius: float = 5.0, stellar_radius: float = 1.0, period: float = 8.0, noise: float = 0.001, type: str = 'exoplanet'):
    time_sim = np.linspace(0, 30, 4000)
    t_s, f_s, depth, det = simulate_transit(time_sim, planet_radius, stellar_radius, period, noise, phenomenon_type=type)
    
    return {
        "time": t_s.tolist(),
        "flux": f_s.tolist(),
        "depth": float(depth),
        "detectability": det
    }

@app.get("/api/fetch-nasa")
def fetch_nasa(target: str):
    try:
        # Search for light curves in MAST
        search_result = lk.search_lightcurve(target)
            
        if len(search_result) == 0:
            raise HTTPException(status_code=404, detail="No light curves found for target.")
            
        # Download the first result
        lc = search_result[0].download()
        lc = lc.remove_nans().normalize()
        
        # Extract time and flux
        time = lc.time.value.tolist()
        flux = lc.flux.value.tolist()
        
        return {
            "time": time,
            "flux": flux,
            "mission": lc.meta.get('MISSION', 'Unknown')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
