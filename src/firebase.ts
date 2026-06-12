import { initializeApp } from "firebase/app";

import { getAuth } from "firebase/auth";

import { getFirestore } from "firebase/firestore";

const firebaseConfig = {

  apiKey: "AIzaSyCVjNbSrrmi9V-ifF6t4LKx4KfvXUGlzPM",

  authDomain:
    "ecotrack-19fd2.firebaseapp.com",

  projectId:
    "ecotrack-19fd2",

  storageBucket:
    "ecotrack-19fd2.firebasestorage.app",

  messagingSenderId:
    "1048499469564",

  appId:
    "1:1048499469564:web:a4332260ae4a938ed22b79",

};

const app =
  initializeApp(firebaseConfig);

export const auth =
  getAuth(app);

export const db =
  getFirestore(app);