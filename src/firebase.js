
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDyci8s_JxT6Dl4S6xDumwQDE15oFod3ic",
  authDomain: "lawbuddy-b9ceb.firebaseapp.com",
  projectId: "lawbuddy-b9ceb",
  storageBucket: "lawbuddy-b9ceb.firebasestorage.app",
  messagingSenderId: "846901059613",
  appId: "1:846901059613:web:4313f7bbcb09a61de726f4"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
