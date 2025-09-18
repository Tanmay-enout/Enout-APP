'use client';

import { User } from './types';

const ACCESS_KEY = 'enout_admin_access_token';
const USER_KEY = 'enout_admin_user';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ACCESS_KEY);
  } catch (error) {
    console.error('Error accessing localStorage for access token:', error);
    return null;
  }
}
export function setAccessToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!token) localStorage.removeItem(ACCESS_KEY);
    else localStorage.setItem(ACCESS_KEY, token);
  } catch (error) {
    console.error('Error setting access token:', error);
  }
}
export function getUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) as User : null;
  } catch (error) {
    console.error('Error accessing localStorage for user:', error);
    return null;
  }
}
export function setUser(user: User | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!user) localStorage.removeItem(USER_KEY);
    else localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Error setting user:', error);
  }
}
export function logout() {
  setAccessToken(null);
  setUser(null);
  if (typeof window !== 'undefined') window.location.href = '/login';
}
export function hasAdminAccess(u: User | null) {
  return !!u && (u.role === 'ADMIN' || u.role === 'HR');
}
