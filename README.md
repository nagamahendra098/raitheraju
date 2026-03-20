# రైతే రాజు — Raithe Raju
### *Farmer is the King*

An ML-powered agricultural advisory portal for Indian farmers — built with Random Forest machine learning, GIS-mapped regional agricultural data, and comprehensive market price intelligence covering all 36 states and union territories of India.

---

## What it does

- **Crop Recommendation** — A Random Forest model trained on soil nutrients (N, P, K, pH), temperature, humidity and rainfall recommends the best crops for your conditions with confidence percentages
- **Suitability Score** — Predicts whether your field conditions are good, moderate or challenging for farming
- **Market Price Trend** — ML-predicted price trend (rising / stable / falling) for each recommended crop, with prices broken down per kg, per 50 kg bag, per quintal and per tonne
- **Climate & Rainfall** — Monthly rainfall bar chart, rainy season, dry months, soil moisture analysis for every state
- **State Reference Guide** — All 36 states and UTs with soil types, crops, climate, humidity and market prices

---

## Tech stack

| Layer | Technology |
|---|---|
| ML Training | Python · scikit-learn · Random Forest |
| Model Export | JSON (embedded in browser) |
| ML Inference | Vanilla JavaScript (walkTree / rfPredict) |
| Frontend | HTML5 · CSS3 · ES6 JavaScript |
| Data Sources | ICAR · IMD · eNAM · AGMARKNET |
| Deployment | Static hosting (Render, GitHub Pages, Netlify) |

---

## Model details

Three Random Forest classifiers trained on synthetic data generated from real agronomic ranges:

| Model | Samples | Features | Classes | Accuracy |
|---|---|---|---|---|
| Crop Recommendation | 9,000 | N, P, K, Temp, Humidity, pH, Rainfall | 30 crops | ~85% |
| Suitability Score | 7,000 | Temp range, soil match, moisture, rainfall, season, crop match | good / moderate / bad | ~95% |
| Market Price Trend | 8,000 | Rainfall norm, temp, humidity, season, export/spice/staple flags | rising / stable / falling | ~56% |

---

## Project structure

```
raithe-raju/
├── index.html          ← Main HTML shell
├── assets/
│   ├── style.css       ← All styles and responsive layout
│   ├── model.js        ← RF inference engine + trained model weights
│   ├── data.js         ← State/UT data, soil maps, moisture descriptors
│   ├── app.js          ← Analyse logic, tab rendering, prediction pipeline
│   └── cards.js        ← State card rendering and filtering
└── README.md
```

---

## How to deploy

### GitHub Pages
1. Push this folder to a GitHub repo
2. Go to **Settings → Pages → Source → main branch / root**
3. Your site goes live at `https://username.github.io/repo-name`

### Render (Static Site)
1. Connect your GitHub repo at [render.com](https://render.com)
2. Set **Publish Directory** to `.`  (a single dot)
3. Leave Build Command blank
4. Deploy

### Netlify
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag the entire project folder and drop it
3. Instant live URL

---

## Contact

📧 nagamahendram098@gmail.com

---

*Built with deep respect for every farmer of India. రైతే రాజు — You are the true kings of this land.*
