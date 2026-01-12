import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Animated,
  Dimensions,
  Keyboard,
  Alert,
  ScrollView,
  Platform
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { searchStocks, getMultipleQuotes } from '../services/stockService';
import { getWatchlist } from '../services/watchlistService';

const { width: screenWidth } = Dimensions.get('window');

const THEME = {
  bg: '#0a0c12',
  card: 'rgba(30, 41, 59, 0.5)',
  cardSolid: '#1e293b',
  accent: '#3b82f6',
  accentLight: '#60a5fa',
  success: '#10b981',
  danger: '#f43f5e',
  warning: '#f59e0b',
  border: 'rgba(255, 255, 255, 0.08)',
  textMuted: '#64748b',
  gradient1: '#1e3a8a',
  gradient2: '#3b82f6',
  gradient3: '#06b6d4'
};

// Trending stocks to show (you can make this dynamic)
const TRENDING_SYMBOLS = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA'];

export default function ExploreScreen({ navigation, user, setUser }) {
  const [activeTab, setActiveTab] = useState('home');
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Watchlist state
  const [watchlist, setWatchlist] = useState([]);
  const [watchlistQuotes, setWatchlistQuotes] = useState({});
  const [isLoadingWatchlist, setIsLoadingWatchlist] = useState(false);

  // Trending stocks state
  const [trendingQuotes, setTrendingQuotes] = useState({});
  const [isLoadingTrending, setIsLoadingTrending] = useState(true);

  // Animations on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true
      })
    ]).start();

    loadTrendingStocks();
    loadWatchlist();
  }, []);

  const loadTrendingStocks = async () => {
    setIsLoadingTrending(true);
    try {
      const quotes = await getMultipleQuotes(TRENDING_SYMBOLS);
      setTrendingQuotes(quotes);
    } catch (e) {
      console.error('Error loading trending:', e);
    } finally {
      setIsLoadingTrending(false);
    }
  };

  const loadWatchlist = async () => {
    if (!user?.id) return;
    setIsLoadingWatchlist(true);
    try {
      const list = await getWatchlist(user.id);
      setWatchlist(list);
      if (list.length > 0) {
        const symbols = list.map(i => i.symbol);
        const quotes = await getMultipleQuotes(symbols);
        setWatchlistQuotes(quotes);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingWatchlist(false);
    }
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'watchlist') loadWatchlist();

    const tabIndex = tab === 'home' ? 0 : tab === 'search' ? 1 : 2;
    Animated.spring(tabIndicatorAnim, {
      toValue: tabIndex,
      useNativeDriver: true,
      tension: 80,
      friction: 10
    }).start();
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    Keyboard.dismiss();
    setIsSearching(true);
    setSearchResults([]);

    try {
      const results = await searchStocks(searchQuery);
      setSearchResults(results || []);
    } catch (err) {
      console.error("Search failed", err);
      Alert.alert("Error", "Failed to search stocks.");
    } finally {
      setIsSearching(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Calculate market summary from trending
  const getMarketSummary = () => {
    const quotes = Object.values(trendingQuotes);
    if (quotes.length === 0) return { gainers: 0, losers: 0 };
    const gainers = quotes.filter(q => q?.dp >= 0).length;
    return { gainers, losers: quotes.length - gainers };
  };

  const marketSummary = getMarketSummary();

  // Renderers
  const renderTrendingCard = (symbol, index) => {
    const quote = trendingQuotes[symbol];
    const isPositive = quote?.dp >= 0;

    return (
      <TouchableOpacity
        key={symbol}
        style={styles.trendingCard}
        onPress={() => navigation.navigate('StockDetail', { symbol, name: symbol, userId: user?.id })}
        activeOpacity={0.8}
      >
        <View style={styles.trendingIconBox}>
          <Text style={styles.trendingIconText}>{symbol.charAt(0)}</Text>
        </View>
        <Text style={styles.trendingSymbol}>{symbol}</Text>
        <Text style={styles.trendingPrice}>${quote?.c?.toFixed(2) || '---'}</Text>
        <View style={[styles.trendingBadge, { backgroundColor: isPositive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)' }]}>
          <Feather name={isPositive ? 'trending-up' : 'trending-down'} size={12} color={isPositive ? THEME.success : THEME.danger} />
          <Text style={[styles.trendingChange, { color: isPositive ? THEME.success : THEME.danger }]}>
            {isPositive ? '+' : ''}{quote?.dp?.toFixed(2) || '0.00'}%
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSearchItem = ({ item }) => (
    <TouchableOpacity
      style={styles.glassCard}
      onPress={() => navigation.navigate('StockDetail', { symbol: item.symbol, name: item.description, userId: user?.id })}
    >
      <View style={styles.stockInfo}>
        <View style={styles.iconBox}>
          <Text style={styles.iconText}>{item.symbol ? item.symbol.charAt(0) : '?'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.symbolText}>{item.symbol}</Text>
          <Text style={styles.nameText} numberOfLines={1}>{item.description}</Text>
        </View>
        <Feather name="chevron-right" size={20} color={THEME.textMuted} />
      </View>
    </TouchableOpacity>
  );

  const renderWatchlistItem = ({ item }) => {
    const quote = watchlistQuotes[item.symbol];
    const isPositive = quote?.dp >= 0;

    return (
      <TouchableOpacity
        style={styles.glassCard}
        onPress={() => navigation.navigate('StockDetail', { symbol: item.symbol, name: item.name, userId: user?.id })}
      >
        <View style={styles.stockInfo}>
          <View style={styles.iconBox}>
            <Text style={styles.iconText}>{item.symbol.charAt(0)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.symbolText}>{item.symbol}</Text>
            <Text style={styles.nameText} numberOfLines={1}>{item.name}</Text>
          </View>
        </View>
        <View style={styles.priceInfo}>
          <Text style={styles.priceText}>${quote?.c?.toFixed(2) || '---'}</Text>
          <View style={[styles.changeBadge, { backgroundColor: isPositive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)' }]}>
            <Text style={[styles.changeText, { color: isPositive ? THEME.success : THEME.danger }]}>
              {isPositive ? '+' : ''}{quote?.dp?.toFixed(2)}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Gradient Header */}
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <LinearGradient
          colors={[THEME.gradient1, THEME.gradient2, THEME.gradient3]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroGradient}
        >
          <View style={styles.heroContent}>
            <View style={styles.heroTop}>
              <View>
                <Text style={styles.greeting}>{getGreeting()}</Text>
                <Text style={styles.userName}>{user?.firstName || 'Trader'}</Text>
              </View>
              <TouchableOpacity onPress={() => setUser(null)} style={styles.avatarBtn}>
                <Text style={styles.avatarText}>{user?.firstName?.[0] || 'U'}</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <View style={styles.statIconWrap}>
                  <Feather name="trending-up" size={16} color={THEME.success} />
                </View>
                <Text style={styles.statValue}>{marketSummary.gainers}</Text>
                <Text style={styles.statLabel}>Gainers</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconWrap, { backgroundColor: 'rgba(244, 63, 94, 0.15)' }]}>
                  <Feather name="trending-down" size={16} color={THEME.danger} />
                </View>
                <Text style={styles.statValue}>{marketSummary.losers}</Text>
                <Text style={styles.statLabel}>Losers</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconWrap, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                  <Feather name="star" size={16} color={THEME.warning} />
                </View>
                <Text style={styles.statValue}>{watchlist.length}</Text>
                <Text style={styles.statLabel}>Watchlist</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Tab Bar */}
      <View style={styles.tabWrapper}>
        <View style={styles.tabBar}>
          <Animated.View style={[styles.tabIndicator, {
            transform: [{
              translateX: tabIndicatorAnim.interpolate({
                inputRange: [0, 1, 2],
                outputRange: [4, (screenWidth - 48) / 3 + 4, ((screenWidth - 48) / 3) * 2 + 4],
              })
            }]
          }]} />
          <TouchableOpacity style={styles.tab} onPress={() => switchTab('home')}>
            <Text style={[styles.tabText, activeTab === 'home' && styles.activeTabText]}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tab} onPress={() => switchTab('search')}>
            <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>Search</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tab} onPress={() => switchTab('watchlist')}>
            <Text style={[styles.tabText, activeTab === 'watchlist' && styles.activeTabText]}>Watchlist</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* HOME TAB */}
      {activeTab === 'home' && (
        <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Trending Stocks</Text>
            <TouchableOpacity onPress={loadTrendingStocks}>
              <Feather name="refresh-cw" size={18} color={THEME.accent} />
            </TouchableOpacity>
          </View>

          {isLoadingTrending ? (
            <ActivityIndicator color={THEME.accent} style={{ marginVertical: 40 }} />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.trendingScroll}>
              {TRENDING_SYMBOLS.map((symbol, index) => renderTrendingCard(symbol, index))}
            </ScrollView>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.actionCard} onPress={() => switchTab('search')}>
              <View style={[styles.actionIcon, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <Feather name="search" size={22} color={THEME.accent} />
              </View>
              <Text style={styles.actionText}>Search Stocks</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('Portfolio')}>
              <View style={[styles.actionIcon, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Feather name="pie-chart" size={22} color={THEME.success} />
              </View>
              <Text style={styles.actionText}>View Portfolio</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('News')}>
              <View style={[styles.actionIcon, { backgroundColor: 'rgba(244, 63, 94, 0.15)' }]}>
                <Feather name="zap" size={22} color={THEME.danger} />
              </View>
              <Text style={styles.actionText}>Latest News</Text>
            </TouchableOpacity>
          </View>

          {/* Spacer for tab bar */}
          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* SEARCH TAB */}
      {activeTab === 'search' && (
        <>
          <View style={styles.searchBarWrapper}>
            <View style={styles.searchGlass}>
              <Feather name="search" size={18} color="#64748b" style={{ marginRight: 10 }} />
              <TextInput
                style={styles.input}
                placeholder="Search symbols (e.g. AAPL)..."
                placeholderTextColor="#64748b"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
                autoCapitalize="characters"
                autoCorrect={false}
              />
              {isSearching ? (
                <ActivityIndicator color={THEME.accent} size="small" />
              ) : (
                <TouchableOpacity onPress={handleSearch} style={styles.goBtn}>
                  <Feather name="arrow-right" size={18} color="#fff" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <FlatList
            data={searchResults}
            renderItem={renderSearchItem}
            contentContainerStyle={styles.listContent}
            keyExtractor={(item) => item.symbol}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Feather name="search" size={48} color={THEME.textMuted} style={{ marginBottom: 16 }} />
                <Text style={styles.emptyText}>
                  {isSearching ? 'Searching...' : 'Search for stocks by symbol or name'}
                </Text>
              </View>
            }
          />
        </>
      )}

      {/* WATCHLIST TAB */}
      {activeTab === 'watchlist' && (
        <>
          {isLoadingWatchlist ? (
            <ActivityIndicator color={THEME.accent} style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={watchlist}
              renderItem={renderWatchlistItem}
              contentContainerStyle={styles.listContent}
              keyExtractor={(item) => item.symbol}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Feather name="star" size={48} color={THEME.textMuted} style={{ marginBottom: 16 }} />
                  <Text style={styles.emptyText}>Your watchlist is empty</Text>
                  <Text style={[styles.emptyText, { fontSize: 14, marginTop: 8 }]}>
                    Search for stocks and add them to your watchlist
                  </Text>
                </View>
              }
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
    backgroundColor: THEME.bg
  },
  heroGradient: {
    paddingTop: Platform.OS === 'web' ? 20 : 10,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroContent: {},
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24
  },
  greeting: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500'
  },
  userName: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    marginTop: 2
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)'
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    backdropFilter: 'blur(10px)'
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    fontVariant: ['tabular-nums']
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
    marginTop: 2
  },

  tabWrapper: {
    paddingHorizontal: 20,
    marginTop: -14,
    marginBottom: 16
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: THEME.cardSolid,
    borderRadius: 16,
    padding: 4,
    height: 52,
    ...Platform.select({
      web: {
        boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
      }
    })
  },
  tabIndicator: {
    position: 'absolute',
    width: '31%',
    height: 44,
    top: 4,
    left: 2,
    backgroundColor: THEME.accent,
    borderRadius: 12
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  tabText: {
    color: '#94a3b8',
    fontWeight: '600',
    fontSize: 14
  },
  activeTabText: {
    color: '#fff'
  },

  scrollContent: {
    flex: 1,
    paddingHorizontal: 20
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff'
  },

  trendingScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    marginBottom: 24
  },
  trendingCard: {
    width: 140,
    backgroundColor: THEME.cardSolid,
    borderRadius: 18,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: THEME.border
  },
  trendingIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  trendingIconText: {
    color: THEME.accent,
    fontWeight: 'bold',
    fontSize: 16
  },
  trendingSymbol: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4
  },
  trendingPrice: {
    fontSize: 14,
    color: THEME.textMuted,
    fontWeight: '500',
    marginBottom: 10
  },
  trendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4
  },
  trendingChange: {
    fontSize: 12,
    fontWeight: '600'
  },

  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 24
  },
  actionCard: {
    flex: 1,
    backgroundColor: THEME.cardSolid,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center'
  },

  searchBarWrapper: {
    paddingHorizontal: 20,
    marginBottom: 15
  },
  searchGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.cardSolid,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 54,
    borderWidth: 1,
    borderColor: THEME.border
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    height: '100%',
    ...Platform.select({
      web: {
        outlineStyle: 'none'
      }
    })
  },
  goBtn: {
    backgroundColor: THEME.accent,
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center'
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 120
  },
  glassCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.cardSolid,
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.border
  },
  stockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  iconBox: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14
  },
  iconText: {
    color: THEME.accent,
    fontWeight: 'bold',
    fontSize: 18
  },
  symbolText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16
  },
  nameText: {
    color: THEME.textMuted,
    fontSize: 13,
    marginTop: 2,
    maxWidth: 150
  },
  priceInfo: {
    alignItems: 'flex-end'
  },
  priceText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
    fontVariant: ['tabular-nums']
  },
  changeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 4
  },
  changeText: {
    fontWeight: '600',
    fontSize: 13
  },

  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    paddingHorizontal: 40
  },
  emptyText: {
    color: THEME.textMuted,
    fontSize: 16,
    textAlign: 'center'
  }
});
