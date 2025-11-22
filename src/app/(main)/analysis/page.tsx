
'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/context/i18n';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, UserPlus, Frown, Loader2, Users, ShieldCheck } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useEffect, useState, useMemo, useCallback } from 'react';
import type { Client } from '@/lib/types';
import { useUser } from '@/firebase';
import { getClients } from '@/ai/flows/sheets-service';
import { getGoogleAccessToken } from '@/lib/google-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow, parseISO } from 'date-fns';

const COLORS = {
  Active: 'hsl(var(--chart-2))',
  Lead: 'hsl(var(--chart-4))',
  Lost: 'hsl(var(--chart-1))',
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border bg-background p-2 shadow-sm">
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


const StatusClientTable = ({ clients, status }: { clients: Client[], status: Client['status'] }) => {
    const { t } = useI18n();

    if (clients.length === 0) {
        return (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">
                {t('analysis.table.noClients', { status: status })}
            </div>
        )
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t('analysis.table.client')}</TableHead>
                    <TableHead>{t('analysis.table.email')}</TableHead>
                    <TableHead className="text-right">{t('analysis.table.added')}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {clients.map(client => (
                    <TableRow key={client.id}>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9 border">
                                    <AvatarImage src={client.avatar} alt="Avatar" />
                                    <AvatarFallback>{client.firstName?.[0]}</AvatarFallback>
                                </Avatar>
                                <p className="font-medium">{client.firstName} {client.lastName}</p>
                            </div>
                        </TableCell>
                        <TableCell>{client.email || '-'}</TableCell>
                        <TableCell className="text-right text-muted-foreground text-xs">
                           {client.createdAt ? formatDistanceToNow(parseISO(client.createdAt), { addSuffix: true }) : '-'}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}


export default function AnalysisPage() {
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
      console.error("Error fetching clients for analysis: ", error);
       if (error.message.includes('UNAUTHENTICATED') || error.message.includes('permission')) {
        setAuthRequired(true);
      } else if (!error.message.includes('popup_closed')) {
        toast({
            variant: "destructive",
            title: t('analysis.errors.fetch.title'),
            description: error.message || t('analysis.errors.fetch.description'),
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [toast, t]);
  
  useEffect(() => {
    if (user) {
        getGoogleAccessToken(user, true) // silent check
            .then(token => fetchClients(token))
            .catch(() => {
                setAuthRequired(true);
                setIsLoading(false);
            });
    } else {
        setIsLoading(false);
    }
  }, [user, fetchClients]);

  const clientStatusData = useMemo(() => {
    const statusCounts = clients.reduce((acc, client) => {
      acc[client.status] = (acc[client.status] || 0) + 1;
      return acc;
    }, {} as Record<Client['status'], number>);

    return [
      { name: t('clients.status.active'), value: statusCounts.Active || 0, fill: COLORS.Active },
      { name: t('clients.status.lead'), value: statusCounts.Lead || 0, fill: COLORS.Lead },
      { name: t('clients.status.lost'), value: statusCounts.Lost || 0, fill: COLORS.Lost },
    ].filter(item => item.value > 0);
  }, [clients, t]);
  
  const sortClientsByDate = (a: Client, b: Client) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
  }

  const activeClients = useMemo(() => clients.filter(c => c.status === 'Active').sort(sortClientsByDate).slice(0, 5), [clients]);
  const leadClients = useMemo(() => clients.filter(c => c.status === 'Lead').sort(sortClientsByDate).slice(0, 5), [clients]);
  const lostClients = useMemo(() => clients.filter(c => c.status === 'Lost').sort(sortClientsByDate).slice(0, 5), [clients]);


  const handleGrantPermission = async () => {
    if (!user) return;
    try {
        const token = await getGoogleAccessToken(user, false); // false to force popup
        await fetchClients(token);
    } catch (error: any) {
        if (!error.message.includes('popup_closed')) {
            toast({
                variant: 'destructive',
                title: t('analysis.errors.fetch.title'),
                description: t('analysis.errors.fetch.description')
            })
        }
    }
  }


  return (
    <>
      <PageHeader
        title={t('analysis.title')}
        description={t('analysis.description')}
      />

       {authRequired && !isLoading ? (
        <Card>
            <CardHeader>
                <CardTitle>{t('analysis.permission.title')}</CardTitle>
                <CardDescription>{t('analysis.permission.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Button onClick={handleGrantPermission}>
                   <ShieldCheck className="mr-2 h-4 w-4"/>
                   {t('analysis.permission.button')}
                </Button>
            </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> {t('analysis.overview.title')}</CardTitle>
                    <CardDescription>{t('analysis.overview.description')}</CardDescription>
                </CardHeader>
                <CardContent className="h-[250px]">
                    {clientStatusData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Tooltip content={<CustomTooltip />} />
                                <Pie data={clientStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} labelLine={false}>
                                    {clientStatusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <Legend iconType="circle" formatter={(value) => <span className="text-muted-foreground">{value}</span>} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground">{t('analysis.noData')}</div>
                    )}
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-green-600">
                            <TrendingUp className="h-5 w-5" />
                            {t('analysis.active.count', { count: activeClients.length })}
                        </CardTitle>
                        <CardDescription>{t('analysis.active.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <StatusClientTable clients={activeClients} status="Active" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-yellow-600">
                            <UserPlus className="h-5 w-5" />
                            {t('analysis.leads.count', { count: leadClients.length })}
                        </CardTitle>
                        <CardDescription>{t('analysis.leads.description')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <StatusClientTable clients={leadClients} status="Lead" />
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-600">
                        <Frown className="h-5 w-5" />
                        {t('analysis.lost.count', { count: lostClients.length })}
                    </CardTitle>
                    <CardDescription>{t('analysis.lost.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <StatusClientTable clients={lostClients} status="Lost" />
                </CardContent>
            </Card>

        </div>
       )}
    </>
  );
}
