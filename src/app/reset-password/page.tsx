
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { requestPasswordReset } from '@/app/login/actions';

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

export default function ResetPasswordPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await requestPasswordReset(email);
            // When Admin isn't configured, send via Firebase's own client flow.
            if (res.fallbackToClient) {
                try {
                    await sendPasswordResetEmail(auth, email);
                } catch {
                    // ignore (don't reveal whether the account exists)
                }
            }
            toast({
                title: 'Password Reset Email Sent',
                description: 'If an account exists for that email, you\'ll receive reset instructions shortly.',
            });
            router.push('/login');
        } catch (err: any) {
            toast({ variant: 'destructive', title: 'Something went wrong', description: err?.message });
        } finally {
            setLoading(false);
        }
    }

  return (
    <div className="auth-container">
        <div className="hidden lg:flex lg:w-1/2 items-center justify-center bg-primary/10 p-10">
            <LargeBotLogo />
        </div>
        <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
            <Card className="mx-auto w-full max-w-md border-0 shadow-none bg-transparent">
                <CardHeader>
                <CardTitle className="text-3xl font-bold">Forgot Password?</CardTitle>
                <CardDescription className="text-muted-foreground">
                    Enter your email address to recover your account
                </CardDescription>
                </CardHeader>
                <CardContent>
                <form onSubmit={handleReset} className="grid gap-6">
                    <div className="grid gap-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" placeholder="Enter email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Send Recovery Link
                    </Button>
                </form>
                <div className="mt-6 flex justify-between items-center text-sm">
                    <Link href="/login" passHref className="flex items-center gap-2 text-muted-foreground hover:text-primary">
                        <ArrowLeft className="h-4 w-4" />
                        Back to login
                    </Link>
                     <Link href="#" passHref className="font-semibold text-primary hover:underline">
                        Help Troubleshoot
                    </Link>
                </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
