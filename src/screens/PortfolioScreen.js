// src/screens/PortfolioScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet, SafeAreaView, 
  ActivityIndicator, RefreshControl, Image
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';

import { getPortfolio, removeHolding, calculatePortfolioMetrics } from '../services/portfolioService';
import { getMultipleQuotes } from '../services/stockService';

const THEME = {
  bg: '#0a0c12',
  primary: '#3b82f6',
  success: '#10b981',
  danger: '#f43f5e',
  card: 'rgba(30, 41, 59, 0.5)',
  border: 'rgba(255, 255, 255, 0.08)',
  textMuted: '#64748b'
};

export default function PortfolioScreen({ navigation, user, setUser }) {
  const [holdings, setHoldings] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadPortfolio = async () => {
    if (!user?.id) return;
    try {
      const portfolio = await getPortfolio(user.id);
      setHoldings(portfolio);

      if (portfolio.length > 0) {
        const symbols = [...new Set(portfolio.map(h => h.symbol))];
        const quotes = await getMultipleQuotes(symbols);
        setMetrics(calculatePortfolioMetrics(portfolio, quotes));
      } else {
        setMetrics(null);
      }
    } catch (err) {
      console.error('Portfolio Load Error:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPortfolio();
    }, [user?.id])
  );

  const handleAddPress = () => navigation.navigate('AddHolding', { userId: user?.id });

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.title}>Portfolio</Text>
          <Text style={styles.subtitle}>Performance Overview</Text>
        </View>
        <TouchableOpacity style={styles.plusButton} onPress={handleAddPress}>
          <Feather name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {holdings.length > 0 && (
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Value</Text>
          <Text style={styles.heroValue}>${metrics?.totalValue?.toLocaleString(undefined, {minimumFractionDigits: 2}) || '0.00'}</Text>
          <View style={[styles.pnlBadge, { backgroundColor: metrics?.totalPnl >= 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)' }]}>
            <Text style={[styles.pnlText, { color: metrics?.totalPnl >= 0 ? THEME.success : THEME.danger }]}>
              {metrics?.totalPnl >= 0 ? '▲' : '▼'} {Math.abs(metrics?.totalPnlPercent || 0).toFixed(2)}%
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  if (isLoading) return <View style={styles.loader}><ActivityIndicator color={THEME.primary}/></View>;

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={metrics?.holdings || []}
        ListHeaderComponent={renderHeader}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={loadPortfolio} tintColor={THEME.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><Feather name="pie-chart" size={40} color={THEME.textMuted}/></View>
            <Text style={styles.emptyTitle}>No Holdings Yet</Text>
            <Text style={styles.emptySubtitle}>Tap the + button to start tracking stocks.</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={handleAddPress}>
              <Text style={styles.emptyBtnText}>Add First Stock</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.holdingCard}
            onPress={() => navigation.navigate('StockDetail', { symbol: item.symbol, name: item.name, userId: user?.id })}
          >
            <View style={styles.leftRow}>
              <View style={styles.symbolIcon}><Text style={styles.symbolIconText}>{item.symbol[0]}</Text></View>
              <View>
                <Text style={styles.cardSymbol}>{item.symbol}</Text>
                <Text style={styles.cardShares}>{item.shares} shares</Text>
              </View>
            </View>
            <View style={styles.rightRow}>
              <Text style={styles.cardValue}>${item.marketValue?.toFixed(2)}</Text>
              <Text style={[styles.cardPnl, { color: item.pnl >= 0 ? THEME.success : THEME.danger }]}>
                {item.pnl >= 0 ? '+' : ''}{item.pnl?.toFixed(2)}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
      
      {/* Floating Action Button (Always Visible) */}
      <TouchableOpacity style={styles.fab} onPress={handleAddPress}>
        <Feather name="plus" size={30} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.bg },
  listContainer: { padding: 20, paddingBottom: 100 },
  headerSection: { marginBottom: 25 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  title: { color: '#fff', fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: THEME.textMuted, fontSize: 16 },
  plusButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: THEME.card, justifyContent: 'center', alignItems: 'center', borderWeight: 1, borderColor: THEME.border },
  heroCard: { backgroundColor: '#1e293b', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: THEME.border },
  heroLabel: { color: THEME.textMuted, fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  heroValue: { color: '#fff', fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  pnlBadge: { marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  pnlText: { fontWeight: 'bold', fontSize: 14 },
  holdingCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: THEME.card, padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: THEME.border },
  leftRow: { flexDirection: 'row', alignItems: 'center' },
  symbolIcon: { width: 44, height: 44, backgroundColor: '#2d3748', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  symbolIconText: { color: THEME.primary, fontWeight: 'bold', fontSize: 18 },
  cardSymbol: { color: '#fff', fontSize: 17, fontWeight: '700' },
  cardShares: { color: THEME.textMuted, fontSize: 12, marginTop: 2 },
  rightRow: { alignItems: 'flex-end' },
  cardValue: { color: '#fff', fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  cardPnl: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  fab: { position: 'absolute', bottom: 30, right: 30, width: 64, height: 64, borderRadius: 32, backgroundColor: THEME.primary, justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: THEME.primary, shadowRadius: 10, shadowOpacity: 0.3 },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: THEME.card, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { color: THEME.textMuted, fontSize: 14, textAlign: 'center', marginBottom: 25 },
  emptyBtn: { backgroundColor: THEME.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { color: '#fff', fontWeight: '700' }
});