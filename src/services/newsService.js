// src/services/newsService.js
// Handles fetching news and AI summaries via the backend API

import { API_BASE_URL } from './apiConfig';

/**
 * Fetch news for a specific stock symbol
 * @param {string} symbol - Stock ticker symbol
 * @returns {Promise<Array>} Array of news articles
 */
export async function getStockNews(symbol) {
  try {
    const url = `${API_BASE_URL}/api/news?symbol=${encodeURIComponent(symbol)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Error fetching news for ${symbol}:`, error);
    return [];
  }
}

/**
 * Fetch news for multiple symbols
 * @param {Array<string>} symbols - Array of stock ticker symbols
 * @returns {Promise<Array>} Combined array of news articles
 */
export async function getNewsForSymbols(symbols) {
  try {
    const url = `${API_BASE_URL}/api/news/multi`;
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
    console.error('Error fetching news for symbols:', error);
    return [];
  }
}

/**
 * Generate AI summary for a news article using backend
 * @param {object} article - News article object
 * @returns {Promise<string>} AI-generated summary
 */
export async function generateAISummary(article) {
  try {
    const url = `${API_BASE_URL}/api/ai/summary`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ article }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.summary;
  } catch (error) {
    console.error('Error generating AI summary:', error);
    return article.summary || 'Summary not available.';
  }
}

/**
 * Generate a portfolio-wide market summary
 * @param {Array} articles - Array of news articles
 * @param {Array<string>} symbols - Array of stock symbols in portfolio
 * @returns {Promise<string>} AI-generated market summary
 */
export async function generateMarketSummary(articles, symbols) {
  try {
    if (articles.length === 0) {
      return "No recent news available for your portfolio stocks.";
    }

    const url = `${API_BASE_URL}/api/ai/market-summary`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ articles, symbols }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.summary;
  } catch (error) {
    console.error('Error generating market summary:', error);
    return "Unable to generate market summary at this time.";
  }
}

/**
 * Format relative time
 * @param {number} timestamp - Unix timestamp in milliseconds
 * @returns {string} Relative time string
 */
export function formatRelativeTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;

  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 60) {
    return `${minutes}m ago`;
  } else if (hours < 24) {
    return `${hours}h ago`;
  } else if (days === 1) {
    return 'Yesterday';
  } else if (days < 7) {
    return `${days}d ago`;
  } else {
    return new Date(timestamp).toLocaleDateString();
  }
}
