# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Connecting Backend Services

This application uses `SERVICE_ACCOUNT_KEY` for Firebase backend operations and a **Gmail account** (`GMAIL_USER` + `GMAIL_APP_PASSWORD`) for sending password-reset and credential emails. The app also supports **Google SSO** sign-in. All keys are optional in local development — the app falls back to mock data and simulated email when they are absent.

### `SERVICE_ACCOUNT_KEY` (For Firebase)

This key allows the application's backend to securely communicate with your Firebase project (e.g., to create and manage agent accounts in Firebase Authentication).

1.  **Go to the Firebase Console**: Open [https://console.firebase.google.com/](https://console.firebase.google.com/) and select your project.
2.  **Navigate to Service Accounts**: Click the gear icon **(⚙️)** next to "Project Overview", select **Project settings**, and go to the **Service accounts** tab.
3.  **Generate New Private Key**: Click the **Generate new private key** button, then confirm by clicking **Generate key**. A JSON file will be downloaded.
4.  **Copy and Paste**: Open the downloaded file, copy the entire JSON content, and paste it as the value for `SERVICE_ACCOUNT_KEY` in your `.env` file. The entire JSON object must be on a single line.

### Gmail (For Emails)

Emails (password resets, agent welcome/credential invitations) are sent through a Gmail account via SMTP.

1.  **Enable 2-Step Verification** on the Google account you want to send from.
2.  **Create an App Password**: Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), generate a 16-character app password.
3.  **Set env vars** in `.env`:
    - `GMAIL_USER` — the sending Gmail address (e.g. `you@gmail.com`)
    - `GMAIL_APP_PASSWORD` — the 16-char app password (no spaces)
    - `GMAIL_FROM_NAME` — optional display name (default `Alef Agent AI`)

### Google SSO

To enable "Sign in with Google", open the Firebase Console → **Authentication → Sign-in method**, and enable the **Google** provider. Add your dev/prod domains to the authorized domains list.

Once these keys are in place, restart your development server to load the new environment variables.
