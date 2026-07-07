import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import type { TeamsStackParamList } from './types';
import MyTeamsScreen from '../screens/MyTeamsScreen';
import TeamDetailScreen from '../screens/TeamDetailScreen';
import TeamFormScreen from '../screens/TeamFormScreen';
import PlayerFormScreen from '../screens/PlayerFormScreen';
import RegisterTeamScreen from '../screens/RegisterTeamScreen';

const Stack = createNativeStackNavigator<TeamsStackParamList>();

const screenOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.text,
  headerTitleStyle: { color: colors.text },
  contentStyle: { backgroundColor: colors.bg },
} as const;

export default function TeamsStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="MyTeams"
        component={MyTeamsScreen}
        options={{ title: 'Meus Times' }}
      />
      <Stack.Screen
        name="TeamDetail"
        component={TeamDetailScreen}
        options={({ route }) => ({ title: route.params?.nome || 'Time' })}
      />
      <Stack.Screen
        name="TeamForm"
        component={TeamFormScreen}
        options={{ title: 'Novo time' }}
      />
      <Stack.Screen
        name="PlayerForm"
        component={PlayerFormScreen}
        options={{ title: 'Novo jogador' }}
      />
      <Stack.Screen
        name="RegisterTeam"
        component={RegisterTeamScreen}
        options={{ title: 'Inscrever em campeonato' }}
      />
    </Stack.Navigator>
  );
}
