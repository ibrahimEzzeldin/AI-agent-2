# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Connecting Backend Services

This application requires two environment variables to be set for full functionality: `SERVICE_ACCOUNT_KEY` for Firebase backend operations and `RESEND_API_KEY` for sending emails.

### `SERVICE_ACCOUNT_KEY` (For Firebase)

This key allows the application's backend to securely communicate with your Firebase project (e.g., to create and manage agent accounts in Firebase Authentication).

1.  **Go to the Firebase Console**: Open [https://console.firebase.google.com/](https://console.firebase.google.com/) and select your project.
2.  **Navigate to Service Accounts**: Click the gear icon **(⚙️)** next to "Project Overview", select **Project settings**, and go to the **Service accounts** tab.
3.  **Generate New Private Key**: Click the **Generate new private key** button, then confirm by clicking **Generate key**. A JSON file will be downloaded.
4.  **Copy and Paste**: Open the downloaded file, copy the entire JSON content, and paste it as the value for `SERVICE_ACCOUNT_KEY` in your `.env` file. The entire JSON object must be on a single line.

### `RESEND_API_KEY` (For Emails)

This key allows the application to send transactional emails (like agent invitations) using the Resend service.

1.  **Sign up at Resend**: Create a free account at [resend.com](https://resend.com).
2.  **Create an API Key**: Go to the "API Keys" section in your Resend dashboard and create a new key.
3.  **Copy and Paste**: Copy the generated API key and paste it as the value for `RESEND_API_KEY` in your `.env` file.

Once these keys are in place, restart your development server to load the new environment variables.
