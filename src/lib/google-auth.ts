'use client';

import type { FirebaseUser } from '@/lib/types';
import { firebaseConfig } from '@/firebase/config';

// The scopes required for Google Drive and Sheets API access.
const GAPI_SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets';

// In-memory cache for the access token.
let cachedToken: { token: string; expiry: number } | null = null;

/**
 * Gets a Google OAuth2 access token for the currently signed-in Firebase user.
 * This function will trigger a Google Sign-In popup if the user has not yet
 * granted the required permissions or if the cached token is expired.
 *
 * @param user The authenticated Firebase user object.
 * @param silent If true, it will not trigger a popup and will throw an error if a valid cached token isn't available.
 * @returns A promise that resolves with the access token.
 * @throws An error if authentication is required but silent mode is enabled, or if the user denies permission.
 */
export async function getGoogleAccessToken(user: FirebaseUser, silent = false): Promise<string> {
  if (!user) {
    throw new Error('User is not signed in.');
  }

  // Check for a valid cached token
  if (cachedToken && cachedToken.expiry > Date.now()) {
    return cachedToken.token;
  }
  
  // The Google Identity Services client is loaded by a script tag in layout.tsx.
  // We need to wait for it to be available on the window object.
  const gis = (window as any).google?.accounts;
  if (!gis) {
      // Retry after a short delay if the script hasn't loaded yet.
      await new Promise(resolve => setTimeout(resolve, 500));
      const gisRetry = (window as any).google?.accounts;
      if (!gisRetry) {
        throw new Error("Google Identity Services script not loaded. Cannot authenticate.");
      }
      return getGoogleAccessToken(user, silent);
  }
  
  const googleClientId = firebaseConfig.googleClientId;
  if (!googleClientId) {
      throw new Error("Google Client ID is not configured in firebase/config.ts");
  }


  return new Promise((resolve, reject) => {
    try {
      const tokenClient = gis.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: GAPI_SCOPES,
          prompt: silent ? 'none' : '', // Use 'none' for silent checks, '' for explicit user interaction
          callback: (tokenResponse: any) => {
              if (tokenResponse && tokenResponse.access_token) {
                  const expiry = Date.now() + (tokenResponse.expires_in * 1000);
                  cachedToken = { token: tokenResponse.access_token, expiry };
                  resolve(tokenResponse.access_token);
              } else {
                  // This can happen if the user closes the popup.
                  reject(new Error('Permission denied or an unknown error occurred.'));
              }
          },
          error_callback: (error: any) => {
              console.error("Google Auth Error:", error);
               if (error.type === 'popup_closed') {
                    reject(new Error('Authentication cancelled. The popup was closed.'));
               } else if (error.type === 'token_request_failed' && silent) {
                    reject(new Error("UNAUTHENTICATED: No active session or permissions granted."));
               }
               else {
                    reject(new Error(`Permission denied. ${error.message || 'Please try again.'}`));
               }
          }
      });

      // Request the access token. This will show a popup if necessary and if prompt is not 'none'.
      tokenClient.requestAccessToken();

    } catch (err: any) {
        console.error("GSI Client Init Error:", err);
        reject(new Error('Failed to initialize Google authentication client.'));
    }
  });
}
