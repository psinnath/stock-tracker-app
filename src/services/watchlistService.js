// src/services/watchlistService.js
// Handles saving and loading watchlist from Firebase Firestore

import { db } from './firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';

/**
 * Get the watchlist for a user from Firestore
 * @param {string} userId - The user's Google ID
 * @returns {Promise<Array>} Array of stock objects { symbol, name, addedAt }
 */
export async function getWatchlist(userId) {
  if (!userId) {
    console.error('No userId provided to getWatchlist');
    return [];
  }

  try {
    const docRef = doc(db, 'watchlists', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data().stocks || [];
    } else {
      // No watchlist yet, return empty array
      return [];
    }
  } catch (error) {
    console.error('Error loading watchlist from Firebase:', error);
    return [];
  }
}

/**
 * Add a stock to the user's watchlist
 * @param {string} userId - The user's Google ID
 * @param {string} symbol - Stock ticker symbol
 * @param {string} name - Company name
 * @returns {Promise<Array>} Updated watchlist
 */
export async function addToWatchlist(userId, symbol, name) {
  if (!userId) {
    console.error('No userId provided to addToWatchlist');
    return [];
  }

  try {
    const docRef = doc(db, 'watchlists', userId);
    const newStock = { 
      symbol, 
      name, 
      addedAt: Date.now() 
    };

    // Check if document exists
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      // Check if stock already exists
      const existingStocks = docSnap.data().stocks || [];
      if (existingStocks.some(s => s.symbol === symbol)) {
        return existingStocks; // Already in watchlist
      }
      
      // Add to existing watchlist
      await updateDoc(docRef, {
        stocks: arrayUnion(newStock)
      });
    } else {
      // Create new document with first stock
      await setDoc(docRef, {
        stocks: [newStock],
        createdAt: Date.now()
      });
    }

    // Return updated watchlist
    return await getWatchlist(userId);
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    throw error;
  }
}

/**
 * Remove a stock from the user's watchlist
 * @param {string} userId - The user's Google ID
 * @param {string} symbol - Stock ticker symbol to remove
 * @returns {Promise<Array>} Updated watchlist
 */
export async function removeFromWatchlist(userId, symbol) {
  if (!userId) {
    console.error('No userId provided to removeFromWatchlist');
    return [];
  }

  try {
    const docRef = doc(db, 'watchlists', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const existingStocks = docSnap.data().stocks || [];
      // Find the stock to remove
      const stockToRemove = existingStocks.find(s => s.symbol === symbol);
      
      if (stockToRemove) {
        await updateDoc(docRef, {
          stocks: arrayRemove(stockToRemove)
        });
      }
    }

    // Return updated watchlist
    return await getWatchlist(userId);
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    throw error;
  }
}

/**
 * Check if a stock is in the user's watchlist
 * @param {string} userId - The user's Google ID
 * @param {string} symbol - Stock ticker symbol
 * @returns {Promise<boolean>}
 */
export async function isInWatchlist(userId, symbol) {
  if (!userId) return false;
  
  try {
    const watchlist = await getWatchlist(userId);
    return watchlist.some(item => item.symbol === symbol);
  } catch (error) {
    console.error('Error checking watchlist:', error);
    return false;
  }
}

/**
 * Clear the user's entire watchlist
 * @param {string} userId - The user's Google ID
 * @returns {Promise<Array>} Empty array
 */
export async function clearWatchlist(userId) {
  if (!userId) return [];

  try {
    const docRef = doc(db, 'watchlists', userId);
    await setDoc(docRef, {
      stocks: [],
      clearedAt: Date.now()
    });
    return [];
  } catch (error) {
    console.error('Error clearing watchlist:', error);
    throw error;
  }
}
