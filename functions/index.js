/**
 * Stock Tracker Backend - Firebase Cloud Functions v2
 *
 * This backend securely handles API calls to Finnhub and Gemini,
 * keeping API keys server-side and never exposing them to the client.
 */

const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const cors = require('cors');
const fetch = require('node-fetch');

// Initialize Firebase Admin
admin.initializeApp();

// CORS configuration - allow requests from your app
const corsHandler = cors({ origin: true });

// API configuration
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

// Define secrets
const finnhubApiKey = defineSecret('FINNHUB_API_KEY');
const geminiApiKey = defineSecret('GEMINI_API_KEY');

// ============================================
// STOCK ENDPOINTS
// ============================================

/**
 * Search for stocks by symbol or company name
 * GET /api/stocks/search?q=AAPL
 */
exports.searchStocks = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ error: 'Query parameter "q" is required' });
    }

    try {
      const url = `${FINNHUB_BASE_URL}/search?q=${encodeURIComponent(q)}&token=${finnhubApiKey.value()}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Finnhub API error: ${response.status}`);
      }

      const data = await response.json();
      const results = (data.result || [])
        .filter(item => item.type === 'Common Stock')
        .slice(0, 20);

      return res.json({ result: results });
    } catch (error) {
      console.error('Search stocks error:', error);
      return res.status(500).json({ error: 'Failed to search stocks' });
    }
  });
});

/**
 * Get stock quote
 * GET /api/stocks/quote?symbol=AAPL
 */
exports.getStockQuote = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { symbol } = req.query;
    if (!symbol) {
      return res.status(400).json({ error: 'Query parameter "symbol" is required' });
    }

    try {
      const url = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(symbol)}&token=${finnhubApiKey.value()}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Finnhub API error: ${response.status}`);
      }

      const data = await response.json();
      return res.json(data);
    } catch (error) {
      console.error('Get quote error:', error);
      return res.status(500).json({ error: 'Failed to get stock quote' });
    }
  });
});

/**
 * Get company profile
 * GET /api/stocks/profile?symbol=AAPL
 */
exports.getCompanyProfile = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { symbol } = req.query;
    if (!symbol) {
      return res.status(400).json({ error: 'Query parameter "symbol" is required' });
    }

    try {
      const url = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(symbol)}&token=${finnhubApiKey.value()}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Finnhub API error: ${response.status}`);
      }

      const data = await response.json();
      return res.json(data);
    } catch (error) {
      console.error('Get profile error:', error);
      return res.status(500).json({ error: 'Failed to get company profile' });
    }
  });
});

/**
 * Get stock candles (price history)
 * GET /api/stocks/candles?symbol=AAPL&resolution=D&from=123456&to=123456
 */
exports.getStockCandles = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { symbol, resolution = 'D', from, to } = req.query;
    if (!symbol) {
      return res.status(400).json({ error: 'Query parameter "symbol" is required' });
    }

    // Default to last 30 days if not specified
    const now = Math.floor(Date.now() / 1000);
    const thirtyDaysAgo = now - (30 * 24 * 60 * 60);
    const fromTime = from || thirtyDaysAgo;
    const toTime = to || now;

    try {
      const url = `${FINNHUB_BASE_URL}/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=${resolution}&from=${fromTime}&to=${toTime}&token=${finnhubApiKey.value()}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Finnhub API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.s !== 'ok') {
        return res.json([]);
      }

      // Transform to array of candle objects
      const candles = data.t.map((timestamp, index) => ({
        timestamp: timestamp * 1000,
        date: new Date(timestamp * 1000).toLocaleDateString(),
        open: data.o[index],
        high: data.h[index],
        low: data.l[index],
        close: data.c[index],
        volume: data.v[index],
      }));

      return res.json(candles);
    } catch (error) {
      console.error('Get candles error:', error);
      return res.status(500).json({ error: 'Failed to get stock candles' });
    }
  });
});

/**
 * Get quotes for multiple symbols
 * POST /api/stocks/quotes
 * Body: { symbols: ['AAPL', 'MSFT', 'GOOGL'] }
 */
exports.getMultipleQuotes = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { symbols } = req.body;
    if (!symbols || !Array.isArray(symbols)) {
      return res.status(400).json({ error: 'Body must contain "symbols" array' });
    }

    try {
      // Fetch all quotes in parallel
      const promises = symbols.map(async (symbol) => {
        const url = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(symbol)}&token=${finnhubApiKey.value()}`;
        const response = await fetch(url);
        if (!response.ok) {
          return { symbol, error: true };
        }
        const data = await response.json();
        return { symbol, data };
      });

      const results = await Promise.all(promises);

      // Return as object keyed by symbol
      const quotes = {};
      results.forEach(({ symbol, data, error }) => {
        if (!error) {
          quotes[symbol] = data;
        }
      });

      return res.json(quotes);
    } catch (error) {
      console.error('Get multiple quotes error:', error);
      return res.status(500).json({ error: 'Failed to get quotes' });
    }
  });
});

// ============================================
// NEWS ENDPOINTS
// ============================================

/**
 * Get news for a stock symbol
 * GET /api/news?symbol=AAPL
 */
exports.getStockNews = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { symbol } = req.query;
    if (!symbol) {
      return res.status(400).json({ error: 'Query parameter "symbol" is required' });
    }

    try {
      // Get news from last 7 days
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const fromDate = weekAgo.toISOString().split('T')[0];
      const toDate = today.toISOString().split('T')[0];

      const url = `${FINNHUB_BASE_URL}/company-news?symbol=${symbol}&from=${fromDate}&to=${toDate}&token=${finnhubApiKey.value()}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Finnhub API error: ${response.status}`);
      }

      const articles = await response.json();

      // Return top 5 articles
      const results = articles.slice(0, 5).map(article => ({
        id: article.id,
        symbol: symbol,
        headline: article.headline,
        summary: article.summary,
        source: article.source,
        url: article.url,
        image: article.image,
        datetime: article.datetime * 1000,
        category: article.category,
      }));

      return res.json(results);
    } catch (error) {
      console.error('Get news error:', error);
      return res.status(500).json({ error: 'Failed to get news' });
    }
  });
});

/**
 * Get news for multiple symbols
 * POST /api/news/multi
 * Body: { symbols: ['AAPL', 'MSFT'] }
 */
exports.getNewsForSymbols = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { symbols } = req.body;
    if (!symbols || !Array.isArray(symbols)) {
      return res.status(400).json({ error: 'Body must contain "symbols" array' });
    }

    try {
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const fromDate = weekAgo.toISOString().split('T')[0];
      const toDate = today.toISOString().split('T')[0];

      // Fetch news for all symbols in parallel
      const promises = symbols.map(async (symbol) => {
        const url = `${FINNHUB_BASE_URL}/company-news?symbol=${symbol}&from=${fromDate}&to=${toDate}&token=${finnhubApiKey.value()}`;
        const response = await fetch(url);
        if (!response.ok) {
          return [];
        }
        const articles = await response.json();
        return articles.slice(0, 5).map(article => ({
          id: article.id,
          symbol: symbol,
          headline: article.headline,
          summary: article.summary,
          source: article.source,
          url: article.url,
          image: article.image,
          datetime: article.datetime * 1000,
          category: article.category,
        }));
      });

      const newsArrays = await Promise.all(promises);
      const allNews = newsArrays.flat();

      // Sort by date (newest first) and remove duplicates
      allNews.sort((a, b) => b.datetime - a.datetime);
      const seen = new Set();
      const uniqueNews = allNews.filter(article => {
        if (seen.has(article.headline)) {
          return false;
        }
        seen.add(article.headline);
        return true;
      });

      return res.json(uniqueNews.slice(0, 20));
    } catch (error) {
      console.error('Get news for symbols error:', error);
      return res.status(500).json({ error: 'Failed to get news' });
    }
  });
});

// ============================================
// AI SUMMARY ENDPOINTS
// ============================================

/**
 * Generate AI summary for an article
 * POST /api/ai/summary
 * Body: { article: { symbol, headline, summary } }
 */
exports.generateAISummary = onRequest({ secrets: [geminiApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { article } = req.body;
    if (!article || !article.headline) {
      return res.status(400).json({ error: 'Body must contain "article" with headline' });
    }

    try {
      const prompt = `You are a financial news analyst. Summarize this news article about ${article.symbol} stock in 2-3 concise sentences. Focus on the key points and potential market impact. Be objective and factual.

Headline: ${article.headline}

Article Summary: ${article.summary || 'No summary provided'}

Provide only the summary, no additional commentary or labels.`;

      const response = await fetch(`${GEMINI_BASE_URL}?key=${geminiApiKey.value()}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 150,
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Gemini API error:', errorData);
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!generatedText) {
        throw new Error('No text generated');
      }

      return res.json({ summary: generatedText.trim() });
    } catch (error) {
      console.error('Generate AI summary error:', error);
      return res.json({ summary: article.summary || 'Summary not available.' });
    }
  });
});

/**
 * Generate market summary for portfolio
 * POST /api/ai/market-summary
 * Body: { articles: [...], symbols: ['AAPL', 'MSFT'] }
 */
exports.generateMarketSummary = onRequest({ secrets: [geminiApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { articles, symbols } = req.body;
    if (!articles || !symbols) {
      return res.status(400).json({ error: 'Body must contain "articles" and "symbols"' });
    }

    if (articles.length === 0) {
      return res.json({ summary: 'No recent news available for your portfolio stocks.' });
    }

    try {
      const headlinesDigest = articles.slice(0, 10).map(a =>
        `- ${a.symbol}: ${a.headline}`
      ).join('\n');

      const prompt = `You are a financial analyst providing a brief market update. Based on these recent news headlines for a portfolio containing ${symbols.join(', ')}, provide a 3-4 sentence summary of the overall market sentiment and key developments affecting these stocks. Be concise and actionable.

Recent Headlines:
${headlinesDigest}

Provide a cohesive market summary, not a list. Focus on themes and overall sentiment.`;

      const response = await fetch(`${GEMINI_BASE_URL}?key=${geminiApiKey.value()}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 200,
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      return res.json({ summary: generatedText?.trim() || 'Unable to generate market summary.' });
    } catch (error) {
      console.error('Generate market summary error:', error);
      return res.json({ summary: 'Unable to generate market summary at this time.' });
    }
  });
});
