
"use client";

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bot, LayoutDashboard, MessageSquare, Users, Settings, LogOut, Moon, Sun, BarChart, ChevronDown, Handshake, Star, ListTree, Clock } from "lucide-react"
import { Avatar, AvatarFallback } from "./ui/avatar"
import { Button } from "./ui/button"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { logout } from "@/app/login/actions";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu"


export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme, theme } = useTheme();

  const isActive = (path: string, exact = false) => {
    if (exact) return pathname === path;
    return pathname.startsWith(path);
  };
  
  const handleLogout = async () => {
      try {
        await signOut(auth);
      } catch {
        // ignore client sign-out errors; the server session is the source of truth
      }
      // Clears the httpOnly session cookie and redirects to /login.
      await logout();
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 sm:px-6">
       <div className="flex items-center gap-2">
         <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-primary hover:text-primary/90">
            <Bot className="h-6 w-6" />
            <span>Agent AI Assist</span>
        </Link>
       </div>
       <nav className="hidden flex-col gap-1 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
          <Link
              href="/"
              className={cn("flex items-center gap-2 rounded-lg px-3 py-2 transition-all hover:text-primary", 
                isActive("/", true) ? "bg-muted text-primary" : "text-muted-foreground"
              )}
            >
              <LayoutDashboard className="h-5 w-5" />
              Dashboard
            </Link>
            <Link
              href="/conversations"
              className={cn("flex items-center gap-2 rounded-lg px-3 py-2 transition-all hover:text-primary", 
                isActive("/conversations") ? "bg-muted text-primary" : "text-muted-foreground"
              )}
            >
              <MessageSquare className="h-5 w-5" />
              Conversations
            </Link>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className={cn("flex items-center gap-2 rounded-lg px-3 py-2 transition-all hover:text-primary", 
                    isActive("/analytics") ? "bg-muted text-primary" : "text-muted-foreground"
                  )}>
                      <BarChart className="h-5 w-5" />
                      Analytics
                      <ChevronDown className="h-4 w-4" />
                  </Button>
              </DropdownMenuTrigger>
              <DropdownMenuPortal>
                  <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => router.push('/analytics/conversions')}>
                          <Handshake className="mr-2 h-4 w-4" />
                          <span>Conversions</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => router.push('/analytics/satisfaction')}>
                          <Star className="mr-2 h-4 w-4" />
                          <span>Satisfaction</span>
                      </DropdownMenuItem>
                       <DropdownMenuItem onClick={() => router.push('/analytics/categories')}>
                          <ListTree className="mr-2 h-4 w-4" />
                          <span>Categories</span>
                      </DropdownMenuItem>
                       <DropdownMenuItem onClick={() => router.push('/analytics/spent-time')}>
                          <Clock className="mr-2 h-4 w-4" />
                          <span>Spent Time</span>
                      </DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenu>

            <Link
              href="/users"
              className={cn("flex items-center gap-2 rounded-lg px-3 py-2 transition-all hover:text-primary", 
                isActive("/users") ? "bg-muted text-primary" : "text-muted-foreground"
              )}
            >
              <Users className="h-5 w-5" />
              Users
            </Link>
            <Link
              href="/settings"
               className={cn("flex items-center gap-2 rounded-lg px-3 py-2 transition-all hover:text-primary", 
                isActive("/settings") ? "bg-muted text-primary" : "text-muted-foreground"
              )}
            >
              <Settings className="h-5 w-5" />
              Settings
            </Link>
       </nav>
       <div className="flex items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-9 w-9 bg-primary text-primary-foreground">
                        <AvatarFallback>AG</AvatarFallback>
                    </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/settings')}>
                    <Users className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                </DropdownMenuItem>
                 <DropdownMenuItem onClick={() => theme === 'dark' ? setTheme('light') : setTheme('dark')}>
                    {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                    <span>Toggle Theme</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/settings')}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
       </div>
    </header>
  )
}
