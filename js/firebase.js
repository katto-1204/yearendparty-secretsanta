/* Firebase initialization (App, Auth, Cloud Firestore, Analytics) */
const FIREBASE_CONFIG = window.FIREBASE_CONFIG;

let fbApp = null;
let fbAuth = null;
let fbGoogleProvider = null;
let fbDb = null;
let fbAnalytics = null;

try {
  if (!FIREBASE_CONFIG || !FIREBASE_CONFIG.apiKey || !FIREBASE_CONFIG.projectId) {
    throw new Error('Firebase configuration is missing. Set the Firebase environment variables and rebuild.');
  }
  if (typeof firebase !== 'undefined' && firebase.initializeApp) {
    fbApp = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
    if (firebase.auth) {
      fbAuth = firebase.auth();
      fbGoogleProvider = new firebase.auth.GoogleAuthProvider();
      fbGoogleProvider.setCustomParameters({ prompt: 'select_account' });
    }
    if (firebase.firestore) {
      fbDb = firebase.firestore();
    }
    if (firebase.analytics && location.protocol.startsWith('http')) {
      try { fbAnalytics = firebase.analytics(); } catch (e) {}
    }
  }
} catch (e) {
  console.error('Firebase initialization failed:', e);
}

async function googlePopupAuth({ redirectOnBlocked = false, redirectFlow = 'signin' } = {}) {
  if (!fbAuth || !fbGoogleProvider) {
    throw { code: 'auth/unavailable', message: 'Google Sign-In is unavailable right now.' };
  }
  try {
    const res = await fbAuth.signInWithPopup(fbGoogleProvider);
    return res.user;
  } catch (error) {
    if (error.code !== 'auth/popup-blocked' || !redirectOnBlocked) throw error;
    sessionStorage.setItem('ixc_google_redirect_flow', redirectFlow);
    await fbAuth.signInWithRedirect(fbGoogleProvider);
    return null;
  }
}

function googleAuthErrorText(err) {
  const c = err && err.code;
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return '';
  if (c === 'auth/popup-blocked') return 'Popup was blocked. Please allow popups for this site and try again.';
  if (c === 'auth/unauthorized-domain') return 'This domain is not authorized in Firebase Auth. Add it under Authentication → Settings → Authorized domains.';
  if (c === 'auth/operation-not-allowed') return 'Enable Google Sign-In in Firebase Console → Authentication → Sign-in method.';
  if (c === 'auth/unavailable') return 'Firebase did not initialize. Check the FIREBASE_* environment variables in Vercel and redeploy.';
  if (c === 'auth/invalid-api-key' || c === 'auth/api-key-not-valid') return 'The Firebase API key is invalid. Check FIREBASE_API_KEY in Vercel.';
  if (c === 'auth/network-request-failed') return 'Google sign-in could not reach Firebase. Check your connection, then try again.';
  if (c === 'auth/invalid-oauth-client-id' || c === 'auth/internal-error') return 'Firebase rejected the Google OAuth setup. Check the Google provider settings in Firebase Authentication.';
  return `Could not sign in with Google${c ? ` (Firebase error: ${c})` : ''}. Check the Firebase Google provider and Vercel authorized domain.`;
}
