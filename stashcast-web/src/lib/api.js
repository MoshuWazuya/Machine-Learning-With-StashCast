// Base URL of the FastAPI ML service. Override with VITE_ML_API_URL in .env.
export const ML_API = (import.meta.env.VITE_ML_API_URL || 'http://localhost:8000').replace(/\/$/, '');
