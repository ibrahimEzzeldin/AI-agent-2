
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getConversationsStream } from '@/lib/actions';
import type { Conversation } from '@/lib/types';

interface ConversationContextType {
  conversations: Conversation[];
  isLoading: boolean;
  error: Error | null;
  updateConversation: (updatedConversation: Conversation) => void;
}

const ConversationContext = createContext<ConversationContextType | undefined>(undefined);

export function ConversationProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // This function now uses the dedicated streaming function.
    async function loadConversations() {
      try {
        setIsLoading(true);
        const unsubscribe = await getConversationsStream((data) => {
          setConversations(data);
          setIsLoading(false);
        });

        // In a real implementation with onSnapshot, you would return
        // the unsubscribe function from useEffect for cleanup.
        // return () => unsubscribe();
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to fetch conversations'));
        setIsLoading(false);
      }
    }
    loadConversations();
  }, []);

  const updateConversation = useCallback((updatedConversation: Conversation) => {
    setConversations(prev =>
      prev.map(c => (c.id === updatedConversation.id ? updatedConversation : c))
    );
  }, []);

  const value = {
    conversations,
    isLoading,
    error,
    updateConversation,
  };

  return (
    <ConversationContext.Provider value={value}>
      {children}
    </ConversationContext.Provider>
  );
}

export function useConversationContext() {
  const context = useContext(ConversationContext);
  if (context === undefined) {
    throw new Error('useConversationContext must be used within a ConversationProvider');
  }
  return context;
}
