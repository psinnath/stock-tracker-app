// src/services/stockService.js
// Handles all stock data requests via the backend API

import { API_BASE_URL } from './apiConfig';

/**
 * Search for stocks by symbol or company name
 */
export async function searchStocks(query) {
  try {
    const url = `${API_BASE_URL}/api/stocks/search?q=${encodeURIComponent(query)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.result || [];
  } catch (error) {
    console.error('Error searching stocks:', error);
    throw error;
  }
}

/**
 * Get the current quote (price) for a stock
 */
export async function getStockQuote(symbol) {
  try {
    const url = `${API_BASE_URL}/api/stocks/quote?symbol=${encodeURIComponent(symbol)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching quote:', error);
    throw error;
  }
}

/**
 * Get company profile information
 */
export async function getCompanyProfile(symbol) {
  try {
    const url = `${API_BASE_URL}/api/stocks/profile?symbol=${encodeURIComponent(symbol)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching company profile:', error);
    throw error;
  }
}

/**
 * Get stock candles (price history) for charts
 *
 * @param {string} symbol - Stock ticker
 * @param {string} resolution - Time resolution: '1', '5', '15', '30', '60', 'D', 'W', 'M'
 * @param {number} from - Unix timestamp for start
 * @param {number} to - Unix timestamp for end
 */
export async function getStockCandles(symbol, resolution = 'D', from, to) {
  try {
    // Default to last 30 days if not specified
    const now = Math.floor(Date.now() / 1000);
    const thirtyDaysAgo = now - (30 * 24 * 60 * 60);

    const fromTime = from || thirtyDaysAgo;
    const toTime = to || now;

    const url = `${API_BASE_URL}/api/stocks/candles?symbol=${encodeURIComponent(symbol)}&resolution=${resolution}&from=${fromTime}&to=${toTime}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching candles:', error);
    throw error;
  }
}

/**
 * Get quotes for multiple symbols (for watchlist)
 */
export async function getMultipleQuotes(symbols) {
  try {
    const url = `${API_BASE_URL}/api/stocks/quotes`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ symbols }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching multiple quotes:', error);
    throw error;
  }
}
