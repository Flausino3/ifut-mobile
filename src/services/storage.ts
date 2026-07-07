import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../config';
import type { User } from '../types';

/**
 * Wrapper do AsyncStorage.
 * Toda leitura/escrita é async/await com try/catch — nunca deixamos uma
 * falha de storage derrubar o app. Em erro, logamos e retornamos null.
 */

// ---- Token ---------------------------------------------------------------

export async function setToken(token: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.token, token);
  } catch (e) {
    console.warn('[storage] setToken falhou', e);
  }
}

export async function getToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.token);
  } catch (e) {
    console.warn('[storage] getToken falhou', e);
    return null;
  }
}

// ---- User ----------------------------------------------------------------

export async function setUser(user: User): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  } catch (e) {
    console.warn('[storage] setUser falhou', e);
  }
}

export async function getUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.user);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch (e) {
    console.warn('[storage] getUser falhou', e);
    return null;
  }
}

// ---- Auth (limpar tudo) --------------------------------------------------

export async function clearAuth(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user]);
  } catch (e) {
    console.warn('[storage] clearAuth falhou', e);
  }
}

// ---- Cache genérico ------------------------------------------------------

/** Salva qualquer dado serializável sob uma chave (cache offline). */
export async function setCache<T>(key: string, data: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn(`[storage] setCache(${key}) falhou`, e);
  }
}

/** Lê um dado do cache. Retorna null se não existir ou falhar. */
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (e) {
    console.warn(`[storage] getCache(${key}) falhou`, e);
    return null;
  }
}
