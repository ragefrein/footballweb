# ⚽ Premium Football Predictor Dashboard

<div align="center">
  
  ![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20REST%20API-6B46C1?style=for-the-badge)
  ![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)
  ![Django REST Framework](https://img.shields.io/badge/Django_REST-Framework-092E20?style=for-the-badge&logo=django&logoColor=white)
  ![Next.js 15](https://img.shields.io/badge/Next.js-15%20(SPA)-000000?style=for-the-badge&logo=next.js&logoColor=white)
  
  <p align="center">
    A state-of-the-art <b>Football Analytics & Predictive Ecosystem</b>. Features a gorgeous high-fidelity <b>Next.js 15 Dashboard</b> running on a robust, heavily optimized <b>Django REST Framework</b> backend with a cutting-edge <b>Hybrid AI & Statistical Prediction Engine</b>.
  </p>

  [✨ Architecture](#-system-architecture) • [🤖 ML Pipeline](#-prediction-engine-mechanics) • [📂 Project Structure](#-directory-structure) • [📡 API Reference](#-rest-api-documentation) • [🚀 Setup Guide](#-installation--local-setup)
</div>

---

## 🗺️ System Architecture

Our architecture separates concerns into a blazing-fast user interface, a highly cached Django API layer, and an isolated, math-heavy Machine Learning training & inference system.

```mermaid
graph TD
    %% Next.js Frontend
    subgraph Frontend [Next.js 15 SPA]
        UI[Interactive UI & Standings]
        CTX[FootballDataContext]
        API_C[Client API Service]
    end

    %% Django Backend
    subgraph Backend [Django REST Framework]
        DRF[REST Endpoints /views.py/]
        SVC[Understat Service /understat_service.py/]
        CACHE[Django LocMem Cache 5 mins]
        DB[(Local SQLite DB)]
    end

    %% ML & Math Engine
    subgraph ML_Engine [Hybrid AI Prediction Engine]
        PRED[Match Predictor /ml_service.py/]
        LGBM[Calibrated LightGBM Classifier]
        TCN[1D Dilated Residual TCN Model]
        POIS[Dixon-Coles Poisson Model]
        KL[KL-Divergence Blended Layer]
        MC[Monte Carlo 10,000 Simulation]
    end

    %% External & Storage
    EXT[Understat API]
    FILE_S[[Trained Weights .pkl / .pth]]

    %% Connections
    UI <--> CTX
    CTX <--> API_C
    API_C <-->|HTTP JSON REST| DRF
    DRF <--> SVC
    DRF <--> PRED
    SVC <--> CACHE
    SVC <--> DB
    SVC <-->|Fetch raw matches| EXT
    PRED <-->|Read weights| FILE_S
    PRED --> LGBM & TCN & POIS
    LGBM & TCN --> KL
    POIS --> KL
    KL --> MC
    MC -->|JSON Outcome Stats| DRF
```

---

## 🤖 Prediction Engine Mechanics

The match prediction engine utilizes a mathematically rigorous hybrid design. It combines advanced machine learning algorithms with time-tested sports statistical frameworks to ensure robust outputs.

```
       [ Input Fixture ] ──► (Manchester City vs Arsenal)
               │
               ├──► Tabular Feature Builder (28 features) ──► Calibrated LightGBM ──┐
               │                                                                    ├─► [ML Ensemble] ─┐
               ├──► Sequence Builder (10x10 History)     ──► 1D Dilated Res-TCN ────┘                  │
               │                                                                                       ▼
               └──► Adjusted Expected Goals (xG) ────────► Dixon-Coles Poisson ────────► [KL Blended Layer]
                                                                                               │
                                                                                               ▼
                                                                                     [10,000 Monte Carlo]
                                                                                               │
                                                                                               ▼
                                                                                     🎯 Blended Probabilities
                                                                                     🔢 Top 5 Likely Scores
```

### 📈 Phase A: Feature Engineering & Ratings
1. **Adaptive ELO Rating (Margin of Victory Aware)**:
   Teams gain or lose points based on expectation. We implement a dynamically scaled $K$-factor that penalizes underperformers and heavily rewards blowout wins against strong opponents:
   $$\text{Eh} = \frac{1}{1 + 10^{(R_{\text{away}} - R_{\text{home}})/400}}$$
   $$K_{\text{dynamic}} = K_{\text{base}} \times \ln(1 + \min(\text{Goal Difference}, \text{Cap}))$$
2. **Rolling Stats (Exponential Weighting)**:
   Computes 28 statistical parameters (xG, xGA, goals, clean sheets, fixture load, H2H metrics) over the past 5 games, prioritizing the most recent matches:
   $$\text{Weight}_t = e^{\lambda \cdot t}$$

### 🌲 Phase B: Machine Learning Classifiers
* **LightGBM Classifier**: Explores complex non-linear combinations of the 28 rolling stats. Hyperparameters are tuned dynamically with **Optuna Bayesian Tuning** (optimizing multi-class log loss) and output probabilities are calibrated using prefitted **Isotonic Regression** or **Sigmoid scaling**.
* **1D Dilated Temporal Convolutional Network (TCN)**: Designed with weight-normalized residual connections and exponential dilations ($d \in \{1, 2, 4\}$) to capture complex form trends from 10 consecutive matches.
* **Gating Safeguard**: If the TCN log-loss underperforms the LightGBM baseline by $>5\%$, the TCN pipeline is automatically deactivated. Otherwise, it blends into an optimized ensemble.

### 📐 Phase C: Dixon-Coles & KL-Divergence Blending
We estimate score probabilities using the **Dixon-Coles Poisson model** based on ELO-adjusted Expected Goals ($xG$):
* **Dixon-Coles Adjustment**: Introduces a dependence parameter $\tau(i,j)$ to resolve the underestimation of draw-heavy low scores (`0-0`, `1-0`, `0-1`, `1-1`).
* **Kullback-Leibler (KL) Divergence Blending**: Measures the distance between the ML Ensemble and the Statistical Poisson prediction:
  $$\text{KL}(P_{\text{ML}} \parallel P_{\text{Poisson}}) = \sum P_{\text{ML}}(x) \log\left(\frac{P_{\text{ML}}(x)}{P_{\text{Poisson}}(x)}\right)$$
  The system calculates an adaptive weight $\alpha$:
  $$\alpha = \max\left(0.5, 1.0 - \frac{\text{KL Divergence}}{\text{Threshold}}\right)$$
  This guarantees that if the models disagree, the system safely falls back to a 50/50 blend, preventing wild anomalies.

### 🎲 Phase D: Monte Carlo Simulations
The final score matrix is sampled **10,000 times** to reconstruct the match outcome distribution, providing highly accurate percentages for Home Win, Draw, and Away Win, along with the top 5 exact scorelines.

---

## 📂 Directory Structure

A clean overview of the repository hierarchy, illustrating where core components reside:

```hl
FootballPredict/
├── .gitignore                   # Monorepo git rules (ignores sqlite db, raw pickles, model weights)
├── README.md                    # This premium handbook
├── train_pipeline.py            # Main training pipeline script (LightGBM + TCN)
├── dokumentasi_kode_backend.md # In-depth backend methodology breakdown (Indonesian)
│
├── backend/                     # Python Django REST Backend
│   └── backend_project/
│       ├── core/                # System settings & routing
│       │   └── settings.py      # Core Django configs (caching, CORS, environment configurations)
│       ├── epl_api/             # Predictor endpoints & services
│       │   ├── data/            # Local data serialization directory (Git-ignored)
│       │   ├── models/          # Saved neural net weights & classifiers (Git-ignored)
│       │   ├── ml_service.py    # Dixon-Coles model, Monte Carlo, and KL blending service
│       │   ├── understat_service.py # API client with robust Django memory caching
│       │   └── views.py         # DRF view handlers & Jakarta time (WIB) formatting
│       └── manage.py            # CLI manager
│
└── football/                    # React / Next.js 15 Frontend SPA
    ├── src/
    │   ├── app/                 # Next.js page routers & main layouts
    │   ├── components/          # Standings table, interactive shot charts, and prediction layouts
    │   ├── contexts/            # Global provider loading active leagues first, pre-caching others
    │   └── services/            # Client API fetch calls wrapped in AbortControllers
    ├── .env.local               # Local API endpoint configuration (Git-ignored)
    └── package.json             # React dependencies
```

---

## 📡 REST API Documentation

All API responses return a structured JSON container for predictable client consumption:

```json
{
  "success": true,
  "data": { ... }
}
```

### Supported Leagues
Use these codes as the `{league}` parameter in the API endpoints:
* `EPL` (English Premier League)
* `La_Liga` (La Liga)
* `Bundesliga` (Bundesliga)
* `Serie_A` (Serie A)
* `Ligue_1` (Ligue 1)

### API Endpoints Quick Reference

| Endpoint | Method | Params | Description |
|:---|:---:|:---|:---|
| `/api/v1/{league}/fixtures/upcoming/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | `season` | Upcoming matches for the next 7 days, localized to WIB. |
| `/api/v1/{league}/fixtures/live/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | `season` | Live fixtures (inferred from kickoff + duration). |
| `/api/v1/{league}/fixtures/results/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | `season`, `n` | Last `n` finished matches (historical results). |
| `/api/v1/matches/{match_id}/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | None | Deep match analytics: rosters, player ratings, events. |
| `/api/v1/matches/{match_id}/shots/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | None | Exact $(x, y)$ coordinate-based shot map coordinates. |
| `/api/v1/{league}/standings/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | `season` | Table calculated *live* from historical match events. |
| `/api/v1/{league}/predict/` | <span style="background-color:#48BB78; color:white; padding:3px 8px; border-radius:3px; font-weight:bold; font-size:10px;">GET</span> | `home`, `away` | **Triggers Hybrid ML + Monte Carlo Engine.** |

---

## 🚀 Installation & Local Setup

### 1. Clone & Prepare
```bash
git clone https://github.com/ragefrein/footballweb.git
cd footballweb
```

### 2. Backend Setup
1. **Initialize Virtual Environment**:
   ```bash
   cd backend/backend_project
   python -m venv venv
   # Activate environment:
   # On macOS/Linux:
   source venv/bin/activate
   # On Windows:
   venv\Scripts\activate
   ```
2. **Install Python Packages**:
   ```bash
   pip install -r requirements.txt
   ```
3. **Database Migration & Run Server**:
   ```bash
   python manage.py migrate
   python manage.py runserver
   ```
   The backend endpoints will launch on `http://127.0.0.1:8000/`.

### 3. Running the ML Pipeline
Train the forecasting models to generate saved pickle matrices and weights:
```bash
# Inside venv under backend/backend_project/
python -m epl_api.train_pipeline
```
This script scrapes historical stats, tunes hyper-parameters, fits ensembles, and outputs predictions to secure, Git-ignored asset directories.

### 4. Frontend Setup
1. **Open a new terminal**:
   ```bash
   cd football
   ```
2. **Install Node Packages**:
   ```bash
   npm install
   ```
3. **Run Dev server**:
   ```bash
   npm run dev
   ```
   The Next.js single-page dashboard will spin up on `http://localhost:3000/`.

---

## 🔒 Security Configuration
A rigorous root `.gitignore` blocks files containing keys or locally built binary packages from entering public domains:
* **Excluded Binary Models**: `*.pkl`, `*.pth`, `*.joblib`
* **Excluded Databases & Envs**: `db.sqlite3`, `.env`, `.env.local`
* **Excluded Frontend Caches**: `node_modules/`, `.next/`

Ensure your environment keys (`SECRET_KEY`, `CORS_ALLOWED_ORIGINS`) are loaded securely via local `.env` setups!

---

## 👥 Authors
* **ragefrein** — *Full-stack Engineering & AI Development*
* Distributed under the **MIT License**.
