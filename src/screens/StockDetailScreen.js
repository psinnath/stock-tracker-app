import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Dimensions
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { getStockQuote, getCompanyProfile, getStockCandles } from '../services/stockService';
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from '../services/watchlistService';
import StockChart from '../components/StockChart';

const { width: screenWidth } = Dimensions.get('window');

const THEME = {
  bg: '#0a0c12',
  card: 'rgba(30, 41, 59, 0.4)',
  accent: '#3b82f6',
  success: '#10b981',
  danger: '#f43f5e',
  border: 'rgba(255, 255, 255, 0.06)',
  textMuted: '#64748b'
};

export default function StockDetailScreen({ route, navigation }) {
  const { symbol, name, userId } = route.params;
  const [quote, setQuote] = useState(null);
  const [profile, setProfile] = useState(null);
  const [candles, setCandles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRange, setSelectedRange] = useState('1M');
  const [inWatchlist, setInWatchlist] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [q, p, status] = await Promise.all([
        getStockQuote(symbol),
        getCompanyProfile(symbol),
        isInWatchlist(userId, symbol)
      ]);
      setQuote(q);
      setProfile(p);
      setInWatchlist(status);
      await loadChartData();
    } finally {
      setIsLoading(false);
    }
  };

  const loadChartData = async () => {
    const now = Math.floor(Date.now() / 1000);
    const from = now - (30 * 24 * 60 * 60); // simplified for 1M
    const data = await getStockCandles(symbol, 'D', from, now);
    setCandles(data || []);
  };

  const isPositive = quote?.dp >= 0;

  if (isLoading) return (
    <View style={[styles.container, styles.center]}>
      <ActivityIndicator color={THEME.accent} />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <View>
            <Text style={styles.symbolText}>{symbol}</Text>
            <Text style={styles.nameText}>{profile?.name || name}</Text>
          </View>
          <TouchableOpacity
            onPress={async () => {
              if (inWatchlist) {
                await removeFromWatchlist(userId, symbol);
              } else {
                await addToWatchlist(userId, symbol, name);
              }
              setInWatchlist(!inWatchlist);
            }}
            style={[styles.favoriteBtn, inWatchlist && styles.favoriteActive]}
          >
            <Feather name="star" size={20} color={inWatchlist ? "#fff" : THEME.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Price Hero */}
        <View style={styles.priceHero}>
          <Text style={styles.currentPrice}>${quote?.c?.toFixed(2)}</Text>
          <View style={[
            styles.changeBadge,
            {
              backgroundColor: isPositive
                ? 'rgba(16, 185, 129, 0.15)'
                : 'rgba(244, 63, 94, 0.15)'
            }
          ]}>
            <Text style={[
              styles.changeText,
              { color: isPositive ? THEME.success : THEME.danger }
            ]}>
              {isPositive ? '+' : ''}{quote?.d?.toFixed(2)} ({quote?.dp?.toFixed(2)}%)
            </Text>
          </View>
        </View>

        {/* Chart Container */}
        <View style={styles.chartContainer}>
          <View style={styles.rangeSelector}>
            {['1W', '1M', '3M', '1Y', 'ALL'].map(r => (
              <TouchableOpacity
                key={r}
                onPress={() => setSelectedRange(r)}
                style={[styles.rangeBtn, selectedRange === r && styles.rangeBtnActive]}
              >
                <Text style={[
                  styles.rangeBtnText,
                  selectedRange === r && styles.rangeBtnTextActive
                ]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.chartInner}>
            <StockChart
              data={candles}
              height={220}
              width={screenWidth - 40}
              color={isPositive ? THEME.success : THEME.danger}
            />
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <StatItem label="Open" value={quote?.o} />
          <StatItem label="High" value={quote?.h} />
          <StatItem label="Low" value={quote?.l} />
          <StatItem label="Prev. Close" value={quote?.pc} />
          <StatItem
            label="Mkt Cap"
            value={profile?.marketCapitalization ? `${(profile.marketCapitalization / 1000).toFixed(2)}B` : 'N/A'}
            isCurrency={false}
          />
          <StatItem label="Industry" value={profile?.finnhubIndustry} isCurrency={false} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const StatItem = ({ label, value, isCurrency = true }) => (
  <View style={styles.statBox}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>
      {value ? (isCurrency && typeof value === 'number' ? `$${value.toFixed(2)}` : value) : '--'}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20
  },
  symbolText: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  nameText: { color: THEME.textMuted, fontSize: 16, marginTop: 2 },
  favoriteBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border
  },
  favoriteActive: { backgroundColor: THEME.accent },
  priceHero: { paddingHorizontal: 20, marginBottom: 30 },
  currentPrice: {
    color: '#fff',
    fontSize: 44,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  },
  changeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 10
  },
  changeText: { fontWeight: '700', fontSize: 14 },
  chartContainer: {
    marginHorizontal: 20,
    backgroundColor: THEME.card,
    borderRadius: 24,
    padding: 15,
    borderWidth: 1,
    borderColor: THEME.border
  },
  rangeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 12,
    padding: 4
  },
  rangeBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  rangeBtnActive: { backgroundColor: THEME.accent },
  rangeBtnText: { color: THEME.textMuted, fontWeight: '600', fontSize: 12 },
  rangeBtnTextActive: { color: '#fff' },
  chartInner: { height: 220, overflow: 'hidden' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, marginTop: 20 },
  statBox: { width: '50%', padding: 10 },
  statLabel: {
    color: THEME.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4
  },
  statValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums']
  }
});