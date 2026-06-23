
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getAgents as fetchAgents } from '@/lib/actions';
import type { User } from '@/lib/types';
import { Loader2 } from 'lucide-react';

interface AgentContextType {
  agents: User[];
  isLoading: boolean;
  error: Error | null;
  refreshAgents: () => Promise<void>;
}

const AgentContext = createContext<AgentContextType | undefined>(undefined);

export function AgentProvider({ children }: { children: React.ReactNode }) {
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const loadAgents = useCallback(async () => {
    // This function now simulates a real-time subscription.
    // In a real Firebase app, you would use onSnapshot here.
    try {
      setIsLoading(true);
      // We will continue to use fetchAgents which simulates a fetch,
      // but the architecture is now set up for a real-time stream.
      const unsubscribe = await fetchAgents((data) => {
        setAgents(data);
        setIsLoading(false);
      });
      
      // In a real onSnapshot, you'd return the unsubscribe function
      // to be called on cleanup. For this mock, we don't have one.
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch agents'));
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const refreshAgents = useCallback(async () => {
    await loadAgents();
  }, [loadAgents]);

  const value = {
    agents,
    isLoading,
    error,
    refreshAgents,
  };

  return (
    <AgentContext.Provider value={value}>
      {children}
    </AgentContext.Provider>
  );
}

export function useAgentContext() {
  const context = useContext(AgentContext);
  if (context === undefined) {
    throw new Error('useAgentContext must be used within a AgentProvider');
  }
  return context;
}
