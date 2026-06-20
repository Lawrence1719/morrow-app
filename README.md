# Morrow App

Morrow is a React Native mobile application built with Expo. It features a beautifully designed interface with day/night themes, interactive elements like a 3D globe, and a live chat feature. 

## Features

- **Interactive UI**: Fluid animations and interactions.
- **Day / Night Themes**: Smooth transition between light and dark modes.
- **Live Chat**: Real-time anonymous chat powered by Supabase.
- **Note Cards**: Add and share your thoughts.

## Tech Stack

- **Framework**: [React Native](https://reactnative.dev/) & [Expo](https://expo.dev/)
- **Styling**: [NativeWind](https://www.nativewind.dev/) (Tailwind CSS for React Native)
- **Backend / Realtime**: [Supabase](https://supabase.com/)

## Getting Started

### Prerequisites

- Node.js installed on your machine
- Expo Go app installed on your iOS or Android device (for local testing)

### Installation

1. Clone the repository and navigate to the project directory:
   ```bash
   cd morrow-app
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Set up your `.env` file with your Supabase credentials.

### Running Locally

Start the Expo development server:

```bash
npx expo start
```

Scan the QR code with the Expo Go app on your phone, or press `a` to run on an Android emulator or `i` for an iOS simulator.

## Building for Production

This project is configured to be built with Expo Application Services (EAS).

To build an Android APK:
```bash
npx eas-cli build --platform android --profile preview
```
