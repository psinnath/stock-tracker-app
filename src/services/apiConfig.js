// src/services/apiConfig.js
// Configuration for backend API calls

// In production, this will be your Firebase hosting URL
// The API routes are handled by Firebase Functions via rewrites
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || '';

// For local development with Firebase emulator, you can set:
// EXPO_PUBLIC_API_BASE_URL=http://localhost:5001/stock-tracker-325dc/us-central1
