// src/services/stockService.js
// Handles all communication with the Finnhub API

const FINNHUB_API_KEY = 'd5hcethr01qqequ1jfh0d5hcethr01qqequ1jfhg'; // Replace with your key
const BASE_URL = 'https://finnhub.io/api/v1';

/**
 * Search for stocks by symbol or company name
 */
export async function searchStocks(query) {
  try {
    const url = `${BASE_URL}/search?q=${encodeURIComponent(query)}&token=${FINNHUB_API_KEY}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.result
      .filter(item => item.type === 'Common Stock')
      .slice(0, 20);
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
    const url = `${BASE_URL}/quote?symbol=${encodeURIComponent(symbol)}&token=${FINNHUB_API_KEY}`;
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
    const url = `${BASE_URL}/stock/profile2?symbol=${encodeURIComponent(symbol)}&token=${FINNHUB_API_KEY}`;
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
    
    const url = `${BASE_URL}/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=${resolution}&from=${fromTime}&to=${toTime}&token=${FINNHUB_API_KEY}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Finnhub returns { s: 'ok', c: [...], h: [...], l: [...], o: [...], t: [...], v: [...] }
    // s = status, c = close, h = high, l = low, o = open, t = timestamp, v = volume
    
    if (data.s !== 'ok') {
      return [];
    }
    
    // Transform to array of candle objects for easier charting
    const candles = data.t.map((timestamp, index) => ({
      timestamp: timestamp * 1000, // Convert to milliseconds for JS Date
      date: new Date(timestamp * 1000).toLocaleDateString(),
      open: data.o[index],
      high: data.h[index],
      low: data.l[index],
      close: data.c[index],
      volume: data.v[index],
    }));
    
    return candles;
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
    // Fetch all quotes in parallel
    const promises = symbols.map(symbol => getStockQuote(symbol));
    const quotes = await Promise.all(promises);
    
    // Return as object keyed by symbol
    const result = {};
    symbols.forEach((symbol, index) => {
      result[symbol] = quotes[index];
    });
    
    return result;
  } catch (error) {
    console.error('Error fetching multiple quotes:', error);
    throw error;
  }
}
