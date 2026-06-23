
'use client';

import { usePathname } from "next/navigation";
import { AppHeader } from "./app-header";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const noHeaderPaths = ["/login", "/signup", "/reset-password"];
  const showHeader = !noHeaderPaths.includes(pathname);

  return (
    <div className="flex min-h-screen w-full flex-col">
      {showHeader && <AppHeader />}
      <main className="flex flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
