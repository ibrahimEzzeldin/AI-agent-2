
'use client';

import { useState, useMemo, useEffect } from "react";
import { ConversationList } from "@/components/conversation-list";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";
import type { Conversation } from "@/lib/types";
import { usePathname } from "next/navigation";
import { useConversationContext } from "@/context/conversation-context";


function ConversationsLayoutContent({ children }: { children: React.ReactNode }) {
  const { conversations, isLoading } = useConversationContext();
  const [searchQuery, setSearchQuery] = useState("");
  const pathname = usePathname();
  const activeConversationId = pathname.split('/').pop();

  const filteredConversations = useMemo(() => {
    if (!searchQuery) {
        return conversations;
    }
    return conversations.filter(convo => 
        convo.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        convo.summary.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [conversations, searchQuery]);


  return (
      <main className="grid flex-1 grid-cols-1 md:grid-cols-[350px_1fr] md:gap-8">
        <div className="flex flex-col border-r bg-background">
          <div className="p-2 border-b">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search conversations..." 
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <ScrollArea className="flex-1">
            {isLoading ? (
                <div className="flex h-full items-center justify-center p-4">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            ) : (
                <ConversationList conversations={filteredConversations} activeConversationId={activeConversationId} />
            )}
          </ScrollArea>
        </div>
        <div className="flex flex-col">
            {children}
        </div>
      </main>
  );
}


export default function ConversationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
    return (
        <ConversationsLayoutContent>{children}</ConversationsLayoutContent>
    )
}
