
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AnalyticsPage() {
    const router = useRouter();

    useEffect(() => {
        // Redirect to the new default analytics page
        router.replace('/analytics/conversions');
    }, [router]);

  return (
    <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground">Loading analytics...</p>
        </div>
    </div>
  );
}
