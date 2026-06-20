/**
 * Global configuration settings for the Morrow mobile app.
 */

// If running in development with Expo, you can configure your host IP here or in a .env file.
// Example: EXPO_PUBLIC_API_URL=http://192.168.1.50:3000
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export const CONFIG = {
  apiBaseUrl: API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL,
};
