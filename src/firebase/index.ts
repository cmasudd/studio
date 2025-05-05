import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { firebaseConfig } from './config';

interface FirebaseInstances {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

let firebaseInstances: FirebaseInstances | null = null;

export function getFirebase(): FirebaseInstances {
  if (firebaseInstances) {
    return firebaseInstances;
  }

  let app: FirebaseApp;
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }

  const auth = getAuth(app);
  const firestore = getFirestore(app);

  // Connect to emulators if running in development mode
  if (process.env.NODE_ENV === 'development') {
    // Check if already connected to prevent multiple connections
    // NOTE: The Firebase SDK internal properties might change, this is a common pattern but not officially documented stable API.
    // Consider alternative checks if this breaks in future SDK versions.
    const isFirestoreEmulatorConnected = (firestore as any)._settings?.host?.includes('localhost');
    const isAuthEmulatorConnected = auth?.config?.emulator?.url !== undefined;

     if (!isFirestoreEmulatorConnected) {
        console.log('Connecting to Firestore Emulator');
        try {
           connectFirestoreEmulator(firestore, 'localhost', 8080);
        } catch (error) {
           console.error('Error connecting to Firestore Emulator:', error);
        }
     } else {
        console.log('Firestore Emulator already connected.');
     }


    if (!isAuthEmulatorConnected) {
      console.log('Connecting to Auth Emulator');
       try {
         connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
       } catch (error) {
         console.error('Error connecting to Auth Emulator:', error);
       }
    } else {
       console.log('Auth Emulator already connected.');
    }
  } else {
      console.log('Firebase Production Mode');
  }


  firebaseInstances = { app, auth, firestore };
  return firebaseInstances;
}
