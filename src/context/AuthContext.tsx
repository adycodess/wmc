import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  logOutUser,
  testConnection,
} from '../lib/firebase';
import {
  findParticipantByVerifiedPhone,
  getUserProfile,
  saveUserProfile,
} from '../lib/firestoreService';
import type { AdminRole, UserProfile } from '../lib/types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  adminRole: AdminRole | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isEventAdmin: boolean;
  isContentEditor: boolean;
  isPhoneVerifiedUser: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadUserDetails = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setAdminRole(null);
      return;
    }

    // Resolve admin role from verified bootstrapped email or /admins/{uid}
    let resolvedRole: AdminRole | null = null;
    if (
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase()
    ) {
      resolvedRole = 'super_admin';
    } else {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (adminSnap.exists()) {
          resolvedRole = adminSnap.data().role as AdminRole;
        }
      } catch {
        resolvedRole = null;
      }
    }
    setAdminRole(resolvedRole);

    // Load or initialize profile
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        setProfile(existing);
      } else {
        // Check if this verified phone number already has a pre-created profile from the 3 databases
        const preExisting = firebaseUser.phoneNumber
          ? await findParticipantByVerifiedPhone(firebaseUser.phoneNumber)
          : null;

        const created = await saveUserProfile(
          firebaseUser.uid,
          {
            fullName:
              preExisting?.fullName ||
              firebaseUser.displayName ||
              (firebaseUser.phoneNumber ? `Member ${firebaseUser.phoneNumber.slice(-4)}` : 'Club Member'),
            email: preExisting?.email || firebaseUser.email || '',
            phone: preExisting?.phone || firebaseUser.phoneNumber || '',
            phoneVerified: Boolean(firebaseUser.phoneNumber),
            college: preExisting?.college || 'Scottish Church College',
            department: preExisting?.department || '',
            yearSemester: preExisting?.yearSemester || '',
            instrument: '',
            genres: '',
            bio: '',
            photoUrl: firebaseUser.photoURL ?? '',
            publicDirectoryOptIn: false,
          },
          Boolean(firebaseUser.phoneNumber),
        );
        setProfile(created);
      }
    } catch (error) {
      console.warn('Could not load user profile:', error);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadUserDetails(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserDetails]);

  const refreshProfile = useCallback(async () => {
    await loadUserDetails(auth.currentUser);
  }, [loadUserDetails]);

  const handleSignOut = useCallback(async () => {
    await logOutUser();
    setUser(null);
    setProfile(null);
    setAdminRole(null);
  }, []);

  const isSuperAdmin = adminRole === 'super_admin';
  const isEventAdmin = isSuperAdmin || adminRole === 'event_admin';
  const isContentEditor = isEventAdmin || adminRole === 'content_editor';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        adminRole,
        isAdmin: adminRole !== null,
        isSuperAdmin,
        isEventAdmin,
        isContentEditor,
        isPhoneVerifiedUser: Boolean(user?.phoneNumber),
        refreshProfile,
        signOut: handleSignOut,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
