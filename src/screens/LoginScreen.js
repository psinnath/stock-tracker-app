// src/screens/LoginScreen.js
// Modern, "FinTech" style login screen

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Platform,
  Image,
  useWindowDimensions
} from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import { signInWithGoogle } from '../services/authService';

// Re-using the FinFlux theme colors for consistency
const THEME = {
  background: '#0f172a',
  card: '#1e293b',
  primary: '#3b82f6',
  text: '#f8fafc',
  textDim: '#94a3b8',
  glow: 'rgba(59, 130, 246, 0.5)',
};

export default function LoginScreen({ setUser }) {
  const [isLoading, setIsLoading] = useState(false);
  const { height: windowHeight } = useWindowDimensions();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const user = await signInWithGoogle();
      setUser(user);
    } catch (error) {
      const msg = error.message || 'Please try again.';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Sign In Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Use View on web since SafeAreaView can have issues on mobile browsers
  const Container = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <Container style={[styles.container, Platform.OS === 'web' && styles.webContainer]}>
      {/* Decorative Background Glows */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <View style={styles.contentContainer}>
        {/* HERO SECTION */}
        <View style={styles.heroSection}>
          <View style={styles.logoContainer}>
            {/* The Logo Shadow/Glow */}
            <View style={styles.logoGlow} />
            {/* The Actual Logo Image */}
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.appName}>Stock Tracker</Text>
          <Text style={styles.tagline}>
            Master the market with precision.
          </Text>
        </View>

        {/* ACTION SECTION */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={[styles.googleButton, isLoading && styles.buttonDisabled]}
            onPress={handleGoogleSignIn}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color="#000" style={{ marginRight: 10 }} />
            ) : (
              <AntDesign name="google" size={20} color="black" style={styles.icon} />
            )}
            <Text style={styles.buttonText}>
              {isLoading ? 'Connecting...' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.footerText}>
            Secure, private, and real-time.
          </Text>
        </View>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.background,
  },
  webContainer: {
    minHeight: '100vh',
    height: '100%',
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  // Ambient Background Glows
  glowTop: {
    position: 'absolute',
    top: -100,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#3b82f6',
    opacity: 0.15,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -50,
    right: -50,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#10b981',
    opacity: 0.1,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 60,
    paddingHorizontal: 24,
  },
  heroSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    position: 'relative',
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 120,
    height: 120,
    zIndex: 2,
  },
  logoGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    backgroundColor: THEME.glow,
    borderRadius: 70,
    opacity: 0.4,
    zIndex: 1,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: THEME.text,
    letterSpacing: 0.5,
    marginBottom: 8,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    color: THEME.textDim,
    textAlign: 'center',
    maxWidth: '80%',
    lineHeight: 24,
  },
  actionSection: {
    alignItems: 'center',
    width: '100%',
    paddingBottom: 20,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: 320,
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 5,
      },
      web: {
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      },
    }),
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  icon: {
    marginRight: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  footerText: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
  },
});
