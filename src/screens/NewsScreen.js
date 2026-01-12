// src/screens/NewsScreen.js
// News screen showing AI-summarized news for portfolio and watchlist stocks

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Image,
  RefreshControl,
  Linking,
  Animated,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { getNewsForSymbols, generateAISummary, generateMarketSummary, formatRelativeTime } from '../services/newsService';
import { getWatchlist } from '../services/watchlistService';
import { getPortfolio } from '../services/portfolioService';

export default function NewsScreen({ navigation, user, setUser }) {
  const [news, setNews] = useState([]);
  const [marketSummary, setMarketSummary] = useState('');
  const [symbols, setSymbols] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [expandedArticle, setExpandedArticle] = useState(null);
  const [aiSummaries, setAiSummaries] = useState({});
  const [loadingAiSummary, setLoadingAiSummary] = useState({});

  // Reload when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadNews();
    }, [user?.id])
  );

  const loadNews = async () => {
    if (!user?.id) return;

    try {
      // Get symbols from both watchlist and portfolio
      const [watchlist, portfolio] = await Promise.all([
        getWatchlist(user.id),
        getPortfolio(user.id),
      ]);

      const watchlistSymbols = watchlist.map(item => item.symbol);
      const portfolioSymbols = portfolio.map(item => item.symbol);
      
      // Combine and deduplicate symbols
      const allSymbols = [...new Set([...watchlistSymbols, ...portfolioSymbols])];
      setSymbols(allSymbols);

      if (allSymbols.length === 0) {
        setNews([]);
        setMarketSummary('');
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      // Fetch news for all symbols
      const articles = await getNewsForSymbols(allSymbols);
      setNews(articles);

      // Generate market summary
      setIsLoadingSummary(true);
      const summary = await generateMarketSummary(articles, allSymbols);
      setMarketSummary(summary);
      setIsLoadingSummary(false);

    } catch (err) {
      console.error('Error loading news:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setAiSummaries({}); // Clear cached summaries
    loadNews();
  };

  const handleArticlePress = async (article) => {
    if (expandedArticle === article.id) {
      setExpandedArticle(null);
      return;
    }

    setExpandedArticle(article.id);

    // Generate AI summary if not already cached
    if (!aiSummaries[article.id] && !loadingAiSummary[article.id]) {
      setLoadingAiSummary(prev => ({ ...prev, [article.id]: true }));
      
      try {
        const summary = await generateAISummary(article);
        setAiSummaries(prev => ({ ...prev, [article.id]: summary }));
      } catch (err) {
        console.error('Error generating summary:', err);
      } finally {
        setLoadingAiSummary(prev => ({ ...prev, [article.id]: false }));
      }
    }
  };

  const handleOpenArticle = (url) => {
    Linking.openURL(url);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const renderNewsItem = ({ item, index }) => {
    const isExpanded = expandedArticle === item.id;
    const aiSummary = aiSummaries[item.id];
    const isLoadingThisSummary = loadingAiSummary[item.id];

    return (
      <TouchableOpacity
        style={styles.newsItem}
        onPress={() => handleArticlePress(item)}
        activeOpacity={0.8}
      >
        {/* Header Row */}
        <View style={styles.newsHeader}>
          <View style={styles.symbolBadge}>
            <Text style={styles.symbolBadgeText}>{item.symbol}</Text>
          </View>
          <Text style={styles.newsTime}>{formatRelativeTime(item.datetime)}</Text>
        </View>

        {/* Content Row */}
        <View style={styles.newsContent}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.newsImage} />
          ) : (
            <View style={styles.newsImagePlaceholder}>
              <Text style={styles.newsImagePlaceholderText}>📰</Text>
            </View>
          )}
          
          <View style={styles.newsTextContainer}>
            <Text style={styles.newsHeadline} numberOfLines={isExpanded ? undefined : 2}>
              {item.headline}
            </Text>
            <Text style={styles.newsSource}>{item.source}</Text>
          </View>
        </View>

        {/* Expanded Content */}
        {isExpanded && (
          <View style={styles.expandedContent}>
            {/* AI Summary Section */}
            <View style={styles.aiSummaryContainer}>
              <View style={styles.aiSummaryHeader}>
                <Text style={styles.aiSummaryIcon}>✨</Text>
                <Text style={styles.aiSummaryLabel}>AI Summary</Text>
              </View>
              
              {isLoadingThisSummary ? (
                <View style={styles.aiSummaryLoading}>
                  <ActivityIndicator size="small" color="#4a9eff" />
                  <Text style={styles.aiSummaryLoadingText}>Generating summary...</Text>
                </View>
              ) : (
                <Text style={styles.aiSummaryText}>
                  {aiSummary || item.summary || 'No summary available.'}
                </Text>
              )}
            </View>

            {/* Read Full Article Button */}
            <TouchableOpacity
              style={styles.readMoreButton}
              onPress={() => handleOpenArticle(item.url)}
            >
              <Text style={styles.readMoreButtonText}>Read Full Article →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Expand Indicator */}
        <View style={styles.expandIndicator}>
          <Text style={styles.expandIndicatorText}>
            {isExpanded ? '▲ Collapse' : '▼ Tap for AI Summary'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.headerSection}>
      {/* Market Summary Card */}
      {symbols.length > 0 && (
        <View style={styles.marketSummaryCard}>
          <View style={styles.marketSummaryHeader}>
            <Text style={styles.marketSummaryIcon}>🤖</Text>
            <Text style={styles.marketSummaryTitle}>AI Market Brief</Text>
          </View>
          
          {isLoadingSummary ? (
            <View style={styles.marketSummaryLoading}>
              <ActivityIndicator size="small" color="#4a9eff" />
              <Text style={styles.marketSummaryLoadingText}>
                Analyzing your portfolio news...
              </Text>
            </View>
          ) : (
            <Text style={styles.marketSummaryText}>{marketSummary}</Text>
          )}

          <View style={styles.symbolsList}>
            <Text style={styles.symbolsListLabel}>Tracking: </Text>
            {symbols.slice(0, 5).map((symbol, index) => (
              <View key={symbol} style={styles.symbolChip}>
                <Text style={styles.symbolChipText}>{symbol}</Text>
              </View>
            ))}
            {symbols.length > 5 && (
              <Text style={styles.symbolsMore}>+{symbols.length - 5} more</Text>
            )}
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Latest News</Text>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#4a9eff" />
          <Text style={styles.loadingText}>Loading news...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerGreeting}>Market</Text>
            <Text style={styles.headerName}>News</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.profileButton}>
            {user?.picture ? (
              <Image source={{ uri: user.picture }} style={styles.profilePicture} />
            ) : (
              <View style={styles.profilePlaceholder}>
                <Text style={styles.profilePlaceholderText}>
                  {(user?.name || 'U').charAt(0)}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      {symbols.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyStateIcon}>
            <Text style={styles.emptyStateEmoji}>📰</Text>
          </View>
          <Text style={styles.emptyStateText}>No Stocks to Track</Text>
          <Text style={styles.emptyStateHint}>
            Add stocks to your watchlist or portfolio to see personalized news
          </Text>
        </View>
      ) : news.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyStateIcon}>
            <Text style={styles.emptyStateEmoji}>📭</Text>
          </View>
          <Text style={styles.emptyStateText}>No Recent News</Text>
          <Text style={styles.emptyStateHint}>
            Check back later for updates on your stocks
          </Text>
        </View>
      ) : (
        <FlatList
          data={news}
          keyExtractor={(item) => item.id?.toString() || item.headline}
          renderItem={renderNewsItem}
          ListHeaderComponent={renderHeader}
          style={styles.newsList}
          contentContainerStyle={styles.newsListContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor="#4a9eff"
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0d1a',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#888888',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerGreeting: {
    fontSize: 14,
    color: '#888888',
  },
  headerName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 2,
  },
  profileButton: {
    padding: 2,
  },
  profilePicture: {
    width: 45,
    height: 45,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: '#4a9eff',
  },
  profilePlaceholder: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: '#4a9eff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profilePlaceholderText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerSection: {
    marginBottom: 10,
  },
  marketSummaryCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a4e',
  },
  marketSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  marketSummaryIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  marketSummaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4a9eff',
  },
  marketSummaryLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  marketSummaryLoadingText: {
    marginLeft: 10,
    color: '#888888',
    fontSize: 14,
  },
  marketSummaryText: {
    fontSize: 15,
    color: '#ffffff',
    lineHeight: 22,
  },
  symbolsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#2a2a4e',
  },
  symbolsListLabel: {
    fontSize: 12,
    color: '#888888',
    marginRight: 8,
  },
  symbolChip: {
    backgroundColor: '#2a2a4e',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  symbolChipText: {
    fontSize: 12,
    color: '#4a9eff',
    fontWeight: '600',
  },
  symbolsMore: {
    fontSize: 12,
    color: '#888888',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
  },
  newsList: {
    flex: 1,
  },
  newsListContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  newsItem: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
  },
  newsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  symbolBadge: {
    backgroundColor: '#4a9eff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  symbolBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  newsTime: {
    fontSize: 12,
    color: '#888888',
  },
  newsContent: {
    flexDirection: 'row',
  },
  newsImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 12,
  },
  newsImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#2a2a4e',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  newsImagePlaceholderText: {
    fontSize: 30,
  },
  newsTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  newsHeadline: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    lineHeight: 20,
    marginBottom: 6,
  },
  newsSource: {
    fontSize: 12,
    color: '#888888',
  },
  expandedContent: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#2a2a4e',
  },
  aiSummaryContainer: {
    backgroundColor: '#0d0d1a',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  aiSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  aiSummaryIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  aiSummaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4a9eff',
  },
  aiSummaryLoading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiSummaryLoadingText: {
    marginLeft: 10,
    color: '#888888',
    fontSize: 13,
  },
  aiSummaryText: {
    fontSize: 14,
    color: '#ffffff',
    lineHeight: 21,
  },
  readMoreButton: {
    backgroundColor: '#2a2a4e',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  readMoreButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4a9eff',
  },
  expandIndicator: {
    marginTop: 12,
    alignItems: 'center',
  },
  expandIndicatorText: {
    fontSize: 11,
    color: '#666666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
  },
  emptyStateEmoji: {
    fontSize: 55,
  },
  emptyStateText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
  },
  emptyStateHint: {
    fontSize: 15,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 22,
  },
});
