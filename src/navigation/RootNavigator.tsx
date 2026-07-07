import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme';
import type { AuthStackParamList } from './types';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import AppTabs from './AppTabs';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    primary: colors.primary,
  },
};

const screenOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.text,
  headerTitleStyle: { color: colors.text },
  contentStyle: { backgroundColor: colors.bg },
} as const;

/** Splash exibido enquanto verificamos a sessão salva no AsyncStorage. */
function SessionSplash() {
  return (
    <View style={styles.splash}>
      <Text style={styles.logo}>
        i<Text style={{ color: colors.primary }}>Fut</Text>
      </Text>
      <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 16 }} />
      <Text style={styles.splashText}>Carregando…</Text>
    </View>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, isGuest, initializing } = useAuth();

  if (initializing) return <SessionSplash />;

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated || isGuest ? (
        // Autenticado OU visitante → abas principais (a UI de escrita é
        // condicionada a canWrite dentro das telas).
        <AppTabs />
      ) : (
        <AuthStack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  logo: { fontSize: 44, fontWeight: '800', color: colors.text },
  splashText: { color: colors.textMuted, marginTop: 12 },
});
