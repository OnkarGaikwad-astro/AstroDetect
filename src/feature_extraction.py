import numpy as np
from scipy import stats
from astropy.timeseries import LombScargle

def extract_statistical_features(flux):
    return {
        'mean': np.mean(flux),
        'std': np.std(flux),
        'variance': np.var(flux),
        'skewness': float(stats.skew(flux)),
        'kurtosis': float(stats.kurtosis(flux)),
        'min': np.min(flux),
        'max': np.max(flux),
        'median': np.median(flux),
        'iqr': np.percentile(flux, 75) - np.percentile(flux, 25)
    }

def extract_fourier_features(flux):
    fft_vals = np.abs(np.fft.rfft(flux))
    fft_freqs = np.fft.rfftfreq(len(flux))
    if len(fft_vals) > 1:
        fft_vals = fft_vals[1:]
        fft_freqs = fft_freqs[1:]
        max_power_idx = np.argmax(fft_vals)
        return {
            'fft_max_power': float(fft_vals[max_power_idx]),
            'fft_peak_freq': float(fft_freqs[max_power_idx]),
            'fft_mean_power': float(np.mean(fft_vals))
        }
    return {'fft_max_power': 0, 'fft_peak_freq': 0, 'fft_mean_power': 0}

def extract_lomb_scargle_features(time, flux, min_period=0.1, max_period=20.0):
    try:
        frequency, power = LombScargle(time, flux).autopower(minimum_frequency=1/max_period,
                                                              maximum_frequency=1/min_period)
        best_freq_idx = np.argmax(power)
        best_period = 1 / frequency[best_freq_idx]
        return {
            'ls_best_period': float(best_period),
            'ls_max_power': float(power[best_freq_idx])
        }
    except Exception:
        return {'ls_best_period': -1, 'ls_max_power': -1}

def extract_transit_features(time, flux, period=None):
    median_flux = np.median(flux)
    std_flux = np.std(flux)
    
    dip_threshold = median_flux - 2 * std_flux
    dips_mask = flux < dip_threshold
    
    if not np.any(dips_mask):
        return {
            'transit_depth': 0.0,
            'transit_duration': 0.0,
            'num_transit_events': 0,
            'snr': 0.0,
            'secondary_eclipse_depth': 0.0,
            'out_of_transit_variance': float(np.var(flux)),
            'u_shape_ratio': 0.0
        }
        
    dip_fluxes = flux[dips_mask]
    transit_depth = median_flux - np.min(dip_fluxes)
    
    transitions = np.diff(dips_mask.astype(int))
    num_transit_events = np.sum(transitions == 1)
    if dips_mask[0]: num_transit_events += 1
        
    time_res = np.median(np.diff(time)) if len(time) > 1 else 0
    total_dip_duration = np.sum(dips_mask) * time_res
    transit_duration = total_dip_duration / num_transit_events if num_transit_events > 0 else 0
    
    out_of_transit_flux = flux[~dips_mask]
    noise_level = np.std(out_of_transit_flux)
    snr = transit_depth / noise_level if noise_level > 0 else 0
    
    # Feature: Out of Transit Variance (high for starspots)
    out_of_transit_variance = np.var(out_of_transit_flux)
    
    # Feature: U-shape vs V-shape (U-shape has more flat points near the minimum)
    bottom_threshold = median_flux - (transit_depth * 0.8)
    bottom_points = np.sum(dip_fluxes < bottom_threshold)
    u_shape_ratio = bottom_points / len(dip_fluxes) if len(dip_fluxes) > 0 else 0.0
    
    # Feature: Secondary Eclipse (find dips at roughly half amplitude or half phase)
    # Simple heuristic: Look for distinct shallower dips outside primary transit
    secondary_mask = (flux < median_flux - std_flux) & (flux >= dip_threshold)
    secondary_depth = median_flux - np.min(flux[secondary_mask]) if np.any(secondary_mask) else 0.0

    return {
        'transit_depth': float(transit_depth),
        'transit_duration': float(transit_duration),
        'num_transit_events': int(num_transit_events),
        'snr': float(snr),
        'secondary_eclipse_depth': float(secondary_depth),
        'out_of_transit_variance': float(out_of_transit_variance),
        'u_shape_ratio': float(u_shape_ratio)
    }

def extract_all_features(time, flux):
    features = {}
    features.update(extract_statistical_features(flux))
    features.update(extract_fourier_features(flux))
    features.update(extract_lomb_scargle_features(time, flux))
    features.update(extract_transit_features(time, flux))
    return features
