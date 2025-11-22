
'use client';

import { useState, useEffect, useRef } from 'react';
import { Bot, Loader2, Send, User, Sparkles, ShieldCheck } from 'lucide-react';
import { smartAgentChat } from '@/ai/flows/smart-agent-chat';
import type { Message } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/context/i18n';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase';
import { getGoogleAccessToken } from '@/lib/google-auth';
import { useToast } from '@/hooks/use-toast';

export default function SmartAgentPage() {
  const { t } = useI18n();
  const { user: authUser } = useUser();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isGoogleAuthReady, setIsGoogleAuthReady] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (authUser) {
      getGoogleAccessToken(authUser, true)
        .then(() => setIsGoogleAuthReady(true))
        .catch(() => setIsGoogleAuthReady(false));
    }
  }, [authUser]);

  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
        if (viewport) {
          viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [messages, isLoading]);


  const handleSendMessage = async (e: React.FormEvent, messageContent?: string) => {
    e.preventDefault();
    
    if (!authUser) {
      toast({ variant: "destructive", title: t('smartAgent.errors.notLoggedIn.title'), description: t('smartAgent.errors.notLoggedIn.description') });
      return;
    }
    
    if (!isGoogleAuthReady) {
       toast({ variant: "destructive", title: t('smartAgent.errors.authRequired.title'), description: t('smartAgent.errors.authRequired.description') });
       return;
    }

    const currentMessage = messageContent || input;
    if (!currentMessage.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: currentMessage };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const accessToken = await getGoogleAccessToken(authUser, true);
      const response = await smartAgentChat({ messages: newMessages, accessToken });
      setMessages([...newMessages, response]);
    } catch (error: any) {
      console.error('Failed to get response from smart agent:', error);
      let errorMessageContent = t('smartAgent.errors.genericError');
      if (error.message.includes('UNAUTHENTICATED')) {
        errorMessageContent = t('smartAgent.errors.authFailed');
        setIsGoogleAuthReady(false);
      }
      const errorMessage: Message = {
        role: 'model',
        content: errorMessageContent,
      };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGrantPermission = async () => {
    if (!authUser) return;
    setIsAuthLoading(true);
    try {
      await getGoogleAccessToken(authUser);
      setIsGoogleAuthReady(true);
      toast({ title: t('smartAgent.auth.success.title'), description: t('smartAgent.auth.success.description') });
    } catch (error: any) {
      if (!error.message.includes('popup_closed')) {
        toast({ variant: "destructive", title: t('smartAgent.auth.denied.title'), description: t('smartAgent.auth.denied.description') });
      }
      setIsGoogleAuthReady(false);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const suggestionPrompts = [
    t('smartAgent.suggestions.prompt1'),
    t('smartAgent.suggestions.prompt2'),
    t('smartAgent.suggestions.prompt3'),
    t('smartAgent.suggestions.prompt4')
  ];

  const handleSuggestionClick = (e: React.MouseEvent, prompt: string) => {
    if (!isGoogleAuthReady) {
       toast({ variant: "destructive", title: t('smartAgent.errors.authRequired.title'), description: t('smartAgent.errors.authRequired.description') });
       return;
    }
    handleSendMessage(e, prompt);
  }

  return (
    <>
      <PageHeader
        title={t('smartAgent.title')}
        description={t('smartAgent.description')}
      />
      <Card className="h-[75vh] flex flex-col">
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full" ref={scrollAreaRef}>
            <div className="space-y-6 pb-4 px-6 pt-6">
              {messages.length === 0 && !isLoading && (
                <div className="text-center text-muted-foreground pt-10">
                  <Sparkles className="mx-auto h-12 w-12 mb-4" />
                  <h3 className="text-lg font-semibold">{t('smartAgent.empty.title')}</h3>
                  <p className="text-sm">{t('smartAgent.empty.description')}</p>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 max-w-2xl mx-auto">
                    {suggestionPrompts.map((prompt, i) => (
                      <Button
                        key={i}
                        variant="outline"
                        size="sm"
                        className="h-auto py-2 text-left"
                        onClick={(e) => handleSuggestionClick(e, prompt)}
                        disabled={isLoading}
                      >
                        {prompt}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex items-start gap-4',
                    message.role === 'user' ? 'justify-end' : ''
                  )}
                >
                  {message.role === 'model' && (
                    <Avatar className="h-9 w-9 border">
                      <AvatarFallback><Bot size={20}/></AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      'max-w-prose rounded-lg px-4 py-3 text-sm whitespace-pre-wrap',
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    {message.content}
                  </div>
                   {message.role === 'user' && (
                    <Avatar className="h-9 w-9 border">
                      <AvatarImage src={authUser?.photoURL ?? ''} />
                      <AvatarFallback>{authUser?.displayName?.[0]}</AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              {isLoading && (
                 <div className="flex items-start gap-4">
                    <Avatar className="h-9 w-9 border">
                      <AvatarFallback><Bot size={20}/></AvatarFallback>
                    </Avatar>
                    <div className="max-w-md rounded-lg px-4 py-3 text-sm bg-muted flex items-center">
                        <Loader2 className="h-5 w-5 animate-spin"/>
                    </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
        <CardFooter className="pt-6 border-t flex flex-col items-start gap-4">
           {!isGoogleAuthReady ? (
                <div className='w-full p-3 rounded-md border border-destructive/50 bg-destructive/10 flex flex-col items-center gap-2'>
                    <p className='text-sm text-center text-destructive'>{t('smartAgent.auth.requiredMessage')}</p>
                     <Button size="sm" type="button" onClick={handleGrantPermission} disabled={isAuthLoading}>
                        {isAuthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <ShieldCheck className="mr-2 h-4 w-4"/>}
                        {t('smartAgent.auth.button')}
                    </Button>
                </div>
            ) : null }
          <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-2">
            <Input
              id="message"
              placeholder={t('smartAgent.inputPlaceholder')}
              className="flex-1"
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading || isAuthLoading}
            />
            <Button type="submit" size="icon" disabled={isLoading || isAuthLoading || !input.trim()}>
              <Send className="h-4 w-4" />
              <span className="sr-only">{t('smartAgent.send')}</span>
            </Button>
          </form>
        </CardFooter>
      </Card>
    </>
  );
}
