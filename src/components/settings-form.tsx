
'use client';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';
import { Shield } from 'lucide-react';
import { updateUser } from '@/lib/actions';

const formSchema = z.object({
  username: z.string().min(2, 'Username must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email.'),
  bio: z.string().max(160).optional(),
});

type SettingsFormValues = z.infer<typeof formSchema>;

interface SettingsFormProps {
  role: 'Agent' | 'Admin';
}

export function SettingsForm({ role }: SettingsFormProps) {
  const { toast } = useToast();
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: 'agent_user',
      email: 'agent@alef.com',
      bio: 'I am a support agent.',
    },
  });

  async function onSubmit(data: SettingsFormValues) {
    // In a real app, you'd get the current user's ID.
    // For this prototype, we'll hardcode the main agent's ID.
    const agentIdToUpdate = 'agent1';
    
    try {
        await updateUser(agentIdToUpdate, { name: data.username, email: data.email });
        toast({
            title: 'Profile Updated',
            description: 'Your profile has been updated successfully.',
        });
    } catch (error) {
        toast({
            title: 'Update Failed',
            description: 'Could not update your profile. Please try again.',
            variant: 'destructive'
        });
    }
    console.log(data);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input placeholder="Your username" {...field} />
              </FormControl>
              <FormDescription>
                This is your public display name.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="Your email" {...field} />
              </FormControl>
              <FormDescription>
                This is the email you use to log in.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio</FormLabel>
              <FormControl>
                <Input placeholder="A little about yourself" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {role === 'Admin' && (
           <div className="space-y-6">
            <Separator />
            <div>
                <h3 className="text-lg font-medium flex items-center"><Shield className="mr-2 h-5 w-5" /> Admin Settings</h3>
                <p className="text-sm text-muted-foreground">These settings are only visible to Admins.</p>
            </div>
            {/* Add Admin-specific form fields here */}
            <p>Admin-specific profile settings...</p>
          </div>
        )}

        <Button type="submit">Update Profile</Button>
      </form>
    </Form>
  );
}
