// src/services/newsService.js
// Handles fetching news from Finnhub and AI summaries from Gemini

const FINNHUB_API_KEY = 'd5hcethr01qqequ1jfh0d5hcethr01qqequ1jfhg'; // Replace with your key
const GEMINI_API_KEY = 'AIzaSyBdy7AVBJm83JQIolX6zlaY183PCvkBIyM'; // Replace with your Gemini key
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Fetch news for a specific stock symbol
 * @param {string} symbol - Stock ticker symbol
 * @returns {Promise<Array>} Array of news articles
 */
export async function getStockNews(symbol) {
  try {
    // Get news from last 7 days
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const fromDate = weekAgo.toISOString().split('T')[0];
    const toDate = today.toISOString().split('T')[0];
    
    const url = `${FINNHUB_BASE_URL}/company-news?symbol=${symbol}&from=${fromDate}&to=${toDate}&token=${FINNHUB_API_KEY}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const articles = await response.json();
    
    // Return top 5 articles per symbol
    return articles.slice(0, 5).map(article => ({
      id: article.id,
      symbol: symbol,
      headline: article.headline,
      summary: article.summary,
      source: article.source,
      url: article.url,
      image: article.image,
      datetime: article.datetime * 1000, // Convert to milliseconds
      category: article.category,
    }));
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
    // Fetch news for all symbols in parallel
    const newsPromises = symbols.map(symbol => getStockNews(symbol));
    const newsArrays = await Promise.all(newsPromises);
    
    // Flatten and combine all news
    const allNews = newsArrays.flat();
    
    // Sort by date (newest first)
    allNews.sort((a, b) => b.datetime - a.datetime);
    
    // Remove duplicates (same headline)
    const seen = new Set();
    const uniqueNews = allNews.filter(article => {
      if (seen.has(article.headline)) {
        return false;
      }
      seen.add(article.headline);
      return true;
    });
    
    // Return top 20 articles
    return uniqueNews.slice(0, 20);
  } catch (error) {
    console.error('Error fetching news for symbols:', error);
    return [];
  }
}

/**
 * Generate AI summary for a news article using Gemini
 * @param {object} article - News article object
 * @returns {Promise<string>} AI-generated summary
 */
export async function generateAISummary(article) {
  try {
    const prompt = `You are a financial news analyst. Summarize this news article about ${article.symbol} stock in 2-3 concise sentences. Focus on the key points and potential market impact. Be objective and factual.

Headline: ${article.headline}

Article Summary: ${article.summary || 'No summary provided'}

Provide only the summary, no additional commentary or labels.`;

    const response = await fetch(`${GEMINI_BASE_URL}?key=${GEMINI_API_KEY}`, {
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
    
    // Extract the generated text
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!generatedText) {
      throw new Error('No text generated');
    }
    
    return generatedText.trim();
  } catch (error) {
    console.error('Error generating AI summary:', error);
    // Return a fallback summary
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

    // Create a digest of recent headlines
    const headlinesDigest = articles.slice(0, 10).map(a => 
      `- ${a.symbol}: ${a.headline}`
    ).join('\n');

    const prompt = `You are a financial analyst providing a brief market update. Based on these recent news headlines for a portfolio containing ${symbols.join(', ')}, provide a 3-4 sentence summary of the overall market sentiment and key developments affecting these stocks. Be concise and actionable.

Recent Headlines:
${headlinesDigest}

Provide a cohesive market summary, not a list. Focus on themes and overall sentiment.`;

    const response = await fetch(`${GEMINI_BASE_URL}?key=${GEMINI_API_KEY}`, {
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
    
    return generatedText?.trim() || "Unable to generate market summary.";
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
