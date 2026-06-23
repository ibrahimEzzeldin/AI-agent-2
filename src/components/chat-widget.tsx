

'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, MessageSquare, Sparkles, User, Bot, HelpCircle, X, ChevronDown, Inbox, FileQuestion, Paperclip, Smile, ArrowLeft, ImageIcon, File as FileIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WidgetAppearance, StudentAIAssistantConfig } from '@/app/settings/page';
import { studentAssistant } from '@/ai/flows/student-assistant';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Badge } from './ui/badge';
import type { Attachment, User as UserType } from '@/lib/types';


type WidgetMessage = {
    sender: 'user' | 'agent';
    text: string;
    attachments?: Attachment[];
};

type PendingAttachment = {
  file: File;
  url: string;
  type: 'image' | 'file';
}

type WidgetView = 'main' | 'chat' | 'inbox' | 'faqs';

const HeaderIcon = ({ icon }: { icon: WidgetAppearance['headerIcon'] }) => {
    switch(icon) {
        case 'sparkles': return <Sparkles className="h-6 w-6" />;
        case 'user': return <User className="h-6 w-6" />;
        case 'bot': return <Bot className="h-6 w-6" />;
        case 'message-square':
        default:
            return <MessageSquare className="h-6 w-6" />;
    }
}

const LauncherIcon = ({ icon }: { icon: WidgetAppearance['launcherIcon'] }) => {
    switch(icon) {
        case 'help-circle': return <HelpCircle className="h-6 w-6" />;
        case 'x': return <X className="h-6 w-6" />;
        case 'bot': return <Bot className="h-6 w-6" />;
        case 'message-square':
        default:
            return <MessageSquare className="h-6 w-6" />;
    }
}

const emojis = ['😀', '😂', '👍', '❤️', '🙏', '🎉', '🤔', '😢',];

// Simulate the current user for the widget
const CURRENT_USER: UserType = { 
    id: "user1", 
    uid: "user1", 
    name: "Alice Johnson", 
    email: "alice@student.edu",
    role: "Student",
    avatar: "https://placehold.co/100x100.png",
    lastSeen: "Online",
    ipAddress: "127.0.0.1",
    location: "Local",
    status: 'active',
    welcomeEmailSent: false,
    journey: [],
};


export function ChatWidget({ appearance, studentAIConfig, isPreview = false }: { appearance: WidgetAppearance, studentAIConfig: StudentAIAssistantConfig, isPreview?: boolean }) {
  const [isOpen, setIsOpen] = useState(isPreview); 
  const [messages, setMessages] = useState<WidgetMessage[]>([{ sender: 'agent', text: appearance.welcomeMessage }]);
  const [input, setInput] = useState('');
  const [view, setView] = useState<WidgetView>('main');
  const [previousView, setPreviousView] = useState<WidgetView>('main');
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [isAIThinking, setIsAIThinking] = useState(false);
  

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && pendingAttachments.length === 0) return;

    const attachmentsForMessage: Attachment[] = pendingAttachments.map(p => ({
        name: p.file.name,
        url: p.url,
        type: p.type
    }));

    const userMessage: WidgetMessage = { 
        sender: 'user', 
        text: input,
        attachments: attachmentsForMessage.length > 0 ? attachmentsForMessage : undefined
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setPendingAttachments([]);
    
    const endUserRoles: UserType['role'][] = ['Student', 'Teacher', 'Principal'];
    const useAI = studentAIConfig.enabled && endUserRoles.includes(CURRENT_USER.role);
    
    if (useAI) {
        setIsAIThinking(true);
        try {
            const result = await studentAssistant({
                messages,
                studentMessage: userMessage.text,
                studentName: CURRENT_USER.name,
                systemInstruction: studentAIConfig.systemInstruction,
                resolutionKeywords: studentAIConfig.resolutionKeywords.split(',').map(k => k.trim()),
                userRole: CURRENT_USER.role,
                knowledgeBase: studentAIConfig.knowledgeBase,
            });

            const aiResponse: WidgetMessage = { sender: 'agent', text: result.response };
            setMessages(prev => [...prev, aiResponse]);

            if (result.shouldResolve) {
                 setTimeout(() => {
                    setMessages(prev => [...prev, { sender: 'agent', text: "This chat has been closed. Feel free to start a new one if you need anything else!"}]);
                 }, 1000);
            }
        } catch (error) {
            console.error("AI Assistant Error:", error);
            const errorResponse: WidgetMessage = { sender: 'agent', text: "Sorry, I'm having a little trouble right now. A human agent will be with you shortly."};
            setMessages(prev => [...prev, errorResponse]);
        } finally {
            setIsAIThinking(false);
        }

    } else {
         setTimeout(() => {
            setMessages(prev => [...prev, { sender: 'agent', text: "Thanks for your message. A Support agent will be with you shortly."}]);
        }, 1500)
    }
  };
  
  const changeView = (newView: WidgetView) => {
    setPreviousView(view);
    setView(newView);
  }
  
  const goBack = () => {
    setView(previousView);
  }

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
    e.target.value = ''; // Reset file input
  }

  const removeAttachment = (urlToRemove: string) => {
    setPendingAttachments(prev => prev.filter(p => p.url !== urlToRemove));
  }

  const primaryColorStyle = {
    backgroundColor: appearance.primaryColor,
    color: 'white', 
  };

  const userMessageStyle = {
    backgroundColor: appearance.primaryColor,
    color: 'white',
  }
  
  const headerTitle = () => {
    switch (view) {
        case 'chat': return 'Chat';
        case 'inbox': return 'Inbox';
        case 'faqs': return 'FAQs';
        default: return appearance.headerTitle;
    }
  }

  const renderContent = () => {
    switch (view) {
        case 'chat':
            return (
                 <div className="flex flex-col h-full">
                    <ScrollArea className="flex-1 p-4">
                        <div className="space-y-4">
                        {messages.map((message, index) => (
                            <div key={index} className={cn("flex items-start gap-2", message.sender === 'user' ? 'justify-end' : 'justify-start')}>
                            <div className={cn("max-w-[75%] rounded-lg px-3 py-2 text-sm", message.sender === 'user' ? 'text-primary-foreground' : 'bg-muted')} style={message.sender === 'user' ? userMessageStyle : {}}>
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
                                            message.sender === 'user' ? 'bg-primary-foreground/20 hover:bg-primary-foreground/30' : 'bg-background/80 hover:bg-background'
                                        )}
                                        >
                                        <FileIcon className={cn("h-6 w-6", message.sender === 'user' ? 'text-primary-foreground' : 'text-foreground')} />
                                        <span className={cn("text-sm font-medium", message.sender === 'user' ? 'text-primary-foreground' : 'text-foreground')}>
                                            {att.name}
                                        </span>
                                        </a>
                                    )
                                    ))}
                                </div>
                                {message.text && <p className="whitespace-pre-wrap mt-2">{message.text}</p>}
                            </div>
                            </div>
                        ))}
                        {isAIThinking && (
                            <div className="flex items-start gap-2 justify-start">
                                <div className="bg-muted rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>Thinking...</span>
                                </div>
                            </div>
                        )}
                        </div>
                    </ScrollArea>
                    <div className="border-t p-2 space-y-2 bg-background">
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
                        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                            <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type a message..."
                            autoComplete="off"
                            className="bg-background"
                            />
                            <Button type="submit" size="icon" style={primaryColorStyle}>
                            <Send className="h-4 w-4" />
                            </Button>
                        </form>
                         <TooltipProvider>
                            <div className="flex items-center gap-1">
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button type="button" variant="ghost" size="icon" onClick={() => document.getElementById('widget-file-upload')?.click()}><Paperclip className="text-muted-foreground" /></Button>
                                    </TooltipTrigger>
                                    <TooltipContent><p>Attach File</p></TooltipContent>
                                </Tooltip>
                                 <input type="file" id="widget-file-upload" className="hidden" onChange={handleFileChange} multiple />
                                <Popover>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <PopoverTrigger asChild>
                                                <Button type="button" variant="ghost" size="icon"><Smile className="text-muted-foreground" /></Button>
                                            </PopoverTrigger>
                                        </TooltipTrigger>
                                        <TooltipContent><p>Emoji</p></TooltipContent>
                                    </Tooltip>
                                     <PopoverContent className="w-auto p-2">
                                        <div className="grid grid-cols-4 gap-1">
                                            {emojis.map((emoji) => (
                                                <Button
                                                    key={emoji}
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => setInput(prev => prev + emoji)}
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
                    </div>
                </div>
            );
        case 'inbox':
             return (
                 <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <Inbox className="h-12 w-12" />
                    <h3 className="font-semibold mt-4">Inbox</h3>
                    <p className="text-sm text-center">Your past conversations will appear here.</p>
                </div>
             );
        case 'faqs':
            return (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <FileQuestion className="h-12 w-12" />
                    <h3 className="font-semibold mt-4">FAQs</h3>
                    <p className="text-sm text-center">Frequently asked questions will be shown here.</p>
                </div>
            );
        case 'main':
        default:
            return (
                 <div className="p-4 space-y-4 flex flex-col justify-center items-center h-full text-center">
                    <div className="mx-auto h-16 w-16 rounded-full flex items-center justify-center border bg-muted overflow-hidden">
                         {appearance.logoUrl ? (
                            <Image src={appearance.logoUrl} alt="Logo" width={64} height={64} className="h-full w-full object-cover" />
                        ) : (
                            <MessageSquare className="h-8 w-8 text-muted-foreground" />
                        )}
                    </div>
                    <div className="space-y-1">
                        <h3 className="font-semibold text-lg">{appearance.headerTitle}</h3>
                        <p className="text-sm text-muted-foreground">{appearance.welcomeMessage}</p>
                    </div>
                    <div className="w-full pt-4 space-y-2">
                        <Button className="w-full" style={primaryColorStyle} onClick={() => changeView('chat')}>
                            <MessageSquare className="mr-2 h-4 w-4" /> Start a New Conversation
                        </Button>
                        {appearance.showInbox && (
                            <Button className="w-full" variant="outline" onClick={() => changeView('inbox')}>
                                <Inbox className="mr-2 h-4 w-4" /> View Inbox
                            </Button>
                        )}
                        {appearance.showFAQs && (
                            <Button className="w-full" variant="outline" onClick={() => changeView('faqs')}>
                                <FileQuestion className="mr-2 h-4 w-4" /> Browse FAQs
                            </Button>
                        )}
                    </div>
                 </div>
            )
    }
  }


  const widgetContainerClasses = cn(
    "z-50 transition-all duration-300",
    isPreview ? "absolute" : "fixed",
    {
        "bottom-4 right-4": appearance.position === 'bottom-right',
        "bottom-4 left-4": appearance.position === 'bottom-left',
        "top-4 right-4": appearance.position === 'top-right',
        "top-4 left-4": appearance.position === 'top-left',
    },
    appearance.theme
  );
  
  const widgetCardStyle = {
      width: `${appearance.widgetWidth}px`,
      height: `${appearance.widgetHeight}px`,
  };

  const launcherStyle = {
      width: `${appearance.launcherSize}px`,
      height: `${appearance.launcherSize}px`,
  };


  return (
    <div className={widgetContainerClasses}>
        {isOpen ? (
            <Card style={widgetCardStyle} className={cn("flex flex-col rounded-lg shadow-lg bg-card text-card-foreground", isPreview ? '' : 'w-full h-full' )}>
                <CardHeader style={primaryColorStyle} className="p-4 rounded-t-lg flex flex-row items-center justify-between text-primary-foreground">
                    <div className="flex items-center gap-3">
                        {view !== 'main' && (
                            <Button variant="ghost" size="icon" onClick={goBack} className="hover:bg-white/20 -ml-2">
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                        )}
                         {appearance.logoUrl ? (
                             <div className="h-8 w-8 rounded-full overflow-hidden flex items-center justify-center bg-white">
                                <Image src={appearance.logoUrl} alt="Logo" width={32} height={32} className="h-full w-full object-cover" />
                             </div>
                        ) : (
                            <HeaderIcon icon={appearance.headerIcon} />
                        )}
                        <CardTitle className="text-lg">{headerTitle()}</CardTitle>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="hover:bg-white/20">
                        <ChevronDown className="h-5 w-5" />
                    </Button>
                </CardHeader>
                <div className="flex-1 flex flex-col overflow-hidden">
                    {renderContent()}
                </div>
            </Card>
        ) : (
            <Button
                onClick={() => setIsOpen(true)}
                style={{...primaryColorStyle, ...launcherStyle}}
                className="rounded-full shadow-lg flex items-center justify-center"
            >
                <LauncherIcon icon={appearance.launcherIcon} />
            </Button>
        )}
    </div>
  );
}
