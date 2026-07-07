import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import type { ChampionshipsStackParamList } from './types';
import ChampionshipsScreen from '../screens/ChampionshipsScreen';
import ChampionshipDetailScreen from '../screens/ChampionshipDetailScreen';
import ChampionshipFormScreen from '../screens/ChampionshipFormScreen';

const Stack = createNativeStackNavigator<ChampionshipsStackParamList>();

const screenOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.text,
  headerTitleStyle: { color: colors.text },
  contentStyle: { backgroundColor: colors.bg },
} as const;

export default function ChampionshipsStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="ChampionshipsList"
        component={ChampionshipsScreen}
        options={{ title: 'Campeonatos' }}
      />
      <Stack.Screen
        name="ChampionshipDetail"
        component={ChampionshipDetailScreen}
        options={({ route }) => ({ title: route.params?.name || 'Detalhe' })}
      />
      <Stack.Screen
        name="ChampionshipForm"
        component={ChampionshipFormScreen}
        options={({ route }) => ({
          title: route.params?.championship ? 'Editar campeonato' : 'Novo campeonato',
        })}
      />
    </Stack.Navigator>
  );
}
