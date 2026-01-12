// src/services/firebase.js
// Firebase configuration and initialization

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBUrtx4XXsWSxtGEEcW3HrY9l2ueScAO2c",
  authDomain: "stock-tracker-325dc.firebaseapp.com",
  projectId: "stock-tracker-325dc",
  storageBucket: "stock-tracker-325dc.firebasestorage.app",
  messagingSenderId: "246353144284",
  appId: "1:246353144284:web:792ce9df745ba9a261c719"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

export default app;
