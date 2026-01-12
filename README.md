# Stock Tracker App

A modern, real-time stock tracking application built with React Native (Expo) and Firebase. Track stocks, manage your portfolio, get AI-powered news summaries, and monitor your watchlist - all with a sleek, dark-themed UI.

## Features

- **Google Authentication** - Secure sign-in with Google OAuth
- **Stock Search** - Search for stocks by symbol or company name
- **Real-time Quotes** - Live stock prices with daily change indicators
- **Interactive Charts** - Price history visualization with multiple time ranges
- **Portfolio Management** - Track your holdings and see total value
- **Watchlist** - Save stocks to monitor later
- **News Feed** - Latest news for your portfolio stocks
- **AI Summaries** - Gemini-powered article summaries and market insights
- **Cross-platform** - Works on iOS, Android, and Web

## Architecture

```
stock-tracker-app/
├── App.js                      # Main entry point & navigation
├── .env                        # Environment variables (not committed)
├── firebase.json               # Firebase hosting & function rewrites
│
├── src/
│   ├── screens/
│   │   ├── LoginScreen.js      # Google OAuth login
│   │   ├── ExploreScreen.js    # Home, search, watchlist tabs
│   │   ├── PortfolioScreen.js  # Holdings & total value
│   │   ├── NewsScreen.js       # News feed with AI summaries
│   │   └── StockDetailScreen.js # Individual stock view
│   │
│   ├── components/
│   │   └── StockChart.js       # Price chart component
│   │
│   └── services/
│       ├── apiConfig.js        # API base URL configuration
│       ├── authService.js      # Google OAuth handling
│       ├── firebase.js         # Firebase initialization
│       ├── stockService.js     # Stock data API calls
│       ├── newsService.js      # News & AI summary calls
│       ├── watchlistService.js # Firestore watchlist CRUD
│       └── portfolioService.js # Firestore portfolio CRUD
│
└── functions/                  # Firebase Cloud Functions (Backend)
    ├── index.js                # All API endpoints
    └── package.json            # Backend dependencies
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React Native + Expo SDK 54 |
| Navigation | React Navigation v7 |
| Backend | Firebase Cloud Functions (Node.js 20) |
| Database | Firebase Firestore |
| Authentication | Google OAuth 2.0 |
| Stock Data | Finnhub API |
| AI Summaries | Google Gemini 1.5 Flash |
| Hosting | Firebase Hosting |

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase CLI (`npm install -g firebase-tools`)
- Expo CLI (`npm install -g expo-cli`)
- A Firebase project (Blaze plan for Cloud Functions)
- Finnhub API key (free at [finnhub.io](https://finnhub.io))
- Google Gemini API key (free at [makersuite.google.com](https://makersuite.google.com))

### 1. Clone the Repository

```bash
git clone https://github.com/psinnath/stock-tracker-app.git
cd stock-tracker-app
```

### 2. Install Dependencies

```bash
# Frontend dependencies
npm install

# Backend dependencies
cd functions
npm install
cd ..
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
# Leave empty for production (uses Firebase hosting rewrites)
EXPO_PUBLIC_API_BASE_URL=

# Firebase Configuration (get from Firebase Console)
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 4. Set Up Firebase Secrets

Store your API keys securely in Firebase:

```bash
# Login to Firebase
firebase login

# Set your API keys as secrets
firebase functions:secrets:set FINNHUB_API_KEY
# Enter your Finnhub API key when prompted

firebase functions:secrets:set GEMINI_API_KEY
# Enter your Gemini API key when prompted
```

### 5. Configure Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create OAuth 2.0 credentials (Web application)
3. Add authorized redirect URIs:
   - `http://localhost:8081` (development)
   - `https://your-project.web.app` (production)
4. Update the `WEB_CLIENT_ID` in `src/services/authService.js`

### 6. Run Locally

```bash
# Start the Expo development server
npx expo start

# Press 'w' for web, 'i' for iOS simulator, 'a' for Android
```

### 7. Deploy to Firebase

```bash
# Build the web app
npx expo export --platform web

# Deploy everything (functions + hosting)
firebase deploy
```

## API Endpoints

All endpoints are routed through Firebase Hosting to Cloud Functions:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stocks/search?q=` | GET | Search stocks by symbol/name |
| `/api/stocks/quote?symbol=` | GET | Get current stock price |
| `/api/stocks/profile?symbol=` | GET | Get company information |
| `/api/stocks/candles?symbol=` | GET | Get price history |
| `/api/stocks/quotes` | POST | Get multiple quotes |
| `/api/news?symbol=` | GET | Get news for a stock |
| `/api/news/multi` | POST | Get news for multiple stocks |
| `/api/ai/summary` | POST | Generate AI article summary |
| `/api/ai/market-summary` | POST | Generate portfolio market summary |

## Building On Top Of This App

### Adding a New Screen

1. Create the screen in `src/screens/NewScreen.js`
2. Add it to the navigator in `App.js`:
```javascript
<Stack.Screen name="NewScreen" component={NewScreen} />
```

### Adding a New API Endpoint

1. Add the Cloud Function in `functions/index.js`:
```javascript
exports.myNewEndpoint = onRequest({ secrets: [finnhubApiKey] }, (req, res) => {
  corsHandler(req, res, async () => {
    // Your logic here
    return res.json({ data: 'result' });
  });
});
```

2. Add the rewrite in `firebase.json`:
```json
{ "source": "/api/my-endpoint", "function": "myNewEndpoint" }
```

3. Create a service function in `src/services/`:
```javascript
export async function myNewFunction() {
  const response = await fetch(`${API_BASE_URL}/api/my-endpoint`);
  return response.json();
}
```

4. Deploy: `firebase deploy`

### Adding New Data to Firestore

1. Add functions in the appropriate service file (e.g., `watchlistService.js`)
2. Use the existing `db` export from `firebase.js`
3. Follow the pattern:
```javascript
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export async function saveData(userId, data) {
  const docRef = doc(db, 'collection_name', odocId);
  await setDoc(docRef, data);
}
```

### Customizing the Theme

The app uses a consistent dark theme. Update the `THEME` object in any screen:

```javascript
const THEME = {
  bg: '#0a0c12',        // Background
  card: '#1e293b',      // Card background
  accent: '#3b82f6',    // Primary blue
  success: '#10b981',   // Green (positive)
  danger: '#f43f5e',    // Red (negative)
  textMuted: '#64748b', // Secondary text
};
```

## Security Notes

- **API keys are server-side only** - Finnhub and Gemini keys are stored in Firebase Secrets
- **Firebase config is safe for client-side** - Access is restricted by Security Rules
- **Never commit `.env`** - It's in `.gitignore`
- **User data is scoped** - Watchlist/portfolio stored under user's Google ID

## Troubleshooting

### Icons showing as X
The icon fonts need to be bundled. Make sure `expo-font` is loading properly in `App.js`.

### Stuck on splash screen
Check the font loading timeout in `App.js` - there's a 5-second fallback.

### API calls failing
1. Check Firebase Functions are deployed: `firebase functions:list`
2. Verify secrets are set: `firebase functions:secrets:access FINNHUB_API_KEY`
3. Check the Firebase Console logs for errors

### Authentication issues
Ensure your Google OAuth client ID matches and redirect URIs are configured correctly.

## License

MIT License - feel free to use this for personal or commercial projects.

## Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.
