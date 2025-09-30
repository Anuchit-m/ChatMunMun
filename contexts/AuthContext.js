import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebaseConfig';
import { listenToUserProfile} from '../services/userService'; // Import userService

// Create Auth Context
const AuthContext = createContext({});

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // Firebase Auth user object
  const [userProfile, setUserProfile] = useState(null); //Firestore user profile
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Login function
  const login = async (email, password) => {
    try {
      setError(null);
      setLoading(true);
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      console.log('Login successful:', user.uid);
      return { success: true, user };
      
    } catch (error) {
      console.error('Login error:', error);
      setError(error.message);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  // Signup function
  const signup = async (email, password, username) => {
    try {
      setError(null);
      setLoading(true);
      
      // Create user with Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      console.log('User created in Auth:', user.uid);
      
      // Create user profile document in Firestore
      try {
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          username: username,
          displayName: username,
          profileImageUrl: null,
          createdAt: new Date().toISOString(),
          lastUsernameChange: new Date().toISOString(),
        });
        console.log('User profile created in Firestore');
      } catch (firestoreError) {
        console.warn('Firestore write failed, but user account created:', firestoreError);
        // Auth account was created successfully, continue anyway
      }
      
      console.log('Signup successful:', user.uid);
      return { success: true, user };
      
    } catch (error) {
      console.error('Signup error:', error);
      
      // Handle specific Firebase errors
      let errorMessage = error.message;
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please use a different email or try logging in.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Please use a stronger password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format.';
      }
      
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setError(null);
      await signOut(auth);
      console.log('Logout successful');
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      setError(error.message);
      return { success: false, error: error.message };
    }
  };

  // Add this function after the logout function
  const createMissingUserProfile = async (user) => {
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        username: user.email?.split('@')[0] || 'user',
        displayName: user.email?.split('@')[0] || 'User',
        profileImageUrl: null,
        createdAt: new Date().toISOString(),
        lastUsernameChange: new Date().toISOString(),
      });
      console.log('Missing user profile created for:', user.uid);
    } catch (error) {
      console.error('Error creating missing user profile:', error);
    }
  };

  // Listen for authentication state changes
  useEffect(() => {
    let unsubscribeProfile = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      
      // If user logs out, clear profile and stop listening
      if (!currentUser) {
        setUserProfile(null);
        if (unsubscribeProfile) unsubscribeProfile();
        setLoading(false);
        return;
      }
      
      // If user logs in, start listening to their profile
      console.log('User signed in, fetching profile for:', currentUser.uid);
      unsubscribeProfile = listenToUserProfile(currentUser.uid, async (profile) => {
        if (profile) {
          setUserProfile(profile);
          console.log('User profile updated:', profile?.username);
        } else {
          // Profile doesn't exist, create it
          console.log('User profile not found, creating one...');
          await createMissingUserProfile(currentUser);
          // The listener will automatically pick up the new profile
        }
        setLoading(false);
      });
    });

    // Cleanup subscriptions on unmount
    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const value = {
    user,
    userProfile,
    loading,
    error,
    login,
    signup,
    logout,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
