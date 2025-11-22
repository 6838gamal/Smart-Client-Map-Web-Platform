
'use client';
import { ArrowUpRight, BarChart, Book, Bot, BrainCircuit, CheckCircle, CircleDot, DollarSign, Lightbulb, MoreVertical, ThumbsDown, User, Users, Frown, Sparkles, Smile, Meh, Phone, Mail, Loader2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { BarChart as BarChartComponent, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { useI18n } from '@/context/i18n';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser } from '@/firebase';
import { useEffect, useState, useMemo, useCallback } from 'react';
import type { Client } from '@/lib/types';
import { getClients } from '@/ai/flows/sheets-service';
import { getGoogleAccessToken } from '@/lib/google-auth';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO } from 'date-fns';


const COLORS = {
  Active: 'hsl(var(--chart-2))',
  Lead: 'hsl(var(--chart-4))',
  Lost: 'hsl(var(--chart-1))',
};

// --- Custom Tooltip for Charts ---
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border bg-background p-2 shadow-sm">
        <p className="font-bold text-foreground mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={`item-${index}`} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.payload.fill }}></div>
            <p className="text-sm text-muted-foreground">{`${entry.name}: `}<span className="font-bold">{entry.value}</span></p>
          </div>
        ))}
      </div>
    );
  }
  return null;
};


export default function DashboardPage() {
  const { t } = useI18n();
  const { user } = useUser();
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const { toast } = useToast();

   const fetchClients = useCallback(async (token: string) => {
    setIsLoading(true);
    setAuthRequired(false);
    try {
      const fetchedClients = await getClients({ accessToken: token });
      setClients(fetchedClients);
      setAuthRequired(false);
    } catch (error: any) {
      console.error("Error fetching clients for dashboard: ", error);
      if (error.message.includes('UNAUTHENTICATED') || error.message.includes('permission')) {
        setAuthRequired(true);
      } else if (!error.message.includes('popup_closed')) {
        toast({
            variant: "destructive",
            title: "Failed to fetch dashboard data",
            description: error.message || "Could not retrieve client data from Google Sheets.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [toast]);
  
  useEffect(() => {
    if (user) {
        // Silently check for token on page load
        getGoogleAccessToken(user, true)
            .then(token => {
                fetchClients(token);
            })
            .catch(() => {
                setAuthRequired(true);
                setIsLoading(false);
            });
    } else if (!user) {
        setIsLoading(false);
    }
  }, [user, fetchClients]);

  const clientStatusData = useMemo(() => {
    const statusCounts = clients.reduce((acc, client) => {
      acc[client.status] = (acc[client.status] || 0) + 1;
      return acc;
    }, {} as Record<Client['status'], number>);

    const data = [
      { name: t('clients.status.active'), value: statusCounts.Active || 0, fill: COLORS.Active },
      { name: t('clients.status.lead'), value: statusCounts.Lead || 0, fill: COLORS.Lead },
      { name: t('clients.status.lost'), value: statusCounts.Lost || 0, fill: COLORS.Lost },
    ].filter(item => item.value > 0);
    
    if (data.length === 0 && !isLoading) {
        return [
            { name: t('clients.status.active'), value: 0, fill: COLORS.Active },
            { name: t('clients.status.lead'), value: 0, fill: COLORS.Lead },
        ]
    }
    return data;
  }, [clients, t, isLoading]);

  const acquisitionData = useMemo(() => {
    const months: Record<string, number> = {};
    const monthLabels = Array.from({length: 6}, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        return format(d, 'MMM');
    }).reverse();

    monthLabels.forEach(m => months[m] = 0);

    clients.forEach(client => {
      if (client.createdAt) {
        try {
          const month = format(parseISO(client.createdAt), 'MMM');
          if (month in months) {
            months[month]++;
          }
        } catch(e) {
          // Ignore invalid date formats
        }
      }
    });

    return monthLabels.map(month => ({
      month,
      newClients: months[month]
    }));
  }, [clients]);


  const recentLeads = useMemo(() => {
    return clients
      .filter(client => client.status === 'Lead')
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 3);
  }, [clients]);

  const handleGrantPermission = async () => {
    if (!user) return;
    try {
        // Request token with user interaction
        const token = await getGoogleAccessToken(user, false);
        await fetchClients(token);
    } catch (error: any) {
        setAuthRequired(true);
        if (!error.message.includes('popup_closed')) {
            toast({
                variant: 'destructive',
                title: "Authentication Failed",
                description: "Could not get permissions for Google Sheets."
            })
        }
    }
  }
  

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        description={t('dashboard.description')}
      />
      
      {authRequired && !isLoading ? (
        <Card>
            <CardHeader>
                <CardTitle>{t('dashboard.permission.title')}</CardTitle>
                <CardDescription>{t('dashboard.permission.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Button onClick={handleGrantPermission}>
                  <ShieldCheck className="mr-2 h-4 w-4"/>
                  {t('dashboard.permission.button')}
                </Button>
            </CardContent>
        </Card>
      ) : (
      <>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
            <Card className="lg:col-span-1">
                <CardHeader>
                    <CardTitle>{t('dashboard.clientStatus')}</CardTitle>
                    <CardDescription dangerouslySetInnerHTML={{ __html: t('clients.footer').replace('{count}', clients.length.toString()) }} />
                </CardHeader>
                <CardContent className="h-[250px] w-full">
                    {isLoading ? <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div> : (
                        <ResponsiveContainer>
                            <PieChart>
                                <Tooltip content={<CustomTooltip />} />
                                <Pie
                                    data={clientStatusData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={90}
                                    paddingAngle={5}
                                    labelLine={false}
                                >
                                    {clientStatusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <Legend
                                    iconType="circle"
                                    formatter={(value, entry) => (
                                        <span className="text-muted-foreground">{value} ({entry.payload.value})</span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </CardContent>
            </Card>
            <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle>{t('dashboard.clientAcquisition')}</CardTitle>
                <CardDescription>{t('dashboard.clientAcquisitionDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="pl-2 h-[250px]">
                {isLoading ? <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div> : (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChartComponent data={acquisitionData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false}/>
                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`}/>
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--accent))', radius: 4 }}/>
                            <Bar dataKey="newClients" name={t('dashboard.newClients')} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChartComponent>
                    </ResponsiveContainer>
                )}
            </CardContent>
            </Card>
        </div>


        <div className="mt-6">
            <Card>
            <CardHeader>
                <CardTitle>{t('dashboard.recentLeads')}</CardTitle>
                <CardDescription>{t('dashboard.recentLeadsDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
               {isLoading ? (
                    <div className="text-center py-10 text-muted-foreground">
                        <Loader2 className="mx-auto h-6 w-6 animate-spin mb-2" />
                        {t('dashboard.loadingLeads')}
                    </div>
                ) : recentLeads.length > 0 ? (
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>{t('clients.table.name')}</TableHead>
                        <TableHead>{t('clients.table.company')}</TableHead>
                        <TableHead className="text-right">{t('clients.table.actions')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {recentLeads.map((client) => (
                        <TableRow key={client.id}>
                            <TableCell>
                            <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9 border">
                                <AvatarImage src={client.avatar} alt="Avatar" />
                                <AvatarFallback>
                                    {client.firstName?.[0]}
                                    {client.lastName?.[0]}
                                </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-medium">{client.firstName} {client.lastName}</p>
                                    <p className="text-xs text-muted-foreground">{client.email}</p>
                                </div>
                            </div>
                            </TableCell>
                            <TableCell>{client.company}</TableCell>
                            <TableCell className="text-right">
                                <Button variant="ghost" size="sm"><Mail className="mr-2"/> {t('dashboard.actions.email')}</Button>
                                <Button variant="ghost" size="sm"><Phone className="mr-2"/> {t('dashboard.actions.call')}</Button>
                            </TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                    </Table>
                ) : (
                    <div className="text-center py-10 text-muted-foreground">
                        {t('dashboard.noRecentLeads')}
                    </div>
                )}
            </CardContent>
            </Card>
        </div>
      </>
      )}
    </>
  );
}
