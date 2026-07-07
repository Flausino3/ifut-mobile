import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme';
import type { AppStackParamList, AuthStackParamList } from './types';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ChampionshipsScreen from '../screens/ChampionshipsScreen';
import ChampionshipDetailScreen from '../screens/ChampionshipDetailScreen';

const Stack = createNativeStackNavigator<AppStackParamList>();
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
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) return <SessionSplash />;

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated ? (
        <Stack.Navigator screenOptions={screenOptions}>
          <Stack.Screen
            name="Championships"
            component={ChampionshipsScreen}
            options={{ title: 'Campeonatos' }}
          />
          <Stack.Screen
            name="ChampionshipDetail"
            component={ChampionshipDetailScreen}
            options={({ route }) => ({ title: route.params?.name || 'Detalhe' })}
          />
        </Stack.Navigator>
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
