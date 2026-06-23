

"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import Link from 'next/link';
import Image from 'next/image';
import { getSuggestion, resolveAndEmailConversation } from "@/app/conversations/[id]/actions";
import type { Conversation, Message, FAQ, CannedResponse, Attachment, Category } from "@/lib/types";
import { getFAQs, getCannedResponses, updateConversationStatus, getCategoryLabels, setConversationTicketStatus } from "@/lib/actions";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Sparkles, User, Clock, Mail, Info, Loader2, Bot, CaseSensitive, ArrowLeft, MessageSquarePlus, BookOpen, Paperclip, Image as ImageIcon, CalendarDays, Smile, Search, X, File as FileIcon, CheckCircle, RotateCcw, Ticket, ListTree } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "./ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose, DialogDescription } from "./ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


type PendingAttachment = {
  file: File;
  url: string;
  type: 'image' | 'file';
}

export function ConversationView({
  conversation,
  onUpdate
}: {
  conversation: Conversation;
  onUpdate: (updatedConversation: Conversation) => void;
}) {
  const [messages, setMessages] = useState<Message[]>(conversation.messages);
  const [newMessage, setNewMessage] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [faqSearchTerm, setFaqSearchTerm] = useState("");

  const [cannedResponses, setCannedResponses] = useState<CannedResponse[]>([]);
  const [isCannedResponseModalOpen, setIsCannedResponseModalOpen] = useState(false);
  const [cannedResponseSearchTerm, setCannedResponseSearchTerm] = useState("");

  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);

  const [isSchedulingDialogOpen, setIsSchedulingDialogOpen] = useState(false);
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [isTicketDialogOpen, setIsTicketDialogOpen] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [ticketNumber, setTicketNumber] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(conversation.category || '');
  const [categoryLabels, setCategoryLabels] = useState<Category[]>([]);
  const prevMessagesLength = useRef(messages.length);


  const emojis = ['😀', '😂', '👍', '❤️', '🙏', '🎉', '🤔', '😢'];

  useEffect(() => {
    async function loadData() {
      setFaqs(await getFAQs());
      setCannedResponses(await getCannedResponses());
      setCategoryLabels(await getCategoryLabels());
    }
    loadData();
    // No need to set conversation from props here, as it's passed directly
  }, []);
  
  const handleGetSuggestion = () => {
    startTransition(async () => {
      const history = messages.map((m) => `${m.sender}: ${m.text}`).join("\n");
      const response = await getSuggestion(history);
      setSuggestion(response);
    });
  };

  useEffect(() => {
    // Proactively get suggestion if the last message is from the user and it's a new message
    if (messages.length > prevMessagesLength.current && messages[messages.length - 1].sender === 'user') {
      handleGetSuggestion();
    }
    prevMessagesLength.current = messages.length;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);


  const addMessageToConversation = (message: Message) => {
    const updatedMessages = [...messages, message];
    setMessages(updatedMessages);
    onUpdate({ ...conversation, messages: updatedMessages });
  }

  const handleSendMessage = (e: React.FormEvent, customMessage?: Message) => {
    e.preventDefault();

    if(customMessage) {
        addMessageToConversation(customMessage);
        return;
    }

    if (!newMessage.trim() && pendingAttachments.length === 0) return;
    
    const attachmentsForMessage: Attachment[] = pendingAttachments.map(p => ({
        name: p.file.name,
        url: p.url,
        type: p.type
    }));

    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      sender: "agent",
      text: newMessage,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      attachments: attachmentsForMessage.length > 0 ? attachmentsForMessage : undefined,
    };

    addMessageToConversation(userMessage);
    setNewMessage("");
    setSuggestion("");
    setPendingAttachments([]);
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const files = Array.from(e.target.files);
        const newPendingAttachments: PendingAttachment[] = files.map(file => ({
          file,
          url: URL.createObjectURL(file),
          type: file.type.startsWith('image/') ? 'image' : 'file'
        }));
        setPendingAttachments(prev => [...prev, ...newPendingAttachments]);
    }
     // Reset file input
    e.target.value = '';
  }

  const removeAttachment = (urlToRemove: string) => {
    setPendingAttachments(prev => prev.filter(p => p.url !== urlToRemove));
  }


  const useSuggestion = () => {
    setNewMessage(suggestion);
    setSuggestion("");
  };

  const useFaq = (faq: FAQ) => {
    setNewMessage(prev => prev ? `${prev}\n${faq.answer}` : faq.answer);
    setIsFaqModalOpen(false);
  }

  const useCannedResponse = (response: CannedResponse) => {
    setNewMessage(prev => prev ? `${prev}\n${response.content}` : response.content);
    setIsCannedResponseModalOpen(false);
  }
  
  const handleScheduleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const date = formData.get('date') as string;
    const time = formData.get('time') as string;

    if(!title || !date || !time) {
        toast({ title: "Please fill all fields", variant: "destructive" });
        return;
    }

    const meetingMessage: Message = {
        id: `msg_${Date.now()}`,
        sender: 'agent',
        text: `I've scheduled a meeting:
        **Title:** ${title}
        **Date:** ${date}
        **Time:** ${time}
        
        A calendar invitation has been sent to the user.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    handleSendMessage(e, meetingMessage);
    setIsSchedulingDialogOpen(false);
  }

 const handleJustResolve = async () => {
    if (!selectedCategory) {
        toast({ title: "Please select a category.", variant: "destructive"});
        return;
    }
    await updateConversationStatus(conversation.id, 'closed', 'Support Agent', selectedCategory);
    onUpdate({ ...conversation, status: 'closed', category: selectedCategory });
    setIsResolveDialogOpen(false);
    toast({ title: "Conversation Resolved", description: `Category set to: ${selectedCategory}`});
  }

  const handleItismSubmit = async () => {
    if (!selectedCategory) {
        toast({ title: "Please select a category.", variant: "destructive"});
        return;
    }
     if (!ticketNumber) {
        toast({ title: "Ticket Number is required.", variant: "destructive"});
        return;
    }
    setIsSendingEmail(true);
    const result = await resolveAndEmailConversation(conversation.id, ticketNumber, additionalNotes, selectedCategory);
    setIsSendingEmail(false);
    
    if (result.success) {
        onUpdate({ ...conversation, status: 'closed', category: selectedCategory, raisedAsTicket: true });
        toast({ title: "Email Sent & Resolved!", description: `The conversation has been sent to the ITSM tool and marked as resolved under category: ${selectedCategory}.` });
        setIsResolveDialogOpen(false);
        setIsTicketDialogOpen(false);
    } else {
        toast({ title: "Error", description: result.message, variant: 'destructive' });
    }
  }


  const handleReopen = async () => {
    await updateConversationStatus(conversation.id, 'responded');
    onUpdate({ ...conversation, status: 'responded' });
    toast({ title: "Conversation Reopened" });
  };


  const filteredFaqs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(faqSearchTerm.toLowerCase()) ||
    faq.answer.toLowerCase().includes(faqSearchTerm.toLowerCase())
  );

  const filteredCannedResponses = cannedResponses.filter(res => 
    res.title.toLowerCase().includes(cannedResponseSearchTerm.toLowerCase()) ||
    res.content.toLowerCase().includes(cannedResponseSearchTerm.toLowerCase())
  );

  const ITSMDialogContent = ({ isTicketRaise=false }: { isTicketRaise?: boolean}) => (
    <>
      <DialogHeader>
        <DialogTitle>{ isTicketRaise ? "Raise ITSM Ticket" : "Resolve Conversation"}</DialogTitle>
        <DialogDescription>
         { isTicketRaise ? "Send conversation details to the ITSM tool. A ticket number is required." : "Select a category for this conversation before resolving. You can also log it as a ticket in the ITSM tool." }
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4 py-4">
          <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select onValueChange={setSelectedCategory} value={selectedCategory}>
                  <SelectTrigger id="category">
                      <SelectValue placeholder="Select a resolution category" />
                  </SelectTrigger>
                  <SelectContent>
                      {categoryLabels.map(cat => (
                          <SelectItem key={cat.id} value={cat.label}>{cat.label}</SelectItem>
                      ))}
                  </SelectContent>
              </Select>
          </div>
          <Separator />
            <div className="space-y-2">
              <Label htmlFor="to">To (ITSM)</Label>
              <Input id="to" value="helpdesk@alefeducation.com" readOnly />
          </div>
          <div className="space-y-2">
              <Label htmlFor="ticketNumber">Ticket Number</Label>
              <Input id="ticketNumber" value={ticketNumber} onChange={(e) => setTicketNumber(e.target.value)} placeholder="e.g., INC12345" required />
          </div>
          <div className="space-y-2">
              <Label htmlFor="additionalNotes">Additional Notes</Label>
              <Textarea id="additionalNotes" value={additionalNotes} onChange={(e) => setAdditionalNotes(e.target.value)} placeholder="Add any relevant notes for the ticket..." />
          </div>
      </div>
      <DialogFooter className={cn("sm:justify-between", isTicketRaise && "sm:justify-end")}>
          {!isTicketRaise && <Button variant="secondary" onClick={handleJustResolve}>Just Resolve</Button>}
          <Button onClick={handleItismSubmit} disabled={isSendingEmail}>
              {isSendingEmail && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isTicketRaise ? 'Raise Ticket & Email' : 'Resolve & Email ITSM'}
          </Button>
      </DialogFooter>
    </>
  );

  return (
    <div className="grid h-screen w-full grid-cols-1 md:grid-cols-[1fr_320px]">
       <div className="flex h-full flex-col bg-background">
          <main className="flex-1 overflow-auto p-6">
             <ScrollArea className="h-[calc(100vh-250px)] w-full pr-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex items-start gap-3",
                      message.sender === "agent" && "flex-row-reverse self-end"
                    )}
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage
                        src={
                          message.sender === "user"
                            ? conversation.user.avatar
                            : "https://placehold.co/100x100.png"
                        }
                      />
                      <AvatarFallback>
                        {message.sender === "user"
                          ? conversation.user.name.charAt(0)
                          : "A"}
                      </AvatarFallback>
                    </Avatar>
                    <div
                      className={cn(
                        "max-w-xs rounded-lg p-3 text-sm lg:max-w-md",
                        message.sender === "user"
                          ? "bg-muted"
                          : "bg-primary text-primary-foreground"
                      )}
                    >
                      <div className="space-y-2">
                        {message.attachments?.map((att, index) => (
                          att.type === 'image' ? (
                            <Image key={index} src={att.url} alt={att.name} width={200} height={200} className="rounded-md" />
                          ) : (
                            <a 
                              key={index}
                              href={att.url} 
                              download={att.name}
                              className={cn(
                                "flex items-center gap-2 rounded-md p-2",
                                message.sender === 'user' ? 'bg-background/80 hover:bg-background' : 'bg-primary-foreground/20 hover:bg-primary-foreground/30'
                              )}
                            >
                              <FileIcon className={cn("h-6 w-6", message.sender === 'user' ? 'text-foreground' : 'text-primary-foreground')} />
                              <span className={cn("text-sm font-medium", message.sender === 'user' ? 'text-foreground' : 'text-primary-foreground')}>
                                {att.name}
                              </span>
                            </a>
                          )
                        ))}
                      </div>
                      {message.text && <p className="whitespace-pre-wrap mt-2">{message.text}</p>}
                      <p
                        className={cn(
                          "mt-1 text-xs",
                          message.sender === "user"
                            ? "text-muted-foreground"
                            : "text-primary-foreground/70"
                        )}
                      >
                        {message.timestamp}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </main>
          <div className="border-t bg-background p-4">
             <form onSubmit={handleSendMessage} className="space-y-2">
              {suggestion && (
                <div className="rounded-md border border-accent/50 bg-accent/10 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-accent">
                      Suggested Response
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={useSuggestion}
                    >
                      Use this
                    </Button>
                  </div>
                  <p className="mt-2 text-sm text-foreground/80">
                    {suggestion}
                  </p>
                </div>
              )}
               <div className="space-y-2">
                {pendingAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-2 border rounded-md">
                        {pendingAttachments.map((att) => (
                            <Badge key={att.url} variant="secondary" className="flex items-center gap-2">
                                {att.type === 'image' ? <ImageIcon className="h-3 w-3" /> : <FileIcon className="h-3 w-3" />}
                                <span className="text-xs">{att.file.name}</span>
                                <button type="button" onClick={() => removeAttachment(att.url)} className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                )}
                <div className="relative">
                    <Textarea
                    placeholder="Type your message here..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="pr-16"
                    rows={3}
                    />
                    <Button
                    type="submit"
                    size="icon"
                    className="absolute bottom-3 right-3"
                    >
                    <Send className="h-4 w-4" />
                    </Button>
                </div>
               </div>
              <div className="flex items-center justify-between pt-2">
                <TooltipProvider>
                  <div className="flex items-center gap-1">
                      <Dialog open={isCannedResponseModalOpen} onOpenChange={setIsCannedResponseModalOpen}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="ghost" size="icon"><MessageSquarePlus className="text-muted-foreground" /></Button>
                                </DialogTrigger>
                            </TooltipTrigger>
                            <TooltipContent><p>Canned Response</p></TooltipContent>
                        </Tooltip>
                        <DialogContent className="max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>Canned Responses</DialogTitle>
                                <div className="relative mt-4">
                                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input 
                                    placeholder="Search responses..."
                                    className="pl-9"
                                    value={cannedResponseSearchTerm}
                                    onChange={(e) => setCannedResponseSearchTerm(e.target.value)}
                                  />
                                </div>
                            </DialogHeader>
                            <ScrollArea className="h-[400px] mt-4">
                              <div className="space-y-4 pr-4">
                                {filteredCannedResponses.map(res => (
                                  <div key={res.id} className="border-b pb-4">
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <p className="font-semibold">{res.title}</p>
                                          <p className="text-sm text-muted-foreground mt-1">{res.content}</p>
                                        </div>
                                        <Button size="sm" variant="outline" onClick={() => useCannedResponse(res)}>Use</Button>
                                      </div>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                        </DialogContent>
                      </Dialog>

                      <Dialog open={isFaqModalOpen} onOpenChange={setIsFaqModalOpen}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="ghost" size="icon"><BookOpen className="text-muted-foreground" /></Button>
                                </DialogTrigger>
                            </TooltipTrigger>
                            <TooltipContent><p>FAQ</p></TooltipContent>
                        </Tooltip>
                        <DialogContent className="max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>Frequently Asked Questions</DialogTitle>
                                <div className="relative mt-4">
                                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input 
                                    placeholder="Search FAQs..."
                                    className="pl-9"
                                    value={faqSearchTerm}
                                    onChange={(e) => setFaqSearchTerm(e.target.value)}
                                  />
                                </div>
                            </DialogHeader>
                            <ScrollArea className="h-[400px] mt-4">
                              <div className="space-y-4 pr-4">
                                {filteredFaqs.map(faq => (
                                  <div key={faq.id} className="border-b pb-4">
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <p className="font-semibold">{faq.question}</p>
                                          <p className="text-sm text-muted-foreground mt-1">{faq.answer}</p>
                                        </div>
                                        <Button size="sm" variant="outline" onClick={() => useFaq(faq)}>Use</Button>
                                      </div>
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                        </DialogContent>
                      </Dialog>
                      <Tooltip>
                          <TooltipTrigger asChild>
                            <Button type="button" variant="ghost" size="icon" onClick={() => document.getElementById('file-upload')?.click()}><Paperclip className="text-muted-foreground" /></Button>
                          </TooltipTrigger>
                          <TooltipContent><p>Attach File</p></TooltipContent>
                      </Tooltip>
                      <input type="file" id="file-upload" className="hidden" onChange={handleFileChange} multiple />
                       <Dialog open={isSchedulingDialogOpen} onOpenChange={setIsSchedulingDialogOpen}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="ghost" size="icon"><CalendarDays className="text-muted-foreground" /></Button>
                                </DialogTrigger>
                            </TooltipTrigger>
                            <TooltipContent><p>Schedule</p></TooltipContent>
                        </Tooltip>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Schedule a Meeting</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleScheduleSubmit} className="space-y-4">
                                <div>
                                    <Label htmlFor="title">Title</Label>
                                    <Input id="title" name="title" required />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="date">Date</Label>
                                        <Input id="date" name="date" type="date" required />
                                    </div>
                                    <div>
                                        <Label htmlFor="time">Time</Label>
                                        <Input id="time" name="time" type="time" required />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button type="submit">Schedule</Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                       </Dialog>
                        <Popover>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <PopoverTrigger asChild>
                                        <Button type="button" variant="ghost" size="icon"><Smile className="text-muted-foreground" /></Button>
                                    </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent><p>Emoji</p></TooltipContent>
                            </Tooltip>
                            <PopoverContent className="w-auto">
                                <div className="grid grid-cols-4 gap-2">
                                    {emojis.map((emoji) => (
                                        <Button
                                            key={emoji}
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => setNewMessage(prev => prev + emoji)}
                                            className="text-xl"
                                        >
                                            {emoji}
                                        </Button>
                                    ))}
                                </div>
                            </PopoverContent>
                        </Popover>
                  </div>
                </TooltipProvider>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGetSuggestion}
                    disabled={isPending}
                  >
                    {isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="mr-2 h-4 w-4" />
                    )}
                    Get Suggestion
                  </Button>
                  <Button type="submit">Send</Button>
                </div>
              </div>
            </form>
          </div>
        </div>

      <div className="border-l bg-background flex flex-col">
        <Card className="h-full rounded-none border-0 flex flex-col">
           <CardHeader className="flex flex-row items-start gap-4">
            <Link href="/conversations" className="mt-1">
                <Button variant="ghost" size="icon">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
            </Link>
            <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                    <AvatarImage src={conversation.user.avatar} />
                    <AvatarFallback>
                        {conversation.user.name.charAt(0)}
                    </AvatarFallback>
                </Avatar>
                <div>
                    <CardTitle>{conversation.user.name}</CardTitle>
                    <CardDescription>Customer Details</CardDescription>
                </div>
            </div>
           </CardHeader>
          <Separator />
           <CardContent className="space-y-4 pt-6 text-sm flex-1">
             <div className="flex items-center">
              <CaseSensitive className="mr-3 h-4 w-4 text-muted-foreground" />
              <span>{conversation.user.role}</span>
            </div>
            <div className="flex items-center">
              <Mail className="mr-3 h-4 w-4 text-muted-foreground" />
              <span>{conversation.user.email}</span>
            </div>
            <div className="flex items-center">
              <Clock className="mr-3 h-4 w-4 text-muted-foreground" />
              <span>Last seen: {conversation.user.lastSeen}</span>
            </div>
            {conversation.status === 'closed' && (
                 <>
                    <Separator />
                     <div className="space-y-2">
                         <div className="flex items-center">
                           <ListTree className="mr-3 h-4 w-4 text-muted-foreground" />
                           <span className="font-medium">Category:</span>
                           <span className="ml-2">{conversation.category || 'N/A'}</span>
                         </div>
                         <div className="flex items-center">
                           <Ticket className="mr-3 h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">Ticket Raised:</span>
                           <Badge variant={conversation.raisedAsTicket ? "default" : "secondary"} className="ml-2">
                            {conversation.raisedAsTicket ? 'Yes' : 'No'}
                           </Badge>
                         </div>
                    </div>
                </>
            )}
             <Separator />
            <div>
              <div className="mb-2 flex items-center font-medium">
                <Info className="mr-3 h-4 w-4 text-muted-foreground" />
                <span>User Journey</span>
              </div>
              <ul className="list-disc space-y-1 pl-8 text-muted-foreground">
                {conversation.user.journey.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ul>
            </div>
             <Separator />
              <div>
                <div className="mb-2 flex items-center font-medium">
                  <Info className="mr-3 h-4 w-4 text-muted-foreground" />
                  <span>Other User Info</span>
                </div>
                 <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>Tenant:</div><div className="font-semibold">{conversation.user.tenant || 'N/A'}</div>
                    <div>School:</div><div className="font-semibold">{conversation.user.school || 'N/A'}</div>
                    <div>Organization:</div><div className="font-semibold">{conversation.user.organization || 'N/A'}</div>
                    <div>IP Address:</div><div className="font-semibold">{conversation.user.ipAddress}</div>
                    <div>Location:</div><div className="font-semibold">{conversation.user.location}</div>
                </div>
              </div>
          </CardContent>
          <CardFooter className="flex flex-col items-stretch gap-2">
            {conversation.status !== 'closed' ? (
                <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="w-full">
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Resolve
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                       <ITSMDialogContent />
                    </DialogContent>
                </Dialog>
            ) : (
                <div className="flex flex-col items-stretch gap-2">
                    {!conversation.raisedAsTicket && (
                        <Dialog open={isTicketDialogOpen} onOpenChange={setIsTicketDialogOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm" className="w-full">
                                    <Ticket className="mr-2 h-4 w-4" />
                                    Raise Ticket
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <ITSMDialogContent isTicketRaise={true} />
                            </DialogContent>
                        </Dialog>
                    )}
                    <Button variant="outline" size="sm" className="w-full" onClick={handleReopen}>
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Reopen Conversation
                    </Button>
                </div>
            )}
           </CardFooter>
        </Card>
      </div>
    </div>
  );
}

