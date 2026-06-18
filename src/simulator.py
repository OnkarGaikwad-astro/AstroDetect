import numpy as np

def simulate_transit(time, planet_radius_earth, stellar_radius_sun, orbital_period_days, noise_level=0.001, phenomenon_type='exoplanet'):
    """
    Simulates a light curve based on the phenomenon type:
    - 'exoplanet': U-shaped transits
    - 'binary': V-shaped primary and secondary eclipses
    - 'starspot': Continuous sinusoidal variations
    """
    # Conversion factors
    r_earth = 6371 # km
    r_sun = 696340 # km
    
    r_p = planet_radius_earth * r_earth
    r_s = stellar_radius_sun * r_sun
    
    depth = (r_p / r_s) ** 2
    flux = np.ones_like(time)
    
    phase = 0.5
    transit_duration = 0.1 * orbital_period_days
    time_phase = (time % orbital_period_days) / orbital_period_days
    
    if phenomenon_type == 'starspot':
        # Starspots create large, slow sinusoidal modulations covering the whole period
        spot_amplitude = depth * 2.0
        flux -= spot_amplitude * np.sin(2 * np.pi * time / orbital_period_days) ** 2
        depth = spot_amplitude
        detectability = "N/A"
        
    elif phenomenon_type == 'binary':
        # V-shaped primary eclipse
        dist_from_primary = np.abs(time_phase - phase)
        in_primary = dist_from_primary < (transit_duration / (2 * orbital_period_days))
        
        # V-shape factor
        v_shape = 1.0 - (dist_from_primary[in_primary] / (transit_duration / (2 * orbital_period_days)))
        flux[in_primary] -= depth * v_shape
        
        # Secondary eclipse at phase 0 or 1
        secondary_phase = 0.0
        dist_from_secondary = np.abs(time_phase - secondary_phase)
        # Wrap around for phase 0/1
        dist_from_secondary = np.minimum(dist_from_secondary, 1.0 - dist_from_secondary)
        in_secondary = dist_from_secondary < (transit_duration / (2 * orbital_period_days))
        
        v_shape_sec = 1.0 - (dist_from_secondary[in_secondary] / (transit_duration / (2 * orbital_period_days)))
        flux[in_secondary] -= (depth * 0.4) * v_shape_sec # Shallower secondary
        
        detectability = "High" if depth / noise_level > 3 else ("Medium" if depth / noise_level > 1 else "Low")
        
    else:
        # Exoplanet (U-shape)
        in_transit = np.abs(time_phase - phase) < (transit_duration / (2 * orbital_period_days))
        # Slight rounding at edges (limb darkening proxy) but mostly flat
        dist = np.abs(time_phase[in_transit] - phase)
        max_dist = transit_duration / (2 * orbital_period_days)
        u_shape = 1.0 - 0.2 * (dist / max_dist)**2
        flux[in_transit] -= depth * u_shape
        
        detectability = "High" if depth / noise_level > 3 else ("Medium" if depth / noise_level > 1 else "Low")

    # Add noise
    noise = np.random.normal(0, noise_level, len(time))
    flux += noise
    
    return time, flux, depth, detectability
