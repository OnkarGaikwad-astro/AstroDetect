import numpy as np
import pandas as pd
from scipy.signal import savgol_filter
from astropy.stats import sigma_clip

def remove_missing_values(time, flux):
    """Removes NaN values from time and flux arrays."""
    mask = ~np.isnan(flux) & ~np.isnan(time)
    return time[mask], flux[mask]

def normalize_flux(flux):
    """Normalizes flux using median division to zero-center."""
    median_flux = np.median(flux)
    if median_flux == 0:
        return flux
    return (flux / median_flux) - 1.0

def remove_outliers(flux, sigma=3.0):
    """Removes outliers using sigma clipping."""
    clipped_flux = sigma_clip(flux, sigma=sigma, maxiters=5)
    # Return a mask of valid points
    return ~clipped_flux.mask

def detrend_spline(time, flux, breaks=20):
    """Detrends the light curve using a median filter as a baseline for stellar variability."""
    from scipy.signal import medfilt
    # Window size should be odd, representing a timeframe longer than a typical transit
    window_size = max(3, len(flux) // breaks)
    if window_size % 2 == 0:
        window_size += 1
    trend = medfilt(flux, kernel_size=window_size)
    return flux - trend

def apply_savgol_filter(flux, window_length=15, polyorder=2):
    """Applies Savitzky-Golay filter to smooth the signal."""
    if window_length > len(flux):
        window_length = len(flux) if len(flux) % 2 != 0 else len(flux) - 1
    if window_length <= polyorder:
        return flux
    return savgol_filter(flux, window_length=window_length, polyorder=polyorder)

def preprocess_lightcurve(time, flux):
    """Applies the full preprocessing pipeline."""
    # 1. Remove missing
    time, flux = remove_missing_values(time, flux)
    if len(flux) == 0:
        return time, flux
        
    # 2. Normalize
    flux = normalize_flux(flux)
    
    # 3. Remove outliers
    valid_mask = remove_outliers(flux)
    time, flux = time[valid_mask], flux[valid_mask]
    
    # 4. Detrend
    flux = detrend_spline(time, flux)
    
    # 5. Savitzky-Golay filtering
    flux_smoothed = apply_savgol_filter(flux)
    
    return time, flux_smoothed
