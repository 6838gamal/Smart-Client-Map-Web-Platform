
'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useI18n } from '@/context/i18n';
import type { Client } from '@/lib/types';
import { useUser } from '@/firebase';
import { getClients } from '@/ai/flows/sheets-service';
import { Loader2, UserSearch, MapPinOff, ShieldCheck, Route, Navigation, ChevronsUpDown, Check, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { getGoogleAccessToken } from '@/lib/google-auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

const ClientMap = dynamic(() => import('./_components/client-map'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 flex items-center justify-center bg-muted z-10"><Loader2 className="h-8 w-8 animate-spin" /></div>,
});


export default function MapPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useUser();
  const [authRequired, setAuthRequired] = useState(false);
  
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Lead' | 'Lost'>('all');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [routeToClient, setRouteToClient] = useState<Client | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false)

  useEffect(() => {
    setIsClient(true);
  }, []);

  const fetchClients = useCallback(async (token: string) => {
    setIsLoading(true);
    setAuthRequired(false);
    try {
        const fetchedClients = await getClients({ accessToken: token });
        setClients(fetchedClients);
        setAuthRequired(false);
    } catch(error: any) {
        console.error("Error fetching clients for map: ", error);
        if (error.message.includes('UNAUTHENTICATED') || error.message.includes('permission')) {
          setAuthRequired(true);
        } else if (!error.message.includes('popup_closed') && !error.message.includes('popup was closed')) {
            toast({
              variant: "destructive",
              title: t('map.errors.fetch'),
              description: error.message || t('map.errors.fetchDescription'),
            });
        }
        setClients([]);
    } finally {
        setIsLoading(false);
    }
  }, [toast, t]);

  const handleGrantPermission = useCallback(async () => {
    if (!user) return;
    try {
        const token = await getGoogleAccessToken(user, false); // false to force popup
        await fetchClients(token);
    } catch (error: any) {
        if (!error.message.includes('popup_closed') && !error.message.includes('popup was closed')) {
            toast({
                variant: 'destructive',
                title: t('map.errors.authFailed'),
                description: t('map.errors.authFailedDescription')
            })
        }
    }
  }, [user, fetchClients, toast, t]);

  useEffect(() => {
    if (user) {
        getGoogleAccessToken(user, true) // silent check first
            .then(token => fetchClients(token))
            .catch(() => {
                setAuthRequired(true);
                setIsLoading(false);
            });
    } else {
        setIsLoading(false);
    }
  }, [user, fetchClients]);


  const { mappedClients, unmappedClients } = useMemo(() => {
    const filtered = statusFilter === 'all' ? clients : clients.filter(client => client.status === statusFilter);
    
    const mapped = filtered.filter(client => 
        client.address?.lat !== undefined && 
        client.address?.lng !== undefined && 
        (client.address.lat !== 0 || client.address.lng !== 0)
    );

    const unmapped = filtered.filter(client => 
        client.address?.lat === undefined || 
        client.address?.lng === undefined || 
        (client.address.lat === 0 && client.address.lng === 0)
    );

    return { mappedClients: mapped, unmappedClients: unmapped };
  }, [clients, statusFilter]);

  const handleFindRoute = (client: Client) => {
    setSelectedClientId(client.id);
    setRouteToClient(client);
    toast({
      title: t('map.route.toastTitle', { name: client.firstName || 'client' }),
      description: t('map.route.toastDescription'),
    })
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={t('map.title')}
        description={t('map.description')}
      />
      <div className="relative flex-1 -m-6 mt-0">
        
        {/* Map Area */}
        <div className="absolute inset-0 bg-muted">
           {authRequired && !isLoading ? (
              <div className='absolute inset-0 z-20 p-4 rounded-md border-border bg-background flex flex-col items-center justify-center gap-3 h-full'>
                  <h3 className="text-lg font-semibold">{t('map.auth.requiredTitle')}</h3>
                  <p className='text-sm text-center text-muted-foreground'>{t('map.auth.requiredDescription')}</p>
                  <Button type="button" onClick={handleGrantPermission}>
                      <ShieldCheck className="mr-2 h-4 w-4"/>
                      {t('map.auth.button')}
                  </Button>
              </div>
          ) : isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
          ) : (
              isClient && <ClientMap 
                clients={mappedClients} 
                selectedClientId={selectedClientId} 
                routeToClient={routeToClient}
                onRouteFinish={() => setRouteToClient(null)}
                toast={toast}
                />
          )}
        </div>

        {/* Floating Controls */}
        {!authRequired && !isLoading && (
            <>
                {/* Top-Left Controls: Client List & Filters */}
                <div className="absolute top-4 left-4 z-10 w-full max-w-sm">
                    <Accordion type="single" collapsible defaultValue="item-1" className="bg-background rounded-lg shadow-lg border">
                        <AccordionItem value="item-1" className="border-b-0">
                           <AccordionTrigger className="px-4">
                                <div className="flex items-center gap-3">
                                    <Navigation className="h-5 w-5" />
                                    <div className="text-left">
                                        <h3 className="font-semibold">{t('map.list.title')}</h3>
                                        <p className="text-xs text-muted-foreground">{t('map.list.onMap', { count: mappedClients.length })}</p>
                                    </div>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="p-4 border-t">
                                    <RadioGroup
                                        defaultValue="all"
                                        className="flex items-center gap-4 mb-4"
                                        onValueChange={(value) => setStatusFilter(value as 'all' | 'Active' | 'Lead' | 'Lost')}
                                        value={statusFilter}
                                    >
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="all" id="r-all" /><Label htmlFor="r-all">{t('map.list.all')}</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="Active" id="r-active" /><Label htmlFor="r-active">{t('map.list.active')}</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="Lead" id="r-lead" /><Label htmlFor="r-lead">{t('map.list.lead')}</Label></div>
                                        <div className="flex items-center space-x-2"><RadioGroupItem value="Lost" id="r-lost" /><Label htmlFor="r-lost">{t('map.list.lost')}</Label></div>
                                    </RadioGroup>
                                </div>
                                <ScrollArea className="h-[30vh]">
                                    <div className="space-y-2 px-4 pb-4">
                                    {mappedClients.length > 0 ? mappedClients.map(client => (
                                        <div 
                                            key={client.id} 
                                            onClick={() => setSelectedClientId(client.id)}
                                            className={`p-3 rounded-lg border cursor-pointer transition-all ${selectedClientId === client.id ? 'bg-accent border-primary' : 'hover:bg-accent/50'}`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-10 w-10 border"><AvatarImage src={client.avatar} alt={client.firstName} /><AvatarFallback>{client.firstName?.[0]}</AvatarFallback></Avatar>
                                                    <div>
                                                        <p className="font-semibold">{client.firstName} {client.lastName}</p>
                                                        <p className="text-xs text-muted-foreground">{client.address?.city}, {client.address?.country}</p>
                                                    </div>
                                                </div>
                                                <Badge variant={client.status === 'Active' ? 'default' : client.status === 'Lead' ? 'secondary' : 'destructive'} className="font-normal h-fit">{t(`clients.status.${client.status.toLowerCase()}` as any)}</Badge>
                                            </div>
                                        </div>
                                    )) : (
                                        <p className="text-sm text-muted-foreground text-center py-8">{t('map.list.empty')}</p>
                                    )}
                                    </div>
                                </ScrollArea>
                                {unmappedClients.length > 0 && (
                                  <>
                                    <Separator className="my-2" />
                                    <div className="px-4 pt-2">
                                        <h4 className="font-semibold text-sm mb-2">{t('map.unmapped.title')}</h4>
                                         <ScrollArea className="h-[20vh]">
                                            <div className="space-y-2 pr-2 pb-2">
                                                {unmappedClients.map(client => (
                                                    <div key={client.id} className="p-2 rounded-lg flex items-center justify-between bg-muted/50">
                                                         <div className="flex items-center gap-3">
                                                            <Avatar className="h-8 w-8 border"><AvatarImage src={client.avatar} alt={client.firstName} /><AvatarFallback>{client.firstName?.[0]}</AvatarFallback></Avatar>
                                                            <div>
                                                                <p className="font-semibold text-sm">{client.firstName} {client.lastName}</p>
                                                            </div>
                                                        </div>
                                                        <MapPinOff className="h-5 w-5 text-muted-foreground" />
                                                    </div>
                                                ))}
                                            </div>
                                         </ScrollArea>
                                    </div>
                                  </>
                                )}
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </div>

                {/* Top-Right Controls: Route Search */}
                <div className="absolute top-4 right-4 z-10">
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={popoverOpen}
                                className="w-[300px] justify-between bg-background shadow-lg h-12 text-base"
                            >
                                <div className="flex items-center gap-2">
                                   <Search className="h-4 w-4 text-muted-foreground" />
                                   {t('map.route.placeholder')}
                                </div>
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0">
                            <Command>
                            <CommandInput placeholder={t('map.route.placeholder')} />
                            <CommandList>
                                <CommandEmpty>{t('map.route.empty')}</CommandEmpty>
                                <CommandGroup>
                                {mappedClients.map((client) => (
                                    <CommandItem
                                        key={client.id}
                                        value={`${client.firstName} ${client.lastName} ${client.email}`}
                                        onSelect={() => {
                                            handleFindRoute(client)
                                            setPopoverOpen(false)
                                        }}
                                    >
                                    <Check className={cn("mr-2 h-4 w-4", selectedClientId === client.id ? "opacity-100" : "opacity-0")} />
                                    <div className="flex items-center gap-2">
                                        <Avatar className="h-8 w-8 border"><AvatarImage src={client.avatar} alt={client.firstName} /><AvatarFallback>{client.firstName?.[0]}</AvatarFallback></Avatar>
                                        <span>{client.firstName} {client.lastName}</span>
                                    </div>
                                    </CommandItem>
                                ))}
                                </CommandGroup>
                            </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>
            </>
        )}
      </div>
    </div>
  );
}

    