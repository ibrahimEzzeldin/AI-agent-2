# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Connecting to Backend Services

To connect the backend of this application, you need to provide credentials for Firebase and Resend in the root `.env` file.

### 1. Firebase Service Account Key (`SERVICE_ACCOUNT_KEY`)

A service account is a special Google account that represents your application, allowing it to securely access Firebase services on the backend (like creating new agent accounts).

#### How to get the Service Account Key:

1.  **Go to the Firebase Console**: Open [https://console.firebase.google.com/](https://console.firebase.google.com/) and select your project.
2.  **Navigate to Service Accounts**: 
    *   Click the gear icon **(⚙️)** next to "Project Overview" in the top-left.
    *   Select **Project settings**.
    *   Click on the **Service accounts** tab.
3.  **Generate New Private Key**:
    *   Under the "Firebase Admin SDK" section, click the **Generate new private key** button.
    *   A confirmation dialog will appear. Click **Generate key**.
4.  **Copy the Key**:
    *   A JSON file containing your key will be downloaded. Open this file in a text editor.
    *   Copy the **entire content** of the file.
5.  **Set the Environment Variable**:
    *   Open the `.env` file in the **root** of this project.
    *   Paste the copied JSON content as the value for the `SERVICE_ACCOUNT_KEY` variable.
    *   **Important**: The entire JSON key must be on a single line.

### 2. Resend API Key (`RESEND_API_KEY`)

This application uses [Resend](https://resend.com) to send transactional emails, such as the welcome invitations for new agents.

#### How to get the Resend API Key:

1.  **Sign up for Resend**: Create a free account at [resend.com](https://resend.com).
2.  **Create API Key**: Go to the "API Keys" section in your Resend dashboard. Click "Create API Key" and give it a name (e.g., "Agent Assist App").
3.  **Copy the Key**: Copy the generated API key.
4.  **Set the Environment Variable**:
    *   Open the `.env` file in the **root** of this project.
    *   Add a new line and paste the key as the value for the `RESEND_API_KEY` variable. For example: `RESEND_API_KEY=re_YourKeyGoesHere`.

After setting these keys, restart your development server for the changes to take effect.
