import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { isAdminEmail } from '../config/admins';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'student' | 'owner' | 'admin';
  createdAt: string;
}

export function useAuth() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        const adminAccess = isAdminEmail(firebaseUser.email);
        const docRef = doc(db, 'users', firebaseUser.uid);

        try {
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;

            // Override role in memory based on the admins.ts list — source of truth
            if (adminAccess) {
              data.role = 'admin';
            }

            // Best-effort: persist the admin role to Firestore (may fail if rules block it)
            if (adminAccess && docSnap.data().role !== 'admin') {
              try {
                await updateDoc(docRef, { role: 'admin' });
              } catch {
                // Rules may block this until the admin list is deployed.
                // The in-memory role is already correct so the portal still works.
              }
            }

            setProfile(data);
          } else {
            // New user — determine role from the admins list
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'User',
              role: adminAccess ? 'admin' : 'student',
              createdAt: new Date().toISOString(),
            };

            // Best-effort: write to Firestore (may fail on first deploy if rules are strict)
            try {
              await setDoc(docRef, newProfile);
            } catch {
              // Firestore write blocked by rules — profile still works in memory
            }

            setProfile(newProfile);
          }
        } catch (err) {
          console.error('Auth profile error:', err);

          // Fallback: build a minimal profile from the Firebase Auth token
          // so the app isn't stuck on a blank screen
          const fallbackProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'User',
            role: adminAccess ? 'admin' : 'student',
            createdAt: new Date().toISOString(),
          };
          setProfile(fallbackProfile);
        }
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return { user, profile, loading };
}
