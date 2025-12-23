# Deployment Guide

## Prerequisites
- Node.js 18+
- Firebase CLI (`npm install -g firebase-tools`)
- Vercel CLI (`npm install -g vercel`)

## Backend (Firebase)

1.  **Login**:
    ```bash
    firebase login
    ```

2.  **Initialize (First Time Only)**:
    ```bash
    firebase init
    # Select Firestore, Functions, Storage, Emulators
    ```

3.  **Deploy Functions & Rules**:
    ```bash
    npm run build --prefix functions
    firebase deploy --only functions,firestore,storage
    ```

4.  **Secrets (Production)**:
    ```bash
    firebase functions:secrets:set GEMINI_API_KEY
    ```

## Frontend (Next.js / Vercel)

1.  **Environment Variables**:
    Ensure Vercel project has the following env vars:
    - `NEXT_PUBLIC_FIREBASE_API_KEY`
    - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
    - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
    - ... (other firebase config)

2.  **Deploy**:
    ```bash
    vercel --prod
    ```

## Local Development
```bash
# Terminal 1: Firebase Emulators
firebase emulators:start

# Terminal 2: Next.js Dev Server
npm run dev
```
