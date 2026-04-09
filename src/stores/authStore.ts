import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Driver } from '../lib/types/database';
import type { Session, User } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  driver: Driver | null;
  isLoading: boolean;
  isInitialized: boolean;

  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  fetchDriver: () => Promise<void>;
  updateDriver: (updates: Partial<Driver>) => Promise<{ error: string | null }>;
  setSession: (session: Session | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  driver: null,
  isLoading: true,
  isInitialized: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        set({ session, user: session.user });
        await get().fetchDriver();
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
    } finally {
      set({ isLoading: false, isInitialized: true });
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ isLoading: false });
      return { error: error.message };
    }
    set({ session: data.session, user: data.user });
    await get().fetchDriver();
    set({ isLoading: false });
    return { error: null };
  },

  signUp: async (email, password, fullName) => {
    set({ isLoading: true });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: undefined,
      },
    });
    if (error) {
      set({ isLoading: false });
      return { error: error.message };
    }
    // If email confirmation is enabled, data.session will be null
    // but data.user will exist. We handle both cases.
    if (data.session) {
      set({ session: data.session, user: data.user });
      await get().fetchDriver();

      // Auto-seed demo deliveries for new driver
      if (data.user) {
        try {
          await (supabase.rpc as any)('seed_demo_deliveries', {
            target_driver_id: data.user.id,
          });
        } catch (e) {
          console.warn('Auto-seed failed (non-critical):', e);
        }
      }
    } else if (data.user && !data.session) {
      // Email confirmation blocked the session — try signing in directly
      // (our DB trigger auto-confirms emails so this should work)
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        set({ isLoading: false });
        return { error: signInError.message };
      }
      if (signInData.session) {
        set({ session: signInData.session, user: signInData.user });
        await get().fetchDriver();

        // Auto-seed demo deliveries for new driver
        if (signInData.user) {
          try {
            await (supabase.rpc as any)('seed_demo_deliveries', {
              target_driver_id: signInData.user.id,
            });
          } catch (e) {
            console.warn('Auto-seed failed (non-critical):', e);
          }
        }
      }
    }
    set({ isLoading: false });
    return { error: null };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null, driver: null });
  },

  fetchDriver: async () => {
    const { user } = get();
    if (!user) return;

    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', user.id)
      .single();

    if (!error && data) {
      set({ driver: data });
    }
  },

  updateDriver: async (updates) => {
    const { user } = get();
    if (!user) return { error: 'Not authenticated' };

    const { data, error } = await (supabase
      .from('drivers') as any)
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();

    if (error) return { error: error.message };
    set({ driver: data });
    return { error: null };
  },

  setSession: (session) => {
    set({ session, user: session?.user ?? null });
  },
}));
