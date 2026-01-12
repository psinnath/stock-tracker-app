// src/screens/SplashScreen.js
// Animated splash screen with finance theme

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  // Animation values
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(30)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const chartOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Animated chart line values
  const line1 = useRef(new Animated.Value(0)).current;
  const line2 = useRef(new Animated.Value(0)).current;
  const line3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Sequence of animations
    Animated.sequence([
      // Logo appears and scales up
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      // Title slides up and fades in
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslate, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      // Subtitle fades in
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // Chart animation
      Animated.parallel([
        Animated.timing(chartOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.stagger(150, [
          Animated.timing(line1, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(line2, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(line3, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    // Continuous pulse animation for logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Gradient-like background effect */}
      <View style={styles.backgroundGradient} />
      <View style={styles.backgroundAccent} />
      
      {/* Floating particles effect */}
      <View style={styles.particlesContainer}>
        {[...Array(6)].map((_, i) => (
          <FloatingParticle key={i} index={i} />
        ))}
      </View>

      {/* Main content */}
      <View style={styles.content}>
        {/* Logo */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [
                { scale: Animated.multiply(logoScale, pulseAnim) },
              ],
            },
          ]}
        >
          <View style={styles.logoOuter}>
            <View style={styles.logoInner}>
              <Text style={styles.logoText}>📈</Text>
            </View>
          </View>
        </Animated.View>

        {/* Title */}
        <Animated.Text
          style={[
            styles.title,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslate }],
            },
          ]}
        >
          Stock Tracker
        </Animated.Text>

        {/* Subtitle */}
        <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
          Your portfolio, simplified
        </Animated.Text>

        {/* Animated chart visualization */}
        <Animated.View style={[styles.chartContainer, { opacity: chartOpacity }]}>
          <View style={styles.chartBars}>
            <Animated.View
              style={[
                styles.chartBar,
                styles.chartBar1,
                {
                  transform: [{ scaleY: line1 }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.chartBar,
                styles.chartBar2,
                {
                  transform: [{ scaleY: line2 }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.chartBar,
                styles.chartBar3,
                {
                  transform: [{ scaleY: line3 }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.chartBar,
                styles.chartBar4,
                {
                  transform: [{ scaleY: line1 }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.chartBar,
                styles.chartBar5,
                {
                  transform: [{ scaleY: line2 }],
                },
              ]}
            />
          </View>
        </Animated.View>
      </View>

      {/* Bottom tagline */}
      <Animated.View style={[styles.footer, { opacity: subtitleOpacity }]}>
        <Text style={styles.footerText}>Track • Analyze • Grow</Text>
      </Animated.View>
    </View>
  );
}

// Floating particle component
function FloatingParticle({ index }) {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const delay = index * 300;
    const duration = 3000 + index * 500;

    setTimeout(() => {
      Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(translateY, {
              toValue: -30,
              duration: duration,
              useNativeDriver: true,
            }),
            Animated.timing(translateY, {
              toValue: 0,
              duration: duration,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.6,
              duration: duration,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0.3,
              duration: duration,
              useNativeDriver: true,
            }),
          ]),
        ])
      ).start();
    }, delay);
  }, []);

  const positions = [
    { left: '10%', top: '20%' },
    { left: '80%', top: '15%' },
    { left: '20%', top: '70%' },
    { left: '75%', top: '65%' },
    { left: '50%', top: '30%' },
    { left: '40%', top: '80%' },
  ];

  return (
    <Animated.View
      style={[
        styles.particle,
        positions[index],
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0d1a',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.6,
    backgroundColor: '#1a1a2e',
    borderBottomLeftRadius: 100,
    borderBottomRightRadius: 100,
  },
  backgroundAccent: {
    position: 'absolute',
    top: height * 0.1,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(74, 158, 255, 0.1)',
  },
  particlesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  particle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4a9eff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    marginBottom: 30,
  },
  logoOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(74, 158, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoInner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#4a9eff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4a9eff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  logoText: {
    fontSize: 45,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#888888',
    marginBottom: 40,
    textAlign: 'center',
  },
  chartContainer: {
    width: 200,
    height: 60,
    justifyContent: 'flex-end',
  },
  chartBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 50,
    paddingHorizontal: 20,
  },
  chartBar: {
    width: 20,
    borderRadius: 4,
    transformOrigin: 'bottom',
  },
  chartBar1: {
    height: 25,
    backgroundColor: '#4a9eff',
  },
  chartBar2: {
    height: 40,
    backgroundColor: '#4ade80',
  },
  chartBar3: {
    height: 30,
    backgroundColor: '#4a9eff',
  },
  chartBar4: {
    height: 50,
    backgroundColor: '#4ade80',
  },
  chartBar5: {
    height: 35,
    backgroundColor: '#4a9eff',
  },
  footer: {
    paddingBottom: 50,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666666',
    letterSpacing: 2,
  },
});
