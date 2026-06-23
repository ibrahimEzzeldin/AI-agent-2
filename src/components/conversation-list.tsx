import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ConversationListProps {
  conversations: Conversation[];
  activeConversationId?: string;
}

export function ConversationList({ conversations, activeConversationId }: ConversationListProps) {
  return (
    <div className="flex flex-col gap-2 p-2">
       {conversations.map((convo) => (
         <Link key={convo.id} href={`/conversations/${convo.id}`}>
          <div className={cn("flex cursor-pointer flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent hover:shadow-md hover:scale-[1.02]",
             activeConversationId === convo.id && "bg-accent"
          )}>
            <div className="flex w-full items-center gap-2">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={convo.user.avatar} alt={convo.user.name} />
                  <AvatarFallback>
                    {convo.user.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <div className="font-semibold">{convo.user.name}</div>
                </div>
                 <div className="text-xs text-muted-foreground">
                   {new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                </div>
            </div>
             <div className="line-clamp-2 text-xs text-muted-foreground">
                {convo.summary}
            </div>
             <div className="flex items-center gap-2">
                 <Badge
                  className={cn("text-xs", {
                    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400": convo.status === "pending",
                    "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400": convo.status === "responded",
                    "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400": convo.status === "closed",
                  })}
                >
                  {convo.status.charAt(0).toUpperCase() + convo.status.slice(1)}
                </Badge>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
