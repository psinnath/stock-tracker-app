// src/services/portfolioService.js
// Handles saving and loading portfolio holdings from Firebase Firestore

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
 * Get the portfolio for a user from Firestore
 * @param {string} userId - The user's Google ID
 * @returns {Promise<Array>} Array of holding objects
 */
export async function getPortfolio(userId) {
  if (!userId) {
    console.error('No userId provided to getPortfolio');
    return [];
  }

  try {
    const docRef = doc(db, 'portfolios', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data().holdings || [];
    } else {
      return [];
    }
  } catch (error) {
    console.error('Error loading portfolio from Firebase:', error);
    return [];
  }
}

/**
 * Add a holding to the user's portfolio
 * @param {string} userId - The user's Google ID
 * @param {object} holding - The holding data
 * @returns {Promise<Array>} Updated portfolio
 */
export async function addHolding(userId, holding) {
  if (!userId) {
    console.error('No userId provided to addHolding');
    return [];
  }

  try {
    const docRef = doc(db, 'portfolios', userId);
    const newHolding = {
      id: `${holding.symbol}_${Date.now()}`,
      symbol: holding.symbol,
      name: holding.name,
      shares: parseFloat(holding.shares),
      avgPrice: parseFloat(holding.avgPrice),
      purchaseDate: holding.purchaseDate,
      addedAt: Date.now(),
    };

    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      await updateDoc(docRef, {
        holdings: arrayUnion(newHolding)
      });
    } else {
      await setDoc(docRef, {
        holdings: [newHolding],
        createdAt: Date.now()
      });
    }

    return await getPortfolio(userId);
  } catch (error) {
    console.error('Error adding holding:', error);
    throw error;
  }
}

/**
 * Update a holding in the user's portfolio
 * @param {string} userId - The user's Google ID
 * @param {string} holdingId - The holding ID to update
 * @param {object} updates - The fields to update
 * @returns {Promise<Array>} Updated portfolio
 */
export async function updateHolding(userId, holdingId, updates) {
  if (!userId) {
    console.error('No userId provided to updateHolding');
    return [];
  }

  try {
    const docRef = doc(db, 'portfolios', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const holdings = docSnap.data().holdings || [];
      const updatedHoldings = holdings.map(h => {
        if (h.id === holdingId) {
          return { ...h, ...updates, updatedAt: Date.now() };
        }
        return h;
      });

      await setDoc(docRef, {
        holdings: updatedHoldings,
        updatedAt: Date.now()
      }, { merge: true });
    }

    return await getPortfolio(userId);
  } catch (error) {
    console.error('Error updating holding:', error);
    throw error;
  }
}

/**
 * Remove a holding from the user's portfolio
 * @param {string} userId - The user's Google ID
 * @param {string} holdingId - The holding ID to remove
 * @returns {Promise<Array>} Updated portfolio
 */
export async function removeHolding(userId, holdingId) {
  if (!userId) {
    console.error('No userId provided to removeHolding');
    return [];
  }

  try {
    const docRef = doc(db, 'portfolios', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const holdings = docSnap.data().holdings || [];
      const holdingToRemove = holdings.find(h => h.id === holdingId);
      
      if (holdingToRemove) {
        await updateDoc(docRef, {
          holdings: arrayRemove(holdingToRemove)
        });
      }
    }

    return await getPortfolio(userId);
  } catch (error) {
    console.error('Error removing holding:', error);
    throw error;
  }
}

/**
 * Calculate portfolio metrics
 * @param {Array} holdings - Array of holdings
 * @param {Object} quotes - Object of quotes keyed by symbol
 * @returns {Object} Portfolio metrics
 */
export function calculatePortfolioMetrics(holdings, quotes) {
  let totalValue = 0;
  let totalCost = 0;

  const holdingsWithMetrics = holdings.map(holding => {
    const quote = quotes[holding.symbol];
    const currentPrice = quote?.c || 0;
    const marketValue = currentPrice * holding.shares;
    const costBasis = holding.avgPrice * holding.shares;
    const pnl = marketValue - costBasis;
    const pnlPercent = costBasis > 0 ? ((pnl / costBasis) * 100) : 0;

    totalValue += marketValue;
    totalCost += costBasis;

    return {
      ...holding,
      currentPrice,
      marketValue,
      costBasis,
      pnl,
      pnlPercent,
      dayChange: quote?.d || 0,
      dayChangePercent: quote?.dp || 0,
    };
  });

  const totalPnl = totalValue - totalCost;
  const totalPnlPercent = totalCost > 0 ? ((totalPnl / totalCost) * 100) : 0;

  return {
    holdings: holdingsWithMetrics,
    totalValue,
    totalCost,
    totalPnl,
    totalPnlPercent,
  };
}
