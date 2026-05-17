// src/services/firebase.js
// Projeto: recebimentos-e3c05

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC0dAVgoEr277L8YBx3ET5h2D-k4wi0Trg",
  authDomain: "recebimentos-e3c05.firebaseapp.com",
  projectId: "recebimentos-e3c05",
  storageBucket: "recebimentos-e3c05.firebasestorage.app",
  messagingSenderId: "450920509723",
  appId: "1:450920509723:web:2a9dc40bdd7e79fdf563be"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
