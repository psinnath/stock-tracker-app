// src/services/authService.js
// Handles Google Authentication for Web using OAuth popup

const WEB_CLIENT_ID = '346024976406-gbpam5090fkreoocgoi6fjj6rapok0j8.apps.googleusercontent.com';

/**
 * Sign in with Google using popup flow
 */
export async function signInWithGoogle() {
  return new Promise((resolve, reject) => {
    // Build the Google OAuth URL
    const redirectUri = window.location.origin;
    const scope = 'email profile';
    
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${WEB_CLIENT_ID}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=token` +
      `&scope=${encodeURIComponent(scope)}`;

    // Open popup
    const popup = window.open(authUrl, 'Google Sign In', 'width=500,height=600');

    // Listen for the redirect back
    const checkPopup = setInterval(async () => {
      try {
        if (popup.closed) {
          clearInterval(checkPopup);
          reject(new Error('Sign in was cancelled'));
          return;
        }

        // Check if we're back on our origin with a token
        if (popup.location.origin === window.location.origin) {
          clearInterval(checkPopup);
          
          // Extract token from URL hash
          const hash = popup.location.hash.substring(1);
          const params = new URLSearchParams(hash);
          const accessToken = params.get('access_token');
          
          popup.close();

          if (accessToken) {
            // Fetch user info
            const userInfo = await fetchGoogleUserInfo(accessToken);
            resolve(userInfo);
          } else {
            reject(new Error('No access token received'));
          }
        }
      } catch (e) {
        // Cross-origin error - popup is still on Google's domain, keep waiting
      }
    }, 500);

    // Timeout after 2 minutes
    setTimeout(() => {
      clearInterval(checkPopup);
      popup?.close();
      reject(new Error('Sign in timed out'));
    }, 120000);
  });
}

/**
 * Fetch user info from Google using the access token
 */
export async function fetchGoogleUserInfo(accessToken) {
  const response = await fetch('https://www.googleapis.com/userinfo/v2/me', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user info');
  }

  const userInfo = await response.json();

  return {
    id: userInfo.id,
    email: userInfo.email,
    name: userInfo.name,
    firstName: userInfo.given_name,
    lastName: userInfo.family_name,
    picture: userInfo.picture,
  };
}

/**
 * Sign out (just clears local state - no server-side logout needed)
 */
export function signOut() {
  // For web, we just clear the local state
  // The parent component handles setting user to null
}

// Dummy function for compatibility
export function configureGoogleSignIn() {
  // Not needed for web
}
