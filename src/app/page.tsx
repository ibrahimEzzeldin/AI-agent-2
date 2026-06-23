
"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { getUsers } from "@/lib/actions";
import { StatsCard } from "@/components/stats-card";
import { ConversationsStatusChart } from "@/components/conversations-status-chart";
import { AgentPerformanceChart } from "@/components/agent-performance-chart";
import { PerformanceTrendCard } from "@/components/performance-trend-card";
import {
  Activity,
  Users,
  MessageSquare,
  CheckCircle,
  Zap,
  BarChart,
  Palette,
} from "lucide-react";
import type { User } from "@/lib/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AgentStatusList } from "@/components/agent-status-list";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAgentContext } from "@/context/agent-context";
import { useConversationContext } from "@/context/conversation-context";
import { UserActivityFeed } from "@/components/user-activity-feed";


type FilterStatus = "total" | "responded" | "pending" | "closed";

export default function DashboardPage() {
  const [activeUsers, setActiveUsers] = useState<User[]>([]);
  const { agents } = useAgentContext();
  const { conversations } = useConversationContext();
  
  const [chartColors, setChartColors] = useState({
    'Pending': 'hsl(var(--chart-1))',
    'Responded': 'hsl(var(--chart-2))',
    'Closed': 'hsl(var(--chart-3))',
  });

  useEffect(() => {
    async function loadData() {
      const activeUsersData = await getUsers();
      setActiveUsers(activeUsersData);
    }
    loadData();
  }, []);

  const handleColorChange = (status: keyof typeof chartColors, color: string) => {
    setChartColors(prev => ({ ...prev, [status]: color }));
  }


  const totalConversations = conversations.length;
  const respondedConversations = conversations.filter(
    (c) => c.status === "responded"
  ).length;
  const pendingConversations = conversations.filter(
    (c) => c.status === "pending"
  ).length;
  const closedConversations = conversations.filter(
    (c) => c.status === "closed"
  ).length;

  const firstResolutionConversations = conversations.filter(
    (c) =>
      c.status === "closed" &&
      c.messages.filter((m) => m.sender === "agent").length <= 1
  ).length;

  const totalAgents = agents.length;

  const conversationStatusData = [
    { status: "Pending", count: pendingConversations, fill: chartColors['Pending'] },
    { status: "Responded", count: respondedConversations, fill: chartColors['Responded'] },
    { status: "Closed", count: closedConversations, fill: chartColors['Closed'] },
  ];
  
  const performanceData = {
      firstResponseTime: "2m 15s",
      resolutionTime: "5m 30s",
      waitTime: "1m 5s",
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
      <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      </div>
      <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <StatsCard
                title="Total Conversations"
                value={totalConversations.toString()}
                icon={MessageSquare}
                description="All conversations including pending and resolved."
            />
            <StatsCard
                title="Responded"
                value={respondedConversations.toString()}
                icon={CheckCircle}
                description="Conversations that have been responded to."
            />
            <StatsCard
                title="Pending"
                value={pendingConversations.toString()}
                icon={Activity}
                description="Conversations waiting for an agent's response."
            />
            <StatsCard
                title="First Resolution"
                value={`${
                closedConversations > 0
                    ? ((firstResolutionConversations / closedConversations) * 100).toFixed(0)
                    : 0
                }%`}
                icon={Zap}
                description="Issues resolved on the first reply."
            />
            <Dialog>
                <DialogTrigger asChild>
                    <div className="cursor-pointer">
                         <StatsCard
                            title="Available Agents"
                            value={totalAgents.toString()}
                            icon={Users}
                            description="Agents available to handle inquiries."
                        />
                    </div>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Agent Status</DialogTitle>
                        <CardDescription>
                            A list of all agents and their current status.
                        </CardDescription>
                    </DialogHeader>
                    <AgentStatusList agents={agents} />
                </DialogContent>
            </Dialog>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
              <CardHeader>
                <CardTitle>Live User Activity</CardTitle>
                <CardDescription>A real-time feed of user actions on the platform.</CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <UserActivityFeed users={activeUsers.slice(0, 7)} />
              </CardContent>
               <CardFooter>
                    <Button asChild size="sm" variant="outline">
                        <Link href="/users">View All Users</Link>
                    </Button>
                </CardFooter>
          </Card>
          <Card className="col-span-4 lg:col-span-3">
              <CardHeader>
              <CardTitle>Conversation Status</CardTitle>
              <CardDescription>
                  A breakdown of conversation statuses.
              </CardDescription>
              </CardHeader>
              <CardContent>
              <ConversationsStatusChart data={conversationStatusData} />
              </CardContent>
          </Card>
          </div>
           <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="item-1">
                  <AccordionTrigger>
                      <div className="flex items-center gap-2 text-base">
                          <Palette className="h-5 w-5" /> Customize Chart Appearance
                      </div>
                  </AccordionTrigger>
                  <AccordionContent>
                      <Card>
                          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                              {Object.entries(chartColors).map(([name, color]) => (
                                  <div key={name} className="space-y-2">
                                      <Label htmlFor={`color-${name}`}>{name}</Label>
                                      <div className="relative">
                                          <Input 
                                              id={`color-${name}`}
                                              type="color" 
                                              value={color}
                                              onChange={(e) => handleColorChange(name as keyof typeof chartColors, e.target.value)}
                                              className="w-full h-10 p-1"
                                          />
                                      </div>
                                  </div>
                              ))}
                          </CardContent>
                      </Card>
                  </AccordionContent>
              </AccordionItem>
          </Accordion>
           <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <PerformanceTrendCard 
              firstResponseTime={performanceData.firstResponseTime}
              resolutionTime={performanceData.resolutionTime}
              waitTime={performanceData.waitTime}
            />
             <Card className="col-span-4 lg:col-span-3">
              <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart className="mr-2 h-5 w-5 text-muted-foreground" />
                Agent Performance
              </CardTitle>
              <CardDescription>
                  A breakdown of agent performance metrics.
              </CardDescription>
              </CardHeader>
              <CardContent>
                <AgentPerformanceChart />
              </CardContent>
          </Card>
          </div>
      </div>
    </div>
  );
}
