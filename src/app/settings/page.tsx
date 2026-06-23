

'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SettingsForm } from '@/components/settings-form';
import { Separator } from '@/components/ui/separator';
import { User, Shield, Book, HelpCircle, PlusCircle, Edit, Trash2, Download, Loader2, FileText, Mail, UserX, UserCheck, Settings as SettingsIcon, Code, Palette, MessageSquare, Image as ImageIcon, Sparkles, Bot, Upload, Locate, Ruler, Printer, ListTree, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { getCannedResponses, addCannedResponse, updateCannedResponse, deleteCannedResponse, getFAQs, addFAQ, updateFAQ, deleteFAQ, getUserLogs, addAgent, sendWelcomeEmail, toggleUserStatus, deleteUser as deleteAgentUser, getCategoryLabels, addCategoryLabel, updateCategoryLabel, deleteCategoryLabel, getSentEmails } from '@/lib/actions';
import { downloadUserLogsReport } from './actions';
import type { CannedResponse, FAQ, User as UserType, UserLog, Category, SentEmail } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ChatWidget } from '@/components/chat-widget';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAgentContext } from '@/context/agent-context';
import Image from 'next/image';


type Role = 'Agent' | 'Admin';

export type WidgetAppearance = {
    primaryColor: string;
    theme: 'light' | 'dark';
    headerTitle: string;
    welcomeMessage: string;
    headerIcon: 'message-square' | 'sparkles' | 'user' | 'bot';
    logoUrl: string;
    launcherIcon: 'message-square' | 'help-circle' | 'x' | 'bot';
    showInbox: boolean;
    showFAQs: boolean;
    position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    widgetWidth: number;
    widgetHeight: number;
    launcherSize: number;
};

export type StudentAIAssistantConfig = {
    enabled: boolean;
    systemInstruction: string;
    resolutionKeywords: string;
    knowledgeBase: string;
}

export default function SettingsPage() {
  const [role, setRole] = useState<Role>('Admin');
  const { toast } = useToast();
  const { agents, refreshAgents } = useAgentContext();

  const [cannedResponses, setCannedResponses] = useState<CannedResponse[]>([]);
  const [isCannedResponseFormOpen, setIsCannedResponseFormOpen] = useState(false);
  const [editingCannedResponse, setEditingCannedResponse] = useState<CannedResponse | null>(null);
  
  const [faqs, setFAQs] = useState<FAQ[]>([]);
  const [isFAQFormOpen, setIsFAQFormOpen] = useState(false);
  const [editingFAQ, setEditingFAQ] = useState<FAQ | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [userLogs, setUserLogs] = useState<UserLog[]>([]);
  const [sentEmails, setSentEmails] = useState<SentEmail[]>([]);
  const [isAddAgentDialogOpen, setIsAddAgentDialogOpen] = useState(false);
  const [isAddingAgent, setIsAddingAgent] = useState(false);
  const [widgetToken, setWidgetToken] = useState<string>('');
  const [embedCode, setEmbedCode] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [appearance, setAppearance] = useState<WidgetAppearance>({
    primaryColor: 'hsl(173 58% 49%)',
    theme: 'light',
    headerTitle: 'Chat with us',
    welcomeMessage: 'Hello! How can we help you today?',
    headerIcon: 'message-square',
    logoUrl: 'https://www.alefeducation.com/wp-content/uploads/2023/10/Alef-Logo-2023-e1697883995428.png',
    launcherIcon: 'message-square',
    showInbox: true,
    showFAQs: false,
    position: 'bottom-right',
    widgetWidth: 350,
    widgetHeight: 480,
    launcherSize: 64,
  });

  const [studentAIConfig, setStudentAIConfig] = useState<StudentAIAssistantConfig>({
      enabled: true,
      systemInstruction: 'You are a friendly and helpful assistant for students. Keep your answers concise and positive. Do not answer questions that are not related to school, education, or the Alef platform. If you cannot answer, politely say so.',
      resolutionKeywords: 'bye, thanks, thank you, got it',
      knowledgeBase: `What's New in Alef Education:

This document outlines the latest features and updates to the Alef Platform, designed to enhance the teaching and learning experience.

For Teachers:

- Grouping: Teachers can now group students for collaborative work, either manually or randomly.
- Freestyle Mode: A new "Freestyle" lesson mode allows students to navigate through lesson cards freely, without a linear progression.
- Assessment Creation: Teachers can create their own assessments using a variety of question types (Multiple Choice, Multiple Response, Text, etc.).
- Language Support: The platform has expanded its language support to include Indonesian, Japanese, and Turkish.
- UI Enhancements: The Class list and student list pages have been updated for better usability.

For Students:
- Refreshed UI: The student dashboard has been visually updated for a more modern and engaging experience.`
  });
  

  async function refreshLocalData() {
      const canned = await getCannedResponses();
      const faqData = await getFAQs();
      const logs = await getUserLogs();
      const categoryData = await getCategoryLabels();
      const emails = await getSentEmails();
      setCannedResponses(canned);
      setFAQs(faqData);
      setUserLogs(logs);
      setCategories(categoryData);
      setSentEmails(emails);
  }

  useEffect(() => {
    refreshLocalData();
    const token = `wid_tok_${Math.random().toString(36).substr(2, 16)}`;
    setWidgetToken(token);
  }, []);

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    setEmbedCode(
        `<script>
  window.chatWidgetConfig = {
    token: "${widgetToken}",
    appearance: ${JSON.stringify(appearance, null, 2)},
    studentAIConfig: ${JSON.stringify(studentAIConfig, null, 2)}
  };
<\/script>
<script src="${origin}/widget.js" async><\/script>`
    );
  }, [widgetToken, appearance, studentAIConfig]);


  const handleAppearanceChange = (field: keyof WidgetAppearance, value: any) => {
    setAppearance(prev => ({ ...prev, [field]: value }));
  };

  const handleStudentAIConfigChange = (field: keyof StudentAIAssistantConfig, value: any) => {
    setStudentAIConfig(prev => ({...prev, [field]: value}));
  }
  
  const handleRemoveLogo = () => {
    handleAppearanceChange('logoUrl', '');
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 1024 * 1024) { // 1MB limit
            toast({ title: "Error", description: "File size should be less than 1MB.", variant: "destructive" });
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
             handleAppearanceChange('logoUrl', reader.result as string);
        }
        reader.readAsDataURL(file);
    }
  }

  const handleSaveChanges = () => {
    // In a real app, you would save the 'appearance' and 'studentAIConfig' states to your database.
    toast({
        title: "Changes Saved!",
        description: "Your widget and AI settings have been saved."
    });
     handleCopyCode();
  }


  const handleCopyCode = () => {
    navigator.clipboard.writeText(embedCode);
    toast({ title: "Copied!", description: "The embed code has been copied to your clipboard." });
  }


  const handleCannedResponseFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as { title: string, content: string };
    
    if (!data.title || !data.content) {
        toast({ title: "Error", description: "Please fill all fields.", variant: "destructive" });
        return;
    }

    if (editingCannedResponse) {
      await updateCannedResponse(editingCannedResponse.id, data);
      toast({ title: "Response Updated", description: "Canned response has been successfully updated." });
    } else {
      await addCannedResponse(data);
      toast({ title: "Response Added", description: "New canned response has been successfully added." });
    }
    await refreshLocalData();
    setIsCannedResponseFormOpen(false);
    setEditingCannedResponse(null);
  };

  const handleEditCannedResponse = (response: CannedResponse) => {
    setEditingCannedResponse(response);
    setIsCannedResponseFormOpen(true);
  };

  const handleDeleteCannedResponse = async (id: string) => {
    await deleteCannedResponse(id);
    await refreshLocalData();
    toast({ title: "Response Deleted", description: "Canned response has been successfully deleted." });
  };
  
  const handleFAQFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as { question: string, answer: string };
    
    if (!data.question || !data.answer) {
        toast({ title: "Error", description: "Please fill all fields.", variant: "destructive" });
        return;
    }

    if (editingFAQ) {
      await updateFAQ(editingFAQ.id, data);
      toast({ title: "FAQ Updated", description: "FAQ has been successfully updated." });
    } else {
      await addFAQ(data);
      toast({ title: "FAQ Added", description: "New FAQ has been successfully added." });
    }
    await refreshLocalData();
    setIsFAQFormOpen(false);
    setEditingFAQ(null);
  };
  
  const handleEditFAQ = (faq: FAQ) => {
    setEditingFAQ(faq);
    setIsFAQFormOpen(true);
  }
  
  const handleDeleteFAQ = async (id: string) => {
      await deleteFAQ(id);
      await refreshLocalData();
      toast({ title: "FAQ Deleted", description: "FAQ has been successfully deleted."});
  }

  const handleCategoryFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const label = formData.get('label') as string;

    if (!label) {
        toast({ title: "Error", description: "Category label cannot be empty.", variant: "destructive" });
        return;
    }

    if (editingCategory) {
        await updateCategoryLabel(editingCategory.id, label);
        toast({ title: "Category Updated" });
    } else {
        await addCategoryLabel(label);
        toast({ title: "Category Added" });
    }
    await refreshLocalData();
    setIsCategoryFormOpen(false);
    setEditingCategory(null);
  }

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setIsCategoryFormOpen(true);
  }

  const handleDeleteCategory = async (id: string) => {
    await deleteCategoryLabel(id);
    await refreshLocalData();
    toast({ title: "Category Deleted", variant: "destructive" });
  }

  const handleDownload = async (format: 'pdf' | 'xls' | 'csv') => {
    setIsDownloading(true);
    try {
      const { fileContent, fileName } = await downloadUserLogsReport({ format });
      
      if (!fileContent) {
          throw new Error("No file content received.");
      }

      let mimeType = '';
      switch (format) {
        case 'pdf':
          mimeType = 'application/pdf';
          break;
        case 'xls':
          mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        case 'csv':
          mimeType = 'text/csv';
          break;
      }

      const byteCharacters = atob(fileContent);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error("Download failed", error);
       toast({
        title: "Download Failed",
        description: "Could not generate the report. Please try again later.",
        variant: "destructive",
      });
    } finally {
        setIsDownloading(false);
    }
  }


  const handleAddAgentSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsAddingAgent(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const role = formData.get('role') as UserType['role'];

    if (!name || !email || !role) {
      toast({ title: "Error", description: "Please fill all fields.", variant: "destructive" });
      setIsAddingAgent(false);
      return;
    }

    try {
      const newAgent = await addAgent({ name, email, role });
      
      await sendWelcomeEmail(newAgent);

      toast({ title: "Agent Added & Invited!", description: `An invitation has been sent to ${email}.` });
      
      await refreshAgents();
      await refreshLocalData();
      
      setIsAddAgentDialogOpen(false);
    } catch (error: any) {
        console.error("Failed to add agent or send email:", error);
        toast({ 
            title: "Operation Failed", 
            description: `Could not add agent or send invitation. ${error.message}. Ensure GMAIL_USER and GMAIL_APP_PASSWORD are configured in the .env file.`,
            variant: "destructive" 
        });
    } finally {
        setIsAddingAgent(false);
    }
  };

  const handleSendWelcomeEmail = async (agent: UserType) => {
    try {
      await sendWelcomeEmail(agent);
      await refreshAgents();
      await refreshLocalData();
      toast({
          title: "Welcome Email Sent!",
          description: (
              <div>
                  <p>An email has been sent to {agent.email}.</p>
                  <p>They can use the link in the email to log in.</p>
              </div>
          )
      });
    } catch (error: any) {
        toast({ title: "Failed to Send Email", description: `${error.message}. Ensure GMAIL_USER and GMAIL_APP_PASSWORD are set.`, variant: "destructive" });
    }
  }

  const handleToggleAgentStatus = async (agentId: string) => {
    await toggleUserStatus(agentId);
    await refreshAgents();
    await refreshLocalData();
    toast({ title: "Agent Status Updated" });
  };
  
  const handleDeleteAgent = async (agentId: string) => {
    await deleteAgentUser(agentId);
    await refreshAgents();
    await refreshLocalData();
    toast({ title: "Agent Deleted", variant: 'destructive' });
  };


  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Settings</h1>
         <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Viewing as:</span>
             <Select value={role} onValueChange={(value: Role) => setRole(value)}>
                <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="Agent">Agent</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                </SelectContent>
            </Select>
        </div>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className={cn("grid w-full", role === 'Admin' ? "grid-cols-8" : "grid-cols-2")}>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
          {role === 'Admin' && (
            <>
                <TabsTrigger value="canned-responses">Canned Responses</TabsTrigger>
                <TabsTrigger value="faqs">FAQs</TabsTrigger>
                <TabsTrigger value="categories">Categories</TabsTrigger>
                <TabsTrigger value="user-logs">User Logs</TabsTrigger>
                <TabsTrigger value="sent-emails">Sent Emails</TabsTrigger>
                <TabsTrigger value="configurations">Widget Config</TabsTrigger>
            </>
          )}
        </TabsList>
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                Make changes to your public information here.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <SettingsForm role={role} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
              <CardDescription>
                Manage your account settings and preferences.
              </CardDescription>
            </CardHeader>
            <CardContent>
                 {role === 'Admin' && (
                    <div className="mt-6">
                        <div className="mt-6">
                            <h3 className="text-lg font-medium flex items-center"><Shield className="mr-2 h-5 w-5" /> Admin Settings</h3>
                            <p className="text-sm text-muted-foreground">These settings are only visible to Admins.</p>
                            <div className="mt-4 space-y-6">
                               <Card>
                                  <CardHeader>
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <CardTitle className="text-base">Manage Agents</CardTitle>
                                        <CardDescription>View existing agents and manage their accounts.</CardDescription>
                                      </div>
                                      <Dialog open={isAddAgentDialogOpen} onOpenChange={setIsAddAgentDialogOpen}>
                                        <DialogTrigger asChild>
                                           <Button><PlusCircle className="mr-2 h-4 w-4" /> Add Agent</Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                          <DialogHeader>
                                            <DialogTitle>Add New Agent</DialogTitle>
                                            <CardDescription>Enter the name, email and role of the agent you want to add.</CardDescription>
                                          </DialogHeader>
                                           <form onSubmit={handleAddAgentSubmit} className="space-y-4 pt-4">
                                              <div>
                                                <Label htmlFor="name">Agent Name</Label>
                                                <Input name="name" type="text" placeholder="Agent Name" required className="flex-1" />
                                              </div>
                                              <div>
                                                <Label htmlFor="email">Agent Email</Label>
                                                <Input name="email" type="email" placeholder="agent@example.com" required className="flex-1" />
                                              </div>
                                              <div>
                                                <Label htmlFor="role">Role</Label>
                                                <Select name="role" required>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select a role" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="agent">Agent</SelectItem>
                                                        <SelectItem value="Admin">Admin</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                              </div>
                                              <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button type="button" variant="outline" disabled={isAddingAgent}>Cancel</Button>
                                                </DialogClose>
                                                <Button type="submit" disabled={isAddingAgent}>
                                                    {isAddingAgent && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                    Add Agent & Send Invite
                                                </Button>
                                              </DialogFooter>
                                            </form>
                                        </DialogContent>
                                      </Dialog>
                                    </div>
                                  </CardHeader>
                                    <CardContent>
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Name</TableHead>
                                                    <TableHead>Email</TableHead>
                                                    <TableHead>Role</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead>Welcome Email</TableHead>
                                                    <TableHead className="text-right">Actions</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {agents.map(agent => (
                                                    <TableRow key={agent.id}>
                                                        <TableCell>{agent.name}</TableCell>
                                                        <TableCell>{agent.email}</TableCell>
                                                        <TableCell className="capitalize">{agent.role}</TableCell>
                                                        <TableCell>
                                                          <Badge variant={agent.status === 'active' ? 'default' : 'secondary'}>
                                                              {agent.status === 'active' ? 'Active' : 'Disabled'}
                                                          </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={agent.welcomeEmailSent ? 'default' : 'secondary'}>
                                                                {agent.welcomeEmailSent ? 'Sent' : 'Not Sent'}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                          <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                              <Button variant="ghost" size="sm">...</Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent>
                                                              <DropdownMenuItem
                                                                onClick={() => handleSendWelcomeEmail(agent)}
                                                                disabled={!agent.id}
                                                              >
                                                                <Mail className="mr-2 h-4 w-4" />
                                                                {agent.welcomeEmailSent ? 'Resend' : 'Send'} Welcome Email
                                                              </DropdownMenuItem>
                                                              <DropdownMenuItem onClick={() => handleToggleAgentStatus(agent.id)}>
                                                                {agent.status === 'active' ? <UserX className="mr-2 h-4 w-4" /> : <UserCheck className="mr-2 h-4 w-4" />}
                                                                {agent.status === 'active' ? 'Disable' : 'Enable'} Agent
                                                              </DropdownMenuItem>
                                                              <DropdownMenuSeparator />
                                                              <AlertDialog>
                                                                <AlertDialogTrigger asChild>
                                                                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                                    Delete Agent
                                                                  </DropdownMenuItem>
                                                                </AlertDialogTrigger>
                                                                <AlertDialogContent>
                                                                    <AlertDialogHeader>
                                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                        <AlertDialogDescription>This will permanently delete this agent's account.</AlertDialogDescription>
                                                                    </AlertDialogHeader>
                                                                    <AlertDialogFooter>
                                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                        <AlertDialogAction onClick={() => handleDeleteAgent(agent.id)}>Delete</AlertDialogAction>
                                                                    </AlertDialogFooter>
                                                                </AlertDialogContent>
                                                              </AlertDialog>
                                                            </DropdownMenuContent>
                                                          </DropdownMenu>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
          </Card>
        </TabsContent>
        {role === 'Admin' && (
            <>
                <TabsContent value="canned-responses">
                    <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="flex items-center"><Book className="mr-2 h-5 w-5" /> Canned Responses</CardTitle>
                                <CardDescription>Manage predefined responses for quick replies.</CardDescription>
                            </div>
                            <Dialog open={isCannedResponseFormOpen} onOpenChange={(isOpen) => { setIsCannedResponseFormOpen(isOpen); if (!isOpen) setEditingCannedResponse(null); }}>
                                <DialogTrigger asChild>
                                <Button onClick={() => { setEditingCannedResponse(null); setIsCannedResponseFormOpen(true); }}><PlusCircle className="mr-2 h-4 w-4" /> Add Response</Button>
                                </DialogTrigger>
                                <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{editingCannedResponse ? 'Edit Canned Response' : 'Add Canned Response'}</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleCannedResponseFormSubmit} className="space-y-4">
                                    <div>
                                    <Label htmlFor="title">Title</Label>
                                    <Input id="title" name="title" defaultValue={editingCannedResponse?.title} required />
                                    </div>
                                    <div>
                                    <Label htmlFor="content">Content</Label>
                                    <Textarea id="content" name="content" defaultValue={editingCannedResponse?.content} required />
                                    </div>
                                    <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button type="submit">Save</Button>
                                    </DialogFooter>
                                </form>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Content</TableHead>
                            <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cannedResponses.map((response) => (
                            <TableRow key={response.id}>
                                <TableCell className="font-medium">{response.title}</TableCell>
                                <TableCell className="max-w-md truncate">{response.content}</TableCell>
                                <TableCell>
                                    <div className="flex gap-2">
                                    <Button variant="ghost" size="icon" onClick={() => handleEditCannedResponse(response)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>This will permanently delete this canned response.</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteCannedResponse(response.id)}>Delete</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                                </TableCell>
                            </TableRow>
                            ))}
                        </TableBody>
                        </Table>
                    </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="faqs">
                    <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="flex items-center"><HelpCircle className="mr-2 h-5 w-5" /> FAQs</CardTitle>
                                <CardDescription>Manage Frequently Asked Questions for self-service support.</CardDescription>
                            </div>
                            <Dialog open={isFAQFormOpen} onOpenChange={(isOpen) => { setIsFAQFormOpen(isOpen); if (!isOpen) setEditingFAQ(null); }}>
                                <DialogTrigger asChild>
                                <Button onClick={() => { setEditingFAQ(null); setIsFAQFormOpen(true); }}><PlusCircle className="mr-2 h-4 w-4" /> Add FAQ</Button>
                                </DialogTrigger>
                                <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{editingFAQ ? 'Edit FAQ' : 'Add FAQ'}</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleFAQFormSubmit} className="space-y-4">
                                    <div>
                                    <Label htmlFor="question">Question</Label>
                                    <Input id="question" name="question" defaultValue={editingFAQ?.question} required />
                                    </div>
                                    <div>
                                    <Label htmlFor="answer">Answer</Label>
                                    <Textarea id="answer" name="answer" defaultValue={editingFAQ?.answer} required />
                                    </div>
                                    <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button type="submit">Save</Button>
                                    </DialogFooter>
                                </form>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Question</TableHead>
                            <TableHead>Answer</TableHead>
                            <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {faqs.map((faq) => (
                            <TableRow key={faq.id}>
                                <TableCell className="font-medium max-w-sm truncate">{faq.question}</TableCell>
                                <TableCell className="max-w-md truncate">{faq.answer}</TableCell>
                                <TableCell>
                                <div className="flex gap-2">
                                    <Button variant="ghost" size="icon" onClick={() => handleEditFAQ(faq)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                        <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>This will permanently delete this FAQ.</AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteFAQ(faq.id)}>Delete</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                                </TableCell>
                            </TableRow>
                            ))}
                        </TableBody>
                        </Table>
                    </CardContent>
                    </Card>
                </TabsContent>
                
                <TabsContent value="categories">
                    <Card>
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <div>
                                    <CardTitle className="flex items-center"><ListTree className="mr-2 h-5 w-5" /> Conversation Categories</CardTitle>
                                    <CardDescription>Manage the categories used for classifying conversations.</CardDescription>
                                </div>
                                <Dialog open={isCategoryFormOpen} onOpenChange={(isOpen) => { setIsCategoryFormOpen(isOpen); if (!isOpen) setEditingCategory(null); }}>
                                    <DialogTrigger asChild>
                                        <Button onClick={() => { setEditingCategory(null); setIsCategoryFormOpen(true); }}><PlusCircle className="mr-2 h-4 w-4" /> Add Category</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>{editingCategory ? 'Edit Category' : 'Add New Category'}</DialogTitle>
                                        </DialogHeader>
                                        <form onSubmit={handleCategoryFormSubmit} className="space-y-4 pt-4">
                                            <div>
                                                <Label htmlFor="label">Category Label</Label>
                                                <Input id="label" name="label" defaultValue={editingCategory?.label} required />
                                            </div>
                                            <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button type="button" variant="outline">Cancel</Button>
                                                </DialogClose>
                                                <Button type="submit">Save</Button>
                                            </DialogFooter>
                                        </form>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </CardHeader>
                        <CardContent>
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Label</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {categories.map((cat) => (
                                        <TableRow key={cat.id}>
                                            <TableCell className="font-medium">{cat.label}</TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex gap-2 justify-end">
                                                    <Button variant="ghost" size="icon" onClick={() => handleEditCategory(cat)}>
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>This will permanently delete the category "{cat.label}". This action cannot be undone.</AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteCategory(cat.id)}>Delete</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                             </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="user-logs">
                    <Card>
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <div>
                                    <CardTitle className="flex items-center"><FileText className="mr-2 h-5 w-5" /> User Management Logs</CardTitle>
                                    <CardDescription>Audit trail of changes made to user profiles.</CardDescription>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button disabled={isDownloading}>
                                            {isDownloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                                            Download Report
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onClick={() => handleDownload('pdf')}>PDF</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleDownload('xls')}>XLS</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleDownload('csv')}>CSV</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Timestamp</TableHead>
                                        <TableHead>Agent</TableHead>
                                        <TableHead>User</TableHead>
                                        <TableHead>Action</TableHead>
                                        <TableHead>Details</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {userLogs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell>{log.timestamp}</TableCell>
                                            <TableCell>{log.agent}</TableCell>
                                            <TableCell>{log.user}</TableCell>
                                            <TableCell>{log.action}</TableCell>
                                            <TableCell className="max-w-md truncate">{log.details}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="sent-emails">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center"><Send className="mr-2 h-5 w-5" /> Sent Emails Log</CardTitle>
                            <CardDescription>An audit trail of all emails sent from the system.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Timestamp</TableHead>
                                        <TableHead>To</TableHead>
                                        <TableHead>Subject</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Message ID</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sentEmails.map((email) => (
                                        <TableRow key={email.id}>
                                            <TableCell>{email.timestamp}</TableCell>
                                            <TableCell>{email.to}</TableCell>
                                            <TableCell>{email.subject}</TableCell>
                                            <TableCell>
                                                <Badge variant={email.status === 'Sent' ? 'default' : 'destructive'}>
                                                    {email.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-mono text-xs">{email.messageId || 'N/A'}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="configurations">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center"><SettingsIcon className="mr-2 h-5 w-5" /> Widget & AI Configuration</CardTitle>
                            <CardDescription>Manage the embeddable chat widget and the student-facing AI assistant.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Tabs defaultValue="appearance" className="w-full">
                                <TabsList className="grid w-full grid-cols-3">
                                    <TabsTrigger value="appearance">Appearance</TabsTrigger>
                                    <TabsTrigger value="embed">Embed</TabsTrigger>
                                    <TabsTrigger value="ai-assistant">AI Assistant</TabsTrigger>
                                </TabsList>
                                <TabsContent value="appearance" className="mt-6">
                                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                                        <div className="lg:col-span-3">
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle>Widget Appearance</CardTitle>
                                                    <CardDescription>Customize the look and feel of your chat widget.</CardDescription>
                                                </CardHeader>
                                                <CardContent className="space-y-2">
                                                    <Accordion type="multiple" defaultValue={['colors', 'header', 'launcher', 'sizing', 'functionality']} className="w-full">
                                                        <AccordionItem value="colors">
                                                            <AccordionTrigger>
                                                                <h4 className="font-semibold text-base flex items-center"><Palette className="mr-2 h-5 w-5" /> Colors</h4>
                                                            </AccordionTrigger>
                                                            <AccordionContent className="pt-4 space-y-4">
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="primary-color">Primary Color</Label>
                                                                    <Input 
                                                                        id="primary-color" 
                                                                        type="color"
                                                                        value={appearance.primaryColor}
                                                                        onChange={(e) => handleAppearanceChange('primaryColor', e.target.value)} 
                                                                    />
                                                                    <p className="text-sm text-muted-foreground">The main color for buttons, links, and the widget header.</p>
                                                                </div>
                                                                <div className="flex items-center space-x-2">
                                                                    <Label htmlFor="widget-theme">Widget Theme</Label>
                                                                    <Select 
                                                                        value={appearance.theme} 
                                                                        onValueChange={(value: 'light' | 'dark') => handleAppearanceChange('theme', value)}
                                                                    >
                                                                        <SelectTrigger className="w-[120px]">
                                                                            <SelectValue />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value="light">Light</SelectItem>
                                                                            <SelectItem value="dark">Dark</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                </div>
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                        <AccordionItem value="header">
                                                            <AccordionTrigger>
                                                                <h4 className="font-semibold text-base flex items-center"><MessageSquare className="mr-2 h-5 w-5" /> Header</h4>
                                                            </AccordionTrigger>
                                                            <AccordionContent className="pt-4 space-y-4">
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="header-title">Header Title</Label>
                                                                    <Input 
                                                                        id="header-title" 
                                                                        value={appearance.headerTitle}
                                                                        onChange={(e) => handleAppearanceChange('headerTitle', e.target.value)}
                                                                    />
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="welcome-message">Welcome Message</Label>
                                                                    <Textarea 
                                                                        id="welcome-message" 
                                                                        value={appearance.welcomeMessage}
                                                                        onChange={(e) => handleAppearanceChange('welcomeMessage', e.target.value)}
                                                                    />
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="header-icon">Header Icon</Label>
                                                                    <Select 
                                                                        value={appearance.headerIcon}
                                                                        onValueChange={(value: WidgetAppearance['headerIcon']) => handleAppearanceChange('headerIcon', value)}
                                                                    >
                                                                        <SelectTrigger>
                                                                            <SelectValue />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value="message-square">Message Square</SelectItem>
                                                                            <SelectItem value="sparkles">Sparkles</SelectItem>
                                                                            <SelectItem value="user">User</SelectItem>
                                                                            <SelectItem value="bot">Bot</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label>Logo</Label>
                                                                    <div className="flex items-center gap-4">
                                                                        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center border", appearance.logoUrl ? 'p-1' : 'bg-muted')}>
                                                                            {appearance.logoUrl ? (
                                                                                <Image src={appearance.logoUrl} alt="Logo Preview" width={40} height={40} className="h-full w-full object-contain" />
                                                                            ) : <ImageIcon className="h-5 w-5 text-muted-foreground" />}
                                                                        </div>
                                                                        <Input id="logo-upload" type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                                                                        <Label htmlFor="logo-upload" className="cursor-pointer">
                                                                            <Button type="button" variant="outline" asChild>
                                                                                <span><Upload className="mr-2 h-4 w-4" /> Upload Image</span>
                                                                            </Button>
                                                                        </Label>
                                                                         {appearance.logoUrl && (
                                                                            <Button type="button" variant="ghost" size="icon" onClick={handleRemoveLogo}>
                                                                                <Trash2 className="h-4 w-4 text-destructive" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                        <AccordionItem value="launcher">
                                                            <AccordionTrigger>
                                                                <h4 className="font-semibold text-base flex items-center"><ImageIcon className="mr-2 h-5 w-5" /> Launcher</h4>
                                                            </AccordionTrigger>
                                                            <AccordionContent className="pt-4">
                                                                <div className="grid grid-cols-2 gap-6">
                                                                    <div className="space-y-2">
                                                                        <Label htmlFor="launcher-icon">Launcher Icon</Label>
                                                                        <Select 
                                                                            value={appearance.launcherIcon}
                                                                            onValueChange={(value: WidgetAppearance['launcherIcon']) => handleAppearanceChange('launcherIcon', value)}
                                                                        >
                                                                            <SelectTrigger className="w-[180px]">
                                                                                <SelectValue />
                                                                            </SelectTrigger>
                                                                            <SelectContent>
                                                                                <SelectItem value="message-square">Message Square</SelectItem>
                                                                                <SelectItem value="help-circle">Help Circle</SelectItem>
                                                                                <SelectItem value="bot">Bot</SelectItem>
                                                                                <SelectItem value="x">Close</SelectItem>
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <Label htmlFor="widget-position">Position</Label>
                                                                        <Select 
                                                                            value={appearance.position}
                                                                            onValueChange={(value: WidgetAppearance['position']) => handleAppearanceChange('position', value)}
                                                                        >
                                                                            <SelectTrigger className="w-[180px]">
                                                                                <SelectValue />
                                                                            </SelectTrigger>
                                                                            <SelectContent>
                                                                                <SelectItem value="bottom-right">Bottom Right</SelectItem>
                                                                                <SelectItem value="bottom-left">Bottom Left</SelectItem>
                                                                                <SelectItem value="top-right">Top Right</SelectItem>
                                                                                <SelectItem value="top-left">Top Left</SelectItem>
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                </div>
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                        <AccordionItem value="sizing">
                                                            <AccordionTrigger>
                                                                <h4 className="font-semibold text-base flex items-center"><Ruler className="mr-2 h-5 w-5" /> Sizing</h4>
                                                            </AccordionTrigger>
                                                            <AccordionContent className="pt-4 space-y-4">
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="widget-width">Widget Width (px)</Label>
                                                                    <Slider 
                                                                        id="widget-width"
                                                                        min={300} max={500} step={10}
                                                                        value={[appearance.widgetWidth]}
                                                                        onValueChange={([value]) => handleAppearanceChange('widgetWidth', value)}
                                                                    />
                                                                    <span className="text-sm text-muted-foreground">{appearance.widgetWidth}px</span>
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="widget-height">Widget Height (px)</Label>
                                                                    <Slider 
                                                                        id="widget-height"
                                                                        min={400} max={800} step={10}
                                                                        value={[appearance.widgetHeight]}
                                                                        onValueChange={([value]) => handleAppearanceChange('widgetHeight', value)}
                                                                    />
                                                                    <span className="text-sm text-muted-foreground">{appearance.widgetHeight}px</span>
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="launcher-size">Launcher Size (px)</Label>
                                                                    <Slider 
                                                                        id="launcher-size"
                                                                        min={48} max={96} step={4}
                                                                        value={[appearance.launcherSize]}
                                                                        onValueChange={([value]) => handleAppearanceChange('launcherSize', value)}
                                                                    />
                                                                    <span className="text-sm text-muted-foreground">{appearance.launcherSize}px</span>
                                                                </div>
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                        <AccordionItem value="functionality" className="border-b-0">
                                                            <AccordionTrigger>
                                                                <h4 className="font-semibold text-base flex items-center"><SettingsIcon className="mr-2 h-5 w-5" /> Functionality</h4>
                                                            </AccordionTrigger>
                                                            <AccordionContent className="pt-4 space-y-4">
                                                                <div className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                                                    <div className="space-y-0.5">
                                                                        <Label>Show Inbox</Label>
                                                                        <CardDescription>Allow users to see their past conversations.</CardDescription>
                                                                    </div>
                                                                    <Switch 
                                                                        checked={appearance.showInbox}
                                                                        onCheckedChange={(checked) => handleAppearanceChange('showInbox', checked)}
                                                                    />
                                                                </div>
                                                                <div className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                                                    <div className="space-y-0.5">
                                                                        <Label>Show FAQs</Label>
                                                                        <CardDescription>Provide a self-service FAQ section inside the widget.</CardDescription>
                                                                    </div>
                                                                    <Switch 
                                                                        checked={appearance.showFAQs}
                                                                        onCheckedChange={(checked) => handleAppearanceChange('showFAQs', checked)}
                                                                    />
                                                                </div>
                                                            </AccordionContent>
                                                        </AccordionItem>
                                                    </Accordion>
                                                </CardContent>
                                                <CardFooter>
                                                    <Button onClick={handleSaveChanges}>Save Changes & Copy Code</Button>
                                                </CardFooter>
                                            </Card>
                                        </div>
                                        <div className="lg:col-span-2">
                                            <Card className="sticky top-24">
                                                <CardHeader>
                                                    <CardTitle>Widget Preview</CardTitle>
                                                </CardHeader>
                                                <CardContent className="h-[720px] bg-muted/20 rounded-lg p-4 relative overflow-hidden flex items-center justify-center">
                                                    <ChatWidget appearance={appearance} studentAIConfig={studentAIConfig} isPreview={true} />
                                                </CardContent>
                                            </Card>
                                        </div>
                                    </div>
                                </TabsContent>
                                <TabsContent value="embed" className="mt-6">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Embed Widget</CardTitle>
                                            <CardDescription>Copy and paste this script into your website's HTML to embed the chat widget.</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div>
                                                <Label htmlFor="widget-token">Widget Token</Label>
                                                <div className="flex items-center gap-2">
                                                    <Input id="widget-token" type="text" readOnly value={widgetToken} />
                                                    <Button variant="outline" size="icon" onClick={() => { navigator.clipboard.writeText(widgetToken); toast({title: "Token Copied!"})}}>
                                                        <Code className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-1">This token authenticates your widget. Keep it secure.</p>
                                            </div>
                                            <div>
                                                <Label>Embed Script</Label>
                                                <pre className="p-4 rounded-md bg-muted text-sm overflow-x-auto">
                                                    <code>{embedCode}</code>
                                                </pre>
                                                <Button onClick={handleCopyCode} className="mt-2">Copy Code</Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                                <TabsContent value="ai-assistant" className="mt-6">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Student AI Assistant</CardTitle>
                                            <CardDescription>Configure the AI agent that automatically responds to students.</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-6">
                                            <div className="flex flex-row items-center justify-between rounded-lg border p-4">
                                                <div className="space-y-0.5">
                                                    <Label className="text-base">Enable Student AI Assistant</Label>
                                                    <CardDescription>
                                                        When enabled, the AI will handle initial student conversations.
                                                    </CardDescription>
                                                </div>
                                                <Switch
                                                    checked={studentAIConfig.enabled}
                                                    onCheckedChange={(checked) => handleStudentAIConfigChange('enabled', checked)}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="ai-instructions">AI Personality & Instructions</Label>
                                                <Textarea 
                                                    id="ai-instructions"
                                                    rows={5}
                                                    value={studentAIConfig.systemInstruction}
                                                    onChange={(e) => handleStudentAIConfigChange('systemInstruction', e.target.value)}
                                                    placeholder="e.g., You are a friendly bot named Alef. Keep answers short."
                                                />
                                                <p className="text-sm text-muted-foreground">Define how the AI should behave and what it should say.</p>
                                            </div>
                                             <div className="space-y-2">
                                                <Label htmlFor="resolution-keywords">Auto-Resolution Keywords</Label>
                                                <Input 
                                                    id="resolution-keywords"
                                                    value={studentAIConfig.resolutionKeywords}
                                                    onChange={(e) => handleStudentAIConfigChange('resolutionKeywords', e.target.value)}
                                                />
                                                <p className="text-sm text-muted-foreground">Comma-separated words or phrases. If a student says one of these, the AI will automatically close the chat.</p>
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="knowledge-base">Knowledge Base</Label>
                                                <Textarea 
                                                    id="knowledge-base"
                                                    rows={8}
                                                    value={studentAIConfig.knowledgeBase}
                                                    onChange={(e) => handleStudentAIConfigChange('knowledgeBase', e.target.value)}
                                                    placeholder="Paste any information, FAQs, or documentation here for the AI to learn from."
                                                />
                                                <p className="text-sm text-muted-foreground">Provide context and information for the AI to use when answering questions.</p>
                                            </div>
                                        </CardContent>
                                        <CardFooter>
                                            <Button onClick={handleSaveChanges}>Save AI Configuration</Button>
                                        </CardFooter>
                                    </Card>
                                </TabsContent>
                            </Tabs>
                        </CardContent>
                    </Card>
                </TabsContent>
            </>
          )}
      </Tabs>
    </div>
  );
}
