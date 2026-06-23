
'use client';

import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';

// Mocking online status as it's not in the User type
const getAgentStatus = (agentId: string) => {
    const hash = agentId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const statuses = ['Online', 'Offline', 'On Break'];
    return statuses[hash % statuses.length];
}

export function AgentStatusList({ agents }: { agents: User[] }) {
    return (
        <ScrollArea className="h-72">
            <div className="space-y-4 pr-6">
                {agents.map(agent => {
                    const status = getAgentStatus(agent.id);
                    return (
                        <div key={agent.id} className="flex items-center">
                            <Avatar className="h-9 w-9">
                                <AvatarImage src={agent.avatar} alt={agent.name} />
                                <AvatarFallback>{agent.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="ml-4 space-y-1">
                                <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium leading-none">{agent.name}</p>
                                    <Badge variant={agent.role === 'Admin' ? 'default' : 'secondary'} className="capitalize text-xs px-1.5 py-0.5">{agent.role}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">{agent.email}</p>
                            </div>
                            <div className="ml-auto flex items-center gap-2">
                                <span className={cn("h-2 w-2 rounded-full", {
                                    'bg-green-500': status === 'Online',
                                    'bg-gray-400': status === 'Offline',
                                    'bg-yellow-500': status === 'On Break',
                                })} />
                                <span className="text-sm text-muted-foreground">{status}</span>
                            </div>
                        </div>
                    )
                })}
            </div>
        </ScrollArea>
    );
}
