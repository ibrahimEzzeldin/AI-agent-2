

'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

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
  const { toast } = useToast();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement actual login logic
    toast({
        title: 'Login Successful',
        description: 'Redirecting to the dashboard...',
    });
    router.push('/');
  }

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
                className="mx-auto mb-8 object-contain"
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
                <Input id="email" type="email" required />
              </div>
              <div className="grid gap-2">
                 <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required />
              </div>
               <div className="flex items-center text-sm">
                <Link href="/reset-password" passHref className="ml-auto text-primary hover:underline">
                  Forgot Password?
                </Link>
              </div>
              <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                Login
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
