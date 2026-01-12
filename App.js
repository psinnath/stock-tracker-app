import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar, Platform, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather, AntDesign } from '@expo/vector-icons';
import * as Font from 'expo-font'; 

// Import screens
import CustomSplashScreen from './src/screens/SplashScreen'; 
import LoginScreen from './src/screens/LoginScreen';
import ExploreScreen from './src/screens/ExploreScreen';
import PortfolioScreen from './src/screens/PortfolioScreen';
import NewsScreen from './src/screens/NewsScreen';
import StockDetailScreen from './src/screens/StockDetailScreen';
import AddHoldingScreen from './src/screens/AddHoldingScreen';

const THEME = {
  colors: {
    background: '#0a0c12',
    card: '#1e293b',
    primary: '#3b82f6',
    text: '#ffffff',
    textDim: '#64748b',
    border: 'rgba(255, 255, 255, 0.08)',
  }
};

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ label, iconName, focused }) {
  return (
    <View style={styles.tabIconContainer}>
      <Feather 
        name={iconName} 
        size={24} 
        color={focused ? THEME.colors.primary : THEME.colors.textDim} 
      />
      <Text style={[
        styles.tabLabel, 
        { color: focused ? THEME.colors.primary : THEME.colors.textDim }
      ]}>
        {label}
      </Text>
    </View>
  );
}

function MainTabs({ user, setUser }) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen 
        name="Explore" 
        options={{ tabBarIcon: ({ focused }) => <TabIcon label="Explore" iconName="search" focused={focused} /> }} 
      >
        {(props) => <ExploreScreen {...props} user={user} setUser={setUser} />}
      </Tab.Screen>
      
      <Tab.Screen 
        name="Portfolio" 
        options={{ tabBarIcon: ({ focused }) => <TabIcon label="Portfolio" iconName="pie-chart" focused={focused} /> }} 
      >
        {(props) => <PortfolioScreen {...props} user={user} setUser={setUser} />}
      </Tab.Screen>
      
      <Tab.Screen 
        name="News" 
        options={{ tabBarIcon: ({ focused }) => <TabIcon label="News" iconName="trending-up" focused={focused} /> }} 
      >
        {(props) => <NewsScreen {...props} user={user} setUser={setUser} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  // Load fonts
  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          ...Feather.font,
          ...AntDesign.font,
        });
        setFontsLoaded(true);
      } catch (error) {
        console.log('Font loading error:', error);
        // Continue anyway - icons might not show but app will work
        setFontsLoaded(true);
      }
    }
    loadFonts();
  }, []);

  // Transition from splash after fonts load (with 2s delay for animation)
  useEffect(() => {
    if (fontsLoaded) {
      const timer = setTimeout(() => setIsReady(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [fontsLoaded]);

  // Fallback: if fonts don't load within 5 seconds, proceed anyway
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      if (!isReady) {
        console.log('Fonts took too long, proceeding anyway');
        setFontsLoaded(true); // This will trigger the transition
      }
    }, 5000);
    return () => clearTimeout(fallbackTimer);
  }, [isReady]);

  // 3. FAIL-SAFE: If fonts aren't ready, ONLY render the Splash Component.
  // This bypasses any complex navigation logic that might crash.
  if (!isReady) {
    return <CustomSplashScreen />;
  }

  // 4. Once ready, render the main app
  return (
    <View style={{ flex: 1, backgroundColor: THEME.colors.background }}>
      <NavigationContainer>
        <StatusBar barStyle="light-content" backgroundColor={THEME.colors.background} />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: THEME.colors.background },
            headerTintColor: THEME.colors.text,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: THEME.colors.background },
            headerShadowVisible: false,
            animation: 'fade',
          }}
        >
          {user === null ? (
            <Stack.Screen name="Login" options={{ headerShown: false }}>
              {(props) => <LoginScreen {...props} setUser={setUser} />}
            </Stack.Screen>
          ) : (
            <>
              <Stack.Screen name="Main" options={{ headerShown: false }}>
                {(props) => <MainTabs {...props} user={user} setUser={setUser} />}
              </Stack.Screen>
              <Stack.Screen
                name="StockDetail"
                component={StockDetailScreen}
                options={({ navigation }) => ({
                  title: '',
                  headerLeft: () => (
                    <TouchableOpacity
                      onPress={() => navigation.goBack()}
                      style={{ padding: 8, marginLeft: Platform.OS === 'web' ? 8 : 0 }}
                    >
                      <Feather name="arrow-left" size={24} color={THEME.colors.text} />
                    </TouchableOpacity>
                  ),
                })}
              />
              <Stack.Screen
                name="AddHolding"
                component={AddHoldingScreen}
                options={({ navigation }) => ({
                  presentation: 'modal',
                  title: 'Add Position',
                  headerLeft: () => (
                    <TouchableOpacity
                      onPress={() => navigation.goBack()}
                      style={{ padding: 8, marginLeft: Platform.OS === 'web' ? 8 : 0 }}
                    >
                      <Feather name="x" size={24} color={THEME.colors.text} />
                    </TouchableOpacity>
                  ),
                })}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: THEME.colors.background,
    borderTopColor: THEME.colors.border,
    height: Platform.OS === 'ios' ? 85 : 70,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
    paddingTop: 10,
    position: 'absolute',
    borderTopWidth: 1,
    elevation: 0,
    ...Platform.select({
      web: {
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        height: 70,
        paddingBottom: 15,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
      }
    })
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    width: 80,
    ...Platform.select({
      web: {
        cursor: 'pointer',
      }
    })
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
    textAlign: 'center'
  },
});