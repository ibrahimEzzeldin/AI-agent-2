import { requireRole } from '@/lib/auth';

// Server guard: only Admins may access user management.
export default async function UsersLayout({ children }: { children: React.ReactNode }) {
  await requireRole(['Admin']);
  return <>{children}</>;
}
