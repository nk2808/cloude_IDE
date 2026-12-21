import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCJDN7GnZkZN_iOHUi_sdHlIzKbgxxedyU",
  authDomain: "cloude-ide-1abb3.firebaseapp.com",
  projectId: "cloude-ide-1abb3",
  storageBucket: "cloude-ide-1abb3.firebasestorage.app",
  messagingSenderId: "36344294850",
  appId: "1:36344294850:web:eda86a77abc6930c40fa5b"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;