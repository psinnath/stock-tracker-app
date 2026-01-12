// src/screens/SearchScreen.js
// Main screen with Search and Watchlist tabs

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Image,
} from 'react-native';

import { searchStocks, getMultipleQuotes } from '../services/stockService';
import { getWatchlist, removeFromWatchlist } from '../services/watchlistService';

export default function SearchScreen({ navigation, user, setUser }) {
  // Tab state: 'search' or 'watchlist'
  const [activeTab, setActiveTab] = useState('search');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Watchlist state
  const [watchlist, setWatchlist] = useState([]);
  const [watchlistQuotes, setWatchlistQuotes] = useState({});
  const [isLoadingWatchlist, setIsLoadingWatchlist] = useState(false);

  // Load watchlist when tab changes or component mounts
  useEffect(() => {
    if (activeTab === 'watchlist') {
      loadWatchlist();
    }
  }, [activeTab]);

  // Load watchlist on initial mount too
  useEffect(() => {
    loadWatchlist();
  }, []);

  // Load watchlist and fetch quotes
  const loadWatchlist = async () => {
    if (!user?.id) return;
    
    setIsLoadingWatchlist(true);
    try {
      const list = await getWatchlist(user.id);
      setWatchlist(list);

      if (list.length > 0) {
        const symbols = list.map(item => item.symbol);
        const quotes = await getMultipleQuotes(symbols);
        setWatchlistQuotes(quotes);
      }
    } catch (err) {
      console.error('Error loading watchlist:', err);
    } finally {
      setIsLoadingWatchlist(false);
    }
  };

  // Handle search
  const handleSearch = async () => {
    if (searchQuery.trim() === '') return;

    setIsLoading(true);
    setError(null);

    try {
      const results = await searchStocks(searchQuery);
      setSearchResults(results);
      if (results.length === 0) {
        setError('No stocks found. Try a different search term.');
      }
    } catch (err) {
      setError('Failed to search. Please check your internet connection.');
      console.error('Search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle stock press - pass userId for watchlist operations
  const handleStockPress = (symbol, name) => {
    navigation.navigate('StockDetail', { symbol, name, userId: user?.id });
  };

  // Handle remove from watchlist
  const handleRemoveFromWatchlist = async (symbol) => {
    if (!user?.id) return;
    
    try {
      const updated = await removeFromWatchlist(user.id, symbol);
      setWatchlist(updated);
      // Remove quote from state
      const newQuotes = { ...watchlistQuotes };
      delete newQuotes[symbol];
      setWatchlistQuotes(newQuotes);
    } catch (err) {
      console.error('Error removing from watchlist:', err);
    }
  };

  // Handle logout
  const handleLogout = () => {
    setUser(null);
  };

  // Format price
  const formatPrice = (price) => {
    if (!price) return '--';
    return `$${price.toFixed(2)}`;
  };

  // Format change
  const formatChange = (change, percentChange) => {
    if (change === undefined) return '--';
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)} (${sign}${percentChange?.toFixed(2)}%)`;
  };

  // Render search result item
  const renderSearchItem = ({ item }) => (
    <TouchableOpacity
      style={styles.stockItem}
      onPress={() => handleStockPress(item.symbol, item.description)}
    >
      <View style={styles.stockInfo}>
        <Text style={styles.stockSymbol}>{item.symbol}</Text>
        <Text style={styles.stockName} numberOfLines={1}>{item.description}</Text>
      </View>
      <Text style={styles.stockType}>{item.type}</Text>
    </TouchableOpacity>
  );

  // Render watchlist item
  const renderWatchlistItem = ({ item }) => {
    const quote = watchlistQuotes[item.symbol];
    const isPositive = quote?.d >= 0;

    return (
      <TouchableOpacity
        style={styles.watchlistItem}
        onPress={() => handleStockPress(item.symbol, item.name)}
      >
        <View style={styles.watchlistInfo}>
          <Text style={styles.stockSymbol}>{item.symbol}</Text>
          <Text style={styles.stockName} numberOfLines={1}>{item.name}</Text>
        </View>
        <View style={styles.watchlistPriceContainer}>
          <Text style={styles.watchlistPrice}>{formatPrice(quote?.c)}</Text>
          <Text style={[
            styles.watchlistChange,
            { color: isPositive ? '#4ade80' : '#f87171' }
          ]}>
            {formatChange(quote?.d, quote?.dp)}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => handleRemoveFromWatchlist(item.symbol)}
        >
          <Text style={styles.removeButtonText}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          {user?.picture && (
            <Image source={{ uri: user.picture }} style={styles.profilePicture} />
          )}
          <Text style={styles.greeting}>Hello, {user?.firstName || user?.name || 'Investor'}!</Text>
        </View>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'search' && styles.activeTab]}
          onPress={() => setActiveTab('search')}
        >
          <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>
            🔍 Search
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'watchlist' && styles.activeTab]}
          onPress={() => setActiveTab('watchlist')}
        >
          <Text style={[styles.tabText, activeTab === 'watchlist' && styles.activeTabText]}>
            ⭐ Watchlist ({watchlist.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Tab Content */}
      {activeTab === 'search' && (
        <>
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search stocks (e.g., AAPL, Tesla)"
              placeholderTextColor="#888888"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
              <Text style={styles.searchButtonText}>Search</Text>
            </TouchableOpacity>
          </View>

          {isLoading && (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color="#4a9eff" />
              <Text style={styles.loadingText}>Searching...</Text>
            </View>
          )}

          {error && !isLoading && (
            <View style={styles.centerContent}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {!isLoading && !error && searchResults.length > 0 && (
            <FlatList
              data={searchResults}
              keyExtractor={(item) => item.symbol}
              renderItem={renderSearchItem}
              style={styles.resultsList}
              contentContainerStyle={styles.resultsContent}
            />
          )}

          {!isLoading && !error && searchResults.length === 0 && searchQuery === '' && (
            <View style={styles.centerContent}>
              <Text style={styles.emptyStateEmoji}>🔍</Text>
              <Text style={styles.emptyStateText}>Search for a stock symbol or company name</Text>
              <Text style={styles.emptyStateHint}>Try "AAPL", "MSFT", or "Tesla"</Text>
            </View>
          )}
        </>
      )}

      {/* Watchlist Tab Content */}
      {activeTab === 'watchlist' && (
        <>
          {isLoadingWatchlist && (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color="#4a9eff" />
              <Text style={styles.loadingText}>Loading watchlist...</Text>
            </View>
          )}

          {!isLoadingWatchlist && watchlist.length === 0 && (
            <View style={styles.centerContent}>
              <Text style={styles.emptyStateEmoji}>⭐</Text>
              <Text style={styles.emptyStateText}>Your watchlist is empty</Text>
              <Text style={styles.emptyStateHint}>Search for stocks and tap the star to add them</Text>
            </View>
          )}

          {!isLoadingWatchlist && watchlist.length > 0 && (
            <FlatList
              data={watchlist}
              keyExtractor={(item) => item.symbol}
              renderItem={renderWatchlistItem}
              style={styles.resultsList}
              contentContainerStyle={styles.resultsContent}
              refreshing={isLoadingWatchlist}
              onRefresh={loadWatchlist}
            />
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profilePicture: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  greeting: {
    fontSize: 16,
    color: '#ffffff',
  },
  logoutText: {
    fontSize: 14,
    color: '#ff6b6b',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 15,
    gap: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2a2a4e',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#4a9eff',
  },
  tabText: {
    fontSize: 14,
    color: '#888888',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#ffffff',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#2a2a4e',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
  },
  searchButton: {
    backgroundColor: '#4a9eff',
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#a0a0a0',
  },
  errorText: {
    fontSize: 16,
    color: '#ff6b6b',
    textAlign: 'center',
  },
  emptyStateEmoji: {
    fontSize: 60,
    marginBottom: 20,
  },
  emptyStateText: {
    fontSize: 18,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#888888',
    textAlign: 'center',
  },
  resultsList: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  stockItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2a2a4e',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  stockInfo: {
    flex: 1,
    marginRight: 10,
  },
  stockSymbol: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4a9eff',
  },
  stockName: {
    fontSize: 14,
    color: '#a0a0a0',
    marginTop: 2,
  },
  stockType: {
    fontSize: 12,
    color: '#888888',
    backgroundColor: '#1a1a2e',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  watchlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a4e',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  watchlistInfo: {
    flex: 1,
  },
  watchlistPriceContainer: {
    alignItems: 'flex-end',
    marginRight: 15,
  },
  watchlistPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  watchlistChange: {
    fontSize: 12,
    marginTop: 2,
  },
  removeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#3a3a5e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#ff6b6b',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
