import React, { useMemo } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/AuthContext';
import { SettingsProvider, useSettings } from './src/settings';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import OrderDetailScreen from './src/screens/OrderDetailScreen';
import WalletScreen from './src/screens/WalletScreen';
import RiderScreen from './src/screens/RiderScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: '#eaf1fb' }}>
      <View style={{ alignItems: 'center', paddingTop: 90 }}>
        <View style={{ width: 92, height: 92, borderRadius: 28, backgroundColor: '#f7941d', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="bicycle" size={50} color="#1b1204" />
        </View>
        <Text style={{ color: '#10223f', fontSize: 32, fontWeight: '800', marginTop: 16 }}>Dalab Delivery</Text>
        <Text style={{ color: '#10223f', fontSize: 16, marginTop: 6 }}>Fast. Reliable. On time.</Text>
      </View>
      <Image source={require('./assets/splash-rider.jpg')} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%', width: '100%' }} />
      <View style={{ position: 'absolute', bottom: 40, left: 60, right: 60, alignItems: 'center' }}>
        <View style={{ height: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)' }}>
          <View style={{ height: 4, width: '45%', borderRadius: 2, backgroundColor: '#f7941d' }} />
        </View>
        <Text style={{ color: '#ffffff', marginTop: 10, fontWeight: '700' }}>Loading...</Text>
      </View>
    </View>
  );
}

function Tabs() {
  const { isStaff } = useAuth();
  const { colors, t } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
        },
        tabBarBadgeStyle: { backgroundColor: colors.orange, color: colors.onAccent, fontWeight: '800' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons = {
            Home: ['home', 'home-outline'],
            Orders: ['time', 'time-outline'],
            Deliveries: ['bicycle', 'bicycle-outline'],
            Profile: ['person', 'person-outline'],
          };
          const [on, off] = icons[route.name];
          return <Ionicons name={focused ? on : off} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('home') }} />
      <Tab.Screen name="Orders" component={OrdersScreen} options={{ title: t('myRides') }} />
      {isStaff ? <Tab.Screen name="Deliveries" component={RiderScreen} options={{ title: t('rides') }} /> : null}
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, profile, loading } = useAuth();
  const { colors, t } = useSettings();

  if (loading) {
    return (
      <Splash />
    );
  }

  // Signed in but profile not created yet (sign-up in progress) -> wait.
  if (user && !profile) {
    return (
      <Splash />
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.header },
        headerTintColor: '#ffffff',
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800', fontSize: 18 },
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="Wallet" component={WalletScreen} options={{ headerShown: false }} />
        <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: t('rideDetails') }} />
        </>
      )}
    </Stack.Navigator>
  );
}

function Themed() {
  const { colors, isDark } = useSettings();
  const navTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: isDark,
      colors: {
        ...DefaultTheme.colors,
        background: colors.bg,
        card: colors.bg,
        text: colors.text,
        border: colors.border,
        primary: colors.orange,
      },
    }),
    [colors, isDark]
  );
  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style="light" />
      <Root />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AuthProvider>
          <Themed />
        </AuthProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
