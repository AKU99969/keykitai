// Fix: Refactor to Firebase v8 compatibility/namespaced API to solve module import errors.
import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";
import { User } from './types';

// Securely initialize Firebase with environment variables for secrets,
// and hardcoded values for public configuration.
const firebaseConfig = {
  apiKey: process.env.API_KEY, // THE SECRET KEY - Read from environment
  authDomain: "keykit-da1ab.firebaseapp.com", // Public
  projectId: "keykit-da1ab", // Public
  storageBucket: "keykit-da1ab.firebasestorage.app", // Public
  messagingSenderId: "904551392977", // Public
  appId: "1:904551392977:web:2e06da6a80668999dc07f0", // Public
};

// Check only for the essential secret key
if (!firebaseConfig.apiKey) {
    const errorMsg = "Firebase API Key is missing. Please set up the API_KEY environment variable in your project's secrets.";
    console.error(errorMsg);
    // You might want to display this error in the UI as well
    // For example, by throwing an error that a top-level component can catch.
}

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

export const auth = firebase.auth();
export const db = firebase.firestore();
export const provider = new firebase.auth.GoogleAuthProvider();
export const serverTimestamp = firebase.firestore.FieldValue.serverTimestamp;

export const onAuthUserChanged = (callback: (user: User | null) => void) => {
    return auth.onAuthStateChanged((user) => {
        if (user) {
            callback({
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
            });
        } else {
            callback(null);
        }
    });
};