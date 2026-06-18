import numpy as np
import pandas as pd
import os
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

from .simulator import simulate_transit
from .feature_extraction import extract_all_features

def generate_synthetic_dataset(num_samples=2000):
    """
    Synthesizes a dataset of light curves:
    - 500 Exoplanets
    - 500 Eclipsing Binaries
    - 500 Starspots
    - 500 Noise / Null
    """
    print(f"Synthesizing {num_samples} light curves for training...")
    
    samples_per_class = num_samples // 4
    phenomena = ['exoplanet', 'binary', 'starspot', 'noise']
    
    features_list = []
    labels = []
    
    time = np.linspace(0, 30, 4000)
    
    for p_type in phenomena:
        for i in range(samples_per_class):
            # Randomize parameters
            p_rad = np.random.uniform(1.0, 15.0)
            s_rad = np.random.uniform(0.5, 2.0)
            period = np.random.uniform(2.0, 15.0)
            noise_lvl = np.random.uniform(0.0005, 0.003)
            
            if p_type == 'noise':
                # Pure noise
                flux = np.ones_like(time) + np.random.normal(0, noise_lvl, len(time))
            else:
                _, flux, _, _ = simulate_transit(time, p_rad, s_rad, period, noise_lvl, phenomenon_type=p_type)
            
            # Extract features
            feats = extract_all_features(time, flux)
            features_list.append(feats)
            labels.append(p_type)
            
            if (i + 1) % 100 == 0:
                print(f"Generated {i+1}/{samples_per_class} {p_type} samples.")
                
    df = pd.DataFrame(features_list)
    df['label'] = labels
    return df

def train_and_save_model(df):
    """
    Trains a Random Forest classifier and saves it to models/classifier.pkl.
    """
    print("Training Random Forest model...")
    
    X = df.drop(columns=['label'])
    y = df['label']
    
    # Handle NaN/Inf from feature extraction edge cases
    X = X.replace([np.inf, -np.inf], np.nan).fillna(0)
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
    model.fit(X_train, y_train)
    
    y_pred = model.predict(X_test)
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))
    
    # Save the model and feature names
    os.makedirs('models', exist_ok=True)
    joblib.dump({'model': model, 'feature_names': list(X.columns)}, 'models/classifier.pkl')
    print("Model saved to models/classifier.pkl")

if __name__ == "__main__":
    df = generate_synthetic_dataset(num_samples=2000)
    train_and_save_model(df)
