// src/contexts/AuthContext.js
import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

const AuthContext = createContext();

// Administradores autorizados
const ALLOWED_EMAILS = [
  'carolline.bhz@gmail.com',
  'atacadoopticomg.financeiro@gmail.com'
];

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  async function login(email, password) {
    setAuthError(null);
    if (!ALLOWED_EMAILS.includes(email.toLowerCase())) {
      throw new Error('Acesso não autorizado para este e-mail.');
    }
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function logout() {
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && ALLOWED_EMAILS.includes(user.email.toLowerCase())) {
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
        if (user) signOut(auth); // força logout se email não autorizado
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = { currentUser, login, logout, authError, setAuthError };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
