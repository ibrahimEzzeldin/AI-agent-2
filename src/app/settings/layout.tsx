import { requireRole } from '@/lib/auth';

// Server guard: only Admins may access settings.
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  await requireRole(['Admin']);
  return <>{children}</>;
}
