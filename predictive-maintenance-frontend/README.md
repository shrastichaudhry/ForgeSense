# ForgeSense — Predictive Maintenance AI Frontend

React + Vite frontend for the existing FastAPI predictive-maintenance service.

## Run locally

1. Install Node.js (18 or newer).
2. Copy `.env.example` to `.env` and confirm the API URL.
3. In this folder run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## API integration

The frontend calls:
- `GET /health` to show API status.
- `POST /predict` to request a prediction.

Set `VITE_API_BASE_URL` to the publicly reachable FastAPI base URL when deploying. For your current Docker setup, use `http://localhost:8001`.

## Notes

Prediction history is stored in the browser's localStorage; it is not a shared server-side database. The UI reports the model's response and recommendation from the API. It does not generate synthetic predictions.
