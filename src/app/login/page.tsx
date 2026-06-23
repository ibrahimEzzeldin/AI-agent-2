
'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { createSession, devLogin } from './actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const allowDevLogin = process.env.NODE_ENV !== 'production';

const GoogleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
  </svg>
);

const BotLogo = () => (
    <svg
      viewBox="0 0 128 128"
      width="120"
      height="50"
      className="mx-auto mb-4"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0.5 }} />
        </linearGradient>
      </defs>
      <path
        fill="url(#grad1)"
        d="M83.43 15.42c-2.85-4.4-7.3-8.03-12.7-10.37-5.38-2.34-11.23-3.05-16.72-2.3-5.5.76-10.6,3.1-14.8,6.8-4.22,3.7-7.38,8.5-9.1,13.8-1.7,5.3-1.84,11.02-.4,16.42,1.43,5.4,4.4,10.2,8.5,13.88,4.1,3.68,9.2,6.07,14.7,7,5.5,1,11.22.4,16.52-1.6,5.3-2,9.9-5.6,13.3-10.4,3.4-4.8,5.4-10.5,5.8-16.4.4-5.9-1-11.9-3.8-17.23z"
      />
      <circle fill="hsl(var(--background))" cx="59.75" cy="46.38" r="7.5" />
      <circle fill="hsl(var(--background))" cx="90.25" cy="46.38" r="7.5" />
      <path
        fill="none"
        stroke="hsl(var(--background))"
        strokeWidth="4"
        strokeLinecap="round"
        d="M62 70.5q10 10 20 0"
      />
    </svg>
);

const LargeBotLogo = () => (
    <svg
      viewBox="0 0 128 128"
      width="300"
      height="300"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="largeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0.5 }} />
        </linearGradient>
      </defs>
      <path
        fill="url(#largeGrad)"
        d="M83.43 15.42c-2.85-4.4-7.3-8.03-12.7-10.37-5.38-2.34-11.23-3.05-16.72-2.3-5.5.76-10.6,3.1-14.8,6.8-4.22,3.7-7.38,8.5-9.1,13.8-1.7,5.3-1.84,11.02-.4,16.42,1.43,5.4,4.4,10.2,8.5,13.88,4.1,3.68,9.2,6.07,14.7,7,5.5,1,11.22.4,16.52-1.6,5.3-2,9.9-5.6,13.3-10.4,3.4-4.8,5.4-10.5,5.8-16.4.4-5.9-1-11.9-3.8-17.23z"
      />
      <circle fill="hsl(var(--card))" cx="59.75" cy="46.38" r="7.5" />
      <circle fill="hsl(var(--card))" cx="90.25" cy="46.38" r="7.5" />
      <path
        fill="none"
        stroke="hsl(var(--card))"
        strokeWidth="4"
        strokeLinecap="round"
        d="M62 70.5q10 10 20 0"
      />
    </svg>
)


export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectTo = searchParams.get('redirect') || '/';

  const finishLogin = () => {
    toast({ title: 'Login Successful', description: 'Redirecting to the dashboard...' });
    router.replace(redirectTo);
    router.refresh();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await cred.user.getIdToken();
      const res = await createSession(idToken);
      if (!res.ok) throw new Error(res.error || 'Could not create session.');
      finishLogin();
    } catch (err: any) {
      const code = err?.code as string | undefined;
      const message =
        code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found'
          ? 'Invalid email or password.'
          : err?.message || 'Login failed. Please try again.';
      toast({ variant: 'destructive', title: 'Login Failed', description: message });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const res = await createSession(idToken);
      if (!res.ok) throw new Error(res.error || 'Could not create session.');
      finishLogin();
    } catch (err: any) {
      const code = err?.code as string | undefined;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // user dismissed the popup; stay silent
      } else {
        toast({
          variant: 'destructive',
          title: 'Google Sign-in Failed',
          description: err?.message || 'Could not sign in with Google.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDevLogin = async () => {
    setLoading(true);
    try {
      const res = await devLogin(email || 'dev@local');
      if (!res.ok) throw new Error(res.error || 'Dev login failed.');
      finishLogin();
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Dev Login Failed', description: err?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-10 bg-primary/5 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 select-none flex items-center justify-center text-[10rem] font-extrabold leading-none text-primary/5 -rotate-12 transform-gpu"
        >
          Alef Education
        </div>
        <div className="text-center z-10">
            <Image 
                src="https://www.alefeducation.com/wp-content/uploads/2023/10/Alef-Logo-2023-e1697883995428.png" 
                alt="Alef Education"
                width={200}
                height={50}
                className="mx-auto mb-8"
            />
            <h1 className="text-4xl font-bold text-primary">Welcome to Agent Assist AI</h1>
            <p className="mt-4 text-lg text-muted-foreground">Your intelligent partner in providing exceptional support.</p>
        </div>
      </div>
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <Card className="mx-auto w-full max-w-md border-0 shadow-none bg-transparent">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Login to Your Account</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email">Username or Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="grid gap-2">
                 <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
               <div className="flex items-center text-sm">
                <Link href="/reset-password" passHref className="ml-auto text-primary hover:underline">
                  Forgot Password?
                </Link>
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Login
              </Button>

              <div className="relative my-1">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full"
              >
                <GoogleIcon className="mr-2 h-4 w-4" />
                Sign in with Google
              </Button>

              {allowDevLogin && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={handleDevLogin}
                  className="w-full"
                >
                  Dev sign-in (no Firebase)
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
