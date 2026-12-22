// Firebase Web App configuration for Piggy (piggy-planner-cmtwl)
// Retrieved via: npx -y firebase-tools@latest apps:sdkconfig web 1:684631034079:web:cd92905b6df7d2562f416a

const firebaseConfig = {
  projectId: 'piggy-planner-cmtwl',
  appId: '1:684631034079:web:cd92905b6df7d2562f416a',
  storageBucket: 'piggy-planner-cmtwl.firebasestorage.app',
  apiKey: 'AIzaSyCzAfc-j3IL8feuwr7aEE8H84j5FvU9alI',
  authDomain: 'piggy-planner-cmtwl.firebaseapp.com',
  messagingSenderId: '684631034079'
};

const FIRESTORE_DATABASE_ID = 'piggy';

module.exports = {
  firebaseConfig,
  FIRESTORE_DATABASE_ID
};
