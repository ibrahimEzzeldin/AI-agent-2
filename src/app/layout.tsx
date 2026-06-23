import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import { AppLayout } from "@/components/app-layout";
import { AgentProvider } from "@/context/agent-context";
import { ConversationProvider } from "@/context/conversation-context";


export const metadata: Metadata = {
  title: "Agent AI Assist",
  description: "Assisting agents to respond to end-users with AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter&display=swap"
          rel="stylesheet"
        ></link>
      </head>
      <body className="font-body antialiased" suppressHydrationWarning>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
          <AgentProvider>
            <ConversationProvider>
              <AppLayout>
                {children}
              </AppLayout>
            </ConversationProvider>
          </AgentProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
