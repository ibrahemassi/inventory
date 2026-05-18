import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../services/supabase';
import toast from 'react-hot-toast';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  clearStuckSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_CACHE_KEY = 'inv_manager_user_cache';

export function AuthProvider({ children }: { children: ReactNode }) {
  // Initialize user from cache for instant loading
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem(USER_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  });
  
  // If we have a cached user, we can start with loading: false to show the UI immediately
  const [loading, setLoading] = useState(!localStorage.getItem(USER_CACHE_KEY));

  const fetchProfile = async (sessionUser: any) => {
    if (!sessionUser) return null;
    
    try {
      // Create a promise for the profile fetch
      const profilePromise = supabase
        .from('profiles')
        .select('role')
        .eq('id', sessionUser.id)
        .single();

      // Create a timeout promise (3 seconds)
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 3000)
      );

      // Race them!
      const result: any = await Promise.race([profilePromise, timeoutPromise]);
      const data = result.data;
      
      const userData: User = {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0],
        role: data?.role || 'user'
      };

      // Cache the result
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
      return userData;
    } catch (err) {
      console.warn('Profile fetch slow or failed, using basic info');
      const basicData: User = {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0],
        role: user?.role || 'user' // Keep existing role if available
      };
      return basicData;
    }
  };

  useEffect(() => {
    let mounted = true;

    const initSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (mounted) {
          if (session?.user) {
            const userData = await fetchProfile(session.user);
            setUser(userData);
          } else {
            setUser(null);
            localStorage.removeItem(USER_CACHE_KEY);
          }
        }
      } catch (err) {
        console.error('Session init error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;

      if (session?.user) {
        const userData = await fetchProfile(session.user);
        setUser(userData);
      } else {
        setUser(null);
        localStorage.removeItem(USER_CACHE_KEY);
      }
      
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    try {
      localStorage.removeItem(USER_CACHE_KEY);
      await supabase.auth.signOut();
      setUser(null);
      toast.success('Signed out successfully');
    } catch (err) {
      setUser(null);
      toast.error('Signed out locally');
    }
  };

  const clearStuckSession = async () => {
    localStorage.clear();
    await supabase.auth.signOut();
    setUser(null);
    window.location.reload();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signOut, clearStuckSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
