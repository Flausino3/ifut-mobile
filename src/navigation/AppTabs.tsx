import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme';
import type { AppTabsParamList } from './types';
import ChampionshipsStack from './ChampionshipsStack';
import TeamsStack from './TeamsStack';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator<AppTabsParamList>();

/** Ícone de aba via emoji (sem dependência de biblioteca de ícones). */
const tabIcon =
  (emoji: string) =>
  ({ color }: { color: string }) =>
    <Text style={{ fontSize: 20, color }}>{emoji}</Text>;

export default function AppTabs() {
  const { canWrite } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tab.Screen
        name="CampeonatosTab"
        component={ChampionshipsStack}
        options={{ title: 'Campeonatos', tabBarIcon: tabIcon('🏆') }}
      />
      {/* "Meus Times" só para quem pode escrever (visitante não vê). */}
      {canWrite && (
        <Tab.Screen
          name="MeusTimesTab"
          component={TeamsStack}
          options={{ title: 'Meus Times', tabBarIcon: tabIcon('⚽') }}
        />
      )}
      <Tab.Screen
        name="PerfilTab"
        component={ProfileScreen}
        options={{ title: 'Perfil', tabBarIcon: tabIcon('👤') }}
      />
    </Tab.Navigator>
  );
}
