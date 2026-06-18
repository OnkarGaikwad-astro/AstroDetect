# AstroDetect AI: V2.0.0-PRO

AstroDetect is an advanced AI-enabled data analysis pipeline designed to automatically detect and disentangle exoplanet transit signals from noisy astronomical light curves. 

Built specifically to solve complex detection challenges, AstroDetect doesn't just find dips in brightness. It extracts heuristic morphological features to **disentangle true exoplanets from false positives** like eclipsing binaries and stellar activity (starspots).

## Key Features

- **Multi-Class Phenomenon Disentanglement**: Differentiates between Exoplanets (U-shaped transits), Eclipsing Binaries (V-shaped transits / secondary eclipses), and Starspots (out-of-transit variance).
- **Machine Learning Engine**: Uses a trained `RandomForestClassifier` running on extracted Fourier, Lomb-Scargle, and morphological transit features.
- **Physics Simulator**: An interactive tool to generate synthetic light curves based on actual orbital mechanics (planet radius, stellar radius, orbital period).
- **NextGen Architecture**: Built with a decoupled **FastAPI** backend and a hyper-professional, high-density **React (Vite)** frontend inspired by NASA Mission Control.

## Architecture

- `src/`: Core Python modules for the AI pipeline (Preprocessing, Denoising, Feature Extraction, Inference Engine).
- `models/`: Contains the trained `classifier.pkl` Scikit-Learn model.
- `frontend/`: The React web application providing the professional dashboard.

## Installation & Setup

1. **Clone the repository and enter the directory.**
2. **Install Backend Dependencies:**
   ```bash
   python -m venv venv
   # Windows
   .\venv\Scripts\activate
   # Mac/Linux
   source venv/bin/activate
   
   pip install -r requirements.txt
   ```
3. **Install Frontend Dependencies:**
   ```bash
   cd frontend
   npm install
   ```

## Running the Application

You need to run both the backend API and the frontend dashboard simultaneously.

**Terminal 1 (Backend API):**
```bash
# Ensure you are in the project root and your venv is active
uvicorn src.api:app --reload --port 8000
```

**Terminal 2 (Frontend Dashboard):**
```bash
cd frontend
npm run dev
```

Navigate to `http://localhost:5173` in your browser.

## Using the Dashboard

1. **System Overview:** View the architectural breakdown of the pipeline.
2. **Data Ingestion:** Upload your own CSV datasets (`TIME`, `FLUX`) or dynamically generate synthetic test data.
3. **Analysis Engine:** Run the pipeline to denoise the signal and trigger the neural classification engine. The UI will explicitly display its reasoning and classify the specific phenomenon.
4. **Physics Simulator:** Adjust orbital parameters to see how physical properties dictate light curve geometry in real-time.
