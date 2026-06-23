
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";

export default function ConversationsPage() {

  return (
    <div className="flex h-full items-center justify-center">
        <div className="text-center">
            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">Select a Conversation</h2>
            <p className="text-muted-foreground">Choose a conversation from the list to start chatting.</p>
        </div>
    </div>
  );
}
