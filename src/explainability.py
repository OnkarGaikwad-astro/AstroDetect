import numpy as np

def explain_prediction(flux, features, prob, classification):
    confidence = float(prob) * 100
    
    explanation = {
        'Classification': classification,
        'Confidence': f"{confidence:.1f}%",
        'Estimated Period': f"{features.get('ls_best_period', 0):.2f} Days" if features.get('ls_best_period', 0) > 0 else "N/A",
        'Transit Depth': f"{features.get('transit_depth', 0)*100:.2f}%" if classification != 'starspot' else "N/A",
        'U-Shape Ratio': f"{features.get('u_shape_ratio', 0):.2f}",
        'Out-of-Transit Var': f"{features.get('out_of_transit_variance', 0):.6f}",
        'Secondary Eclipse': f"{features.get('secondary_eclipse_depth', 0)*100:.2f}%",
        'Reason': ""
    }
    
    if classification == 'exoplanet':
        explanation['Reason'] = "High SNR with strong U-shaped morphology (flat bottoms) and no significant secondary eclipse. Characteristic of a planetary transit."
    elif classification == 'binary':
        explanation['Reason'] = "Detected V-shaped transit morphology or significant secondary eclipse at half-phase, strongly indicating an eclipsing stellar companion."
    elif classification == 'starspot':
        explanation['Reason'] = "High out-of-transit variance and continuous sinusoidal modulation. Lacks distinct, sharp transits, indicating stellar activity (starspots)."
    else:
        explanation['Reason'] = "No significant periodic transit signatures found. Signal dominated by instrumental or photon noise."
        
    return explanation
