// src/screens/AddHoldingScreen.js
// Screen to search for a stock and add it to the portfolio

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';

import { searchStocks, getStockQuote } from '../services/stockService';
import { addHolding } from '../services/portfolioService';

export default function AddHoldingScreen({ navigation, route }) {
  const { userId } = route.params;

  // Steps: 'search' | 'details'
  const [step, setStep] = useState('search');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Selected stock state
  const [selectedStock, setSelectedStock] = useState(null);
  const [currentPrice, setCurrentPrice] = useState(null);

  // Form state
  const [shares, setShares] = useState('');
  const [avgPrice, setAvgPrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSearch = async () => {
    if (searchQuery.trim() === '') return;

    setIsSearching(true);
    setSearchError(null);

    try {
      const results = await searchStocks(searchQuery);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError('No stocks found. Try a different search term.');
      }
    } catch (err) {
      setSearchError('Failed to search. Please try again.');
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectStock = async (stock) => {
    setSelectedStock(stock);
    setStep('details');

    // Fetch current price
    try {
      const quote = await getStockQuote(stock.symbol);
      setCurrentPrice(quote.c);
      // Pre-fill average price with current price
      if (!avgPrice) {
        setAvgPrice(quote.c?.toFixed(2) || '');
      }
    } catch (err) {
      console.error('Error fetching price:', err);
    }
  };

  const handleSave = async () => {
    // Validation
    if (!shares || parseFloat(shares) <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid number of shares.');
      return;
    }
    if (!avgPrice || parseFloat(avgPrice) <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid average price.');
      return;
    }

    setIsSaving(true);

    try {
      await addHolding(userId, {
        symbol: selectedStock.symbol,
        name: selectedStock.description,
        shares: shares,
        avgPrice: avgPrice,
        purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
      });

      navigation.goBack();
    } catch (err) {
      console.error('Error saving holding:', err);
      Alert.alert('Error', 'Failed to save holding. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderSearchResult = ({ item }) => (
    <TouchableOpacity
      style={styles.searchResultItem}
      onPress={() => handleSelectStock(item)}
      activeOpacity={0.7}
    >
      <View style={styles.resultIcon}>
        <Text style={styles.resultIconText}>{item.symbol.charAt(0)}</Text>
      </View>
      <View style={styles.resultInfo}>
        <Text style={styles.resultSymbol}>{item.symbol}</Text>
        <Text style={styles.resultName} numberOfLines={1}>{item.description}</Text>
      </View>
      <Text style={styles.resultArrow}>›</Text>
    </TouchableOpacity>
  );

  // Search step
  if (step === 'search') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.searchHeader}>
          <Text style={styles.stepTitle}>Search for a Stock</Text>
          <Text style={styles.stepSubtitle}>Find the stock you want to add to your portfolio</Text>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by symbol or company..."
              placeholderTextColor="#666666"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus
            />
          </View>
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        {isSearching && (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#4a9eff" />
          </View>
        )}

        {searchError && !isSearching && (
          <View style={styles.centerContent}>
            <Text style={styles.errorText}>{searchError}</Text>
          </View>
        )}

        {!isSearching && searchResults.length > 0 && (
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.symbol}
            renderItem={renderSearchResult}
            style={styles.resultsList}
            contentContainerStyle={styles.resultsContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        {!isSearching && searchResults.length === 0 && !searchError && (
          <View style={styles.centerContent}>
            <Text style={styles.hintText}>Enter a stock symbol or company name</Text>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // Details step
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Selected Stock Header */}
          <View style={styles.selectedStockHeader}>
            <TouchableOpacity 
              style={styles.backToSearch}
              onPress={() => setStep('search')}
            >
              <Text style={styles.backToSearchText}>← Change Stock</Text>
            </TouchableOpacity>
            
            <View style={styles.selectedStockInfo}>
              <View style={styles.selectedStockIcon}>
                <Text style={styles.selectedStockIconText}>{selectedStock?.symbol?.charAt(0)}</Text>
              </View>
              <View style={styles.selectedStockDetails}>
                <Text style={styles.selectedStockSymbol}>{selectedStock?.symbol}</Text>
                <Text style={styles.selectedStockName} numberOfLines={1}>{selectedStock?.description}</Text>
              </View>
            </View>

            {currentPrice && (
              <View style={styles.currentPriceContainer}>
                <Text style={styles.currentPriceLabel}>Current Price</Text>
                <Text style={styles.currentPriceValue}>${currentPrice.toFixed(2)}</Text>
              </View>
            )}
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Number of Shares *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 10"
                placeholderTextColor="#666666"
                value={shares}
                onChangeText={setShares}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Average Price per Share *</Text>
              <View style={styles.priceInputContainer}>
                <Text style={styles.currencySymbol}>$</Text>
                <TextInput
                  style={[styles.input, styles.priceInput]}
                  placeholder="e.g., 150.00"
                  placeholderTextColor="#666666"
                  value={avgPrice}
                  onChangeText={setAvgPrice}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Purchase Date (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#666666"
                value={purchaseDate}
                onChangeText={setPurchaseDate}
              />
            </View>

            {/* Preview */}
            {shares && avgPrice && parseFloat(shares) > 0 && parseFloat(avgPrice) > 0 && (
              <View style={styles.preview}>
                <Text style={styles.previewTitle}>Investment Summary</Text>
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>Total Cost</Text>
                  <Text style={styles.previewValue}>
                    ${(parseFloat(shares) * parseFloat(avgPrice)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                </View>
                {currentPrice && (
                  <>
                    <View style={styles.previewRow}>
                      <Text style={styles.previewLabel}>Current Value</Text>
                      <Text style={styles.previewValue}>
                        ${(parseFloat(shares) * currentPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                    </View>
                    <View style={styles.previewRow}>
                      <Text style={styles.previewLabel}>Unrealized P&L</Text>
                      <Text style={[
                        styles.previewValue,
                        { color: (currentPrice - parseFloat(avgPrice)) >= 0 ? '#4ade80' : '#f87171' }
                      ]}>
                        ${((parseFloat(shares) * currentPrice) - (parseFloat(shares) * parseFloat(avgPrice))).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Save Button */}
        <View style={styles.saveButtonContainer}>
          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.saveButtonText}>Add to Portfolio</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0d1a',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  searchHeader: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 6,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#888888',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 15,
    gap: 10,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    paddingHorizontal: 15,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#ffffff',
  },
  searchButton: {
    backgroundColor: '#4a9eff',
    paddingHorizontal: 20,
    borderRadius: 12,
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
  errorText: {
    fontSize: 16,
    color: '#ff6b6b',
    textAlign: 'center',
  },
  hintText: {
    fontSize: 16,
    color: '#888888',
    textAlign: 'center',
  },
  resultsList: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: 20,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  resultIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: '#2a2a4e',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  resultIconText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4a9eff',
  },
  resultInfo: {
    flex: 1,
  },
  resultSymbol: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  resultName: {
    fontSize: 13,
    color: '#888888',
    marginTop: 2,
  },
  resultArrow: {
    fontSize: 24,
    color: '#4a9eff',
    paddingLeft: 10,
  },
  selectedStockHeader: {
    backgroundColor: '#1a1a2e',
    margin: 20,
    borderRadius: 16,
    padding: 20,
  },
  backToSearch: {
    marginBottom: 15,
  },
  backToSearchText: {
    color: '#4a9eff',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedStockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  selectedStockIcon: {
    width: 55,
    height: 55,
    borderRadius: 14,
    backgroundColor: '#2a2a4e',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  selectedStockIconText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4a9eff',
  },
  selectedStockDetails: {
    flex: 1,
  },
  selectedStockSymbol: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  selectedStockName: {
    fontSize: 14,
    color: '#888888',
    marginTop: 2,
  },
  currentPriceContainer: {
    backgroundColor: '#2a2a4e',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currentPriceLabel: {
    fontSize: 14,
    color: '#888888',
  },
  currentPriceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4ade80',
  },
  form: {
    paddingHorizontal: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#888888',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#ffffff',
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
  },
  currencySymbol: {
    fontSize: 18,
    color: '#888888',
    paddingLeft: 16,
  },
  priceInput: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingLeft: 8,
  },
  preview: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    marginTop: 10,
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  previewLabel: {
    fontSize: 14,
    color: '#888888',
  },
  previewValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  saveButtonContainer: {
    padding: 20,
    backgroundColor: '#0d0d1a',
  },
  saveButton: {
    backgroundColor: '#4a9eff',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
});
