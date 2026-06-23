
'use client';

import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';

export function UserActivityFeed({ users }: { users: User[] }) {
  return (
    <ScrollArea className="h-[350px]">
      <div className="space-y-4">
        {users.map((user) => (
          <div key={user.id} className="flex items-center">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="ml-4 space-y-1">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.journey.at(-1) || 'No recent activity'}</p>
            </div>
            <div className="ml-auto font-medium">
               {user.isOnline ? (
                    <Badge variant="default" className="bg-green-500 hover:bg-green-500/90">Online</Badge>
               ) : (
                    <Badge variant="secondary">Offline</Badge>
               )}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
