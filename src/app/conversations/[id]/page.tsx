
'use client';

import { useEffect, useState } from "react";
import { ConversationView } from "@/components/conversation-view";
import { useParams } from "next/navigation";
import { useConversationContext } from "@/context/conversation-context";
import { Loader2 } from "lucide-react";

export default function ConversationPage() {
  const { id } = useParams();
  const { conversations, isLoading, updateConversation } = useConversationContext();
  const [conversation, setConversation] = useState(conversations.find(c => c.id === id));

  useEffect(() => {
    setConversation(conversations.find(c => c.id === id));
  }, [id, conversations]);


  if (isLoading && !conversation) {
      return (
          <div className="flex h-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
      );
  }

  if (!conversation) {
    // This could redirect or show a "not found" message.
    // Redirecting might be best if the conversation list is still loading
    // or if the ID is definitively invalid.
    return (
         <div className="flex h-full items-center justify-center">
            <div className="text-center">
                <h2 className="mt-4 text-xl font-semibold">Conversation not found</h2>
                <p className="text-muted-foreground">It might still be loading, or you may have an invalid link.</p>
            </div>
        </div>
    )
  }

  return (
      <ConversationView 
        key={conversation.id} 
        conversation={conversation} 
        onUpdate={updateConversation} 
      />
  );
}
