import numpy as np
import pandas as pd
import os
import joblib
from scipy.signal import lombscargle
import wave
import struct
import io
import base64
from .preprocessing import preprocess_lightcurve
from .denoising import wavelet_denoise, autoencoder_denoise
from .feature_extraction import extract_all_features
from .explainability import explain_prediction

ML_MODEL = None
MODEL_FEATURES = None
try:
    if os.path.exists('models/classifier.pkl'):
        model_data = joblib.load('models/classifier.pkl')
        ML_MODEL = model_data['model']
        MODEL_FEATURES = model_data['feature_names']
except Exception as e:
    print(f"Warning: Could not load ML model: {e}")

def generate_sonification(flux):
    sample_rate = 44100
    duration = 5.0
    n_samples = int(sample_rate * duration)
    flux_interp = np.interp(np.linspace(0, len(flux), n_samples), np.arange(len(flux)), flux)
    baseline = np.median(flux)
    rel_flux = flux_interp / baseline
    freq = 440 * (1.0 - (1.0 - rel_flux) * 20.0)
    freq = np.clip(freq, 100, 1000)
    dt = 1.0 / sample_rate
    phase = np.cumsum(freq * 2 * np.pi * dt)
    waveform = np.sin(phase)
    envelope = np.ones(n_samples)
    fade_len = int(sample_rate * 0.1)
    envelope[:fade_len] = np.linspace(0, 1, fade_len)
    envelope[-fade_len:] = np.linspace(1, 0, fade_len)
    waveform = waveform * envelope
    audio_data = np.int16(waveform * 32767)
    buf = io.BytesIO()
    with wave.open(buf, 'w') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sample_rate)
        f.writeframes(audio_data.tobytes())
    buf.seek(0)
    return "data:audio/wav;base64," + base64.b64encode(buf.read()).decode('utf-8')

def calculate_habitability(period_days, depth):
    if period_days <= 0 or depth <= 0:
        return None
    a_au = (period_days / 365.25) ** (2.0/3.0)
    r_earth = np.sqrt(abs(depth)) * 109.2
    t_eq_k = 278.0 * (a_au ** -0.5)
    t_eq_c = t_eq_k - 273.15
    if r_earth > 5.0: planet_type = "Gas Giant"
    elif r_earth > 1.5: planet_type = "Super-Earth / Mini-Neptune"
    else: planet_type = "Rocky Terrestrial"
    if t_eq_c < -50: hab_status = "FROZEN"
    elif t_eq_c > 100: hab_status = "SCORCHING"
    else: hab_status = "HABITABLE ZONE"
    return {
        "semi_major_axis_au": round(a_au, 3),
        "planet_radius_earth": round(r_earth, 2),
        "eq_temp_c": round(t_eq_c, 1),
        "planet_type": planet_type,
        "hab_status": hab_status
    }

def run_inference_pipeline(time, flux, model=None, model_type='rf', denoising_method='wavelet'):
    time_clean, flux_clean = preprocess_lightcurve(time, flux)
    if len(time_clean) == 0: return None
        
    if denoising_method == 'wavelet': flux_denoised = wavelet_denoise(flux_clean)
    elif denoising_method == 'autoencoder': flux_denoised = autoencoder_denoise(flux_clean)
    else: flux_denoised = flux_clean
        
    features = extract_all_features(time_clean, flux_denoised)
    
    classification = "noise"
    prob = 0.1
    
    if ML_MODEL is not None and MODEL_FEATURES is not None:
        feature_vector = {feat: features.get(feat, 0.0) for feat in MODEL_FEATURES}
        df_features = pd.DataFrame([feature_vector]).replace([np.inf, -np.inf], np.nan).fillna(0)
        
        pred_class = ML_MODEL.predict(df_features)[0]
        pred_probs = ML_MODEL.predict_proba(df_features)[0]
        
        class_idx = list(ML_MODEL.classes_).index(pred_class)
        classification = pred_class
        prob = pred_probs[class_idx]
    else:
        snr = features.get('snr', 0)
        u_shape = features.get('u_shape_ratio', 0)
        sec_eclipse = features.get('secondary_eclipse_depth', 0)
        variance = features.get('out_of_transit_variance', 0)
        depth = features.get('transit_depth', 0)
        
        if snr > 3.0:
            if variance > 0.00005 and u_shape < 0.2:
                classification = "starspot"
                prob = 0.85
            elif sec_eclipse > (depth * 0.2) or u_shape < 0.3:
                classification = "binary"
                prob = 0.90
            elif u_shape >= 0.3:
                classification = "exoplanet"
                prob = 0.95
        else:
            if variance > 0.0001:
                classification = "starspot"
                prob = 0.75
            
    explanation = explain_prediction(flux_denoised, features, prob, classification)
    
    # Phase Folding Logic
    period = features.get('ls_best_period', 0)
    phase_folded_time = []
    phase_folded_flux = []
    
    if period > 0 and classification in ['exoplanet', 'binary']:
        # Fold the time array over the period
        folded_time = (time_clean % period) / period
        
        # Center the transit at phase 0.5 for better visualization
        # Find the phase of the minimum flux
        min_flux_idx = np.argmin(flux_denoised)
        min_phase = folded_time[min_flux_idx]
        
        # Shift phases so minimum is at 0.5
        folded_time = (folded_time - min_phase + 0.5) % 1.0
        
        # Sort arrays by phase for clean plotting
        sort_idx = np.argsort(folded_time)
        phase_folded_time = folded_time[sort_idx].tolist()
        phase_folded_flux = flux_denoised[sort_idx].tolist()
    
    sonification_audio = ""
    habitability = None
    
    if classification in ['exoplanet', 'binary']:
        if period > 0:
            habitability = calculate_habitability(period, features.get('transit_depth', 0))
        # Play the folded curve if available for cleaner sound, otherwise raw
        audio_flux = phase_folded_flux if len(phase_folded_flux) > 0 else flux_denoised
        sonification_audio = generate_sonification(audio_flux)
    elif classification == 'starspot':
        sonification_audio = generate_sonification(flux_denoised)

    return {
        'time': time_clean,
        'flux_raw': flux_clean,
        'flux_denoised': flux_denoised,
        'features': features,
        'probability': prob,
        'classification': classification,
        'explanation': explanation,
        'phase_folded_time': phase_folded_time,
        'phase_folded_flux': phase_folded_flux,
        'habitability': habitability,
        'sonification_audio': sonification_audio
    }
