
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { PlusCircle, ListFilter, MoreHorizontal, Upload, Loader2, Download, View, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PageHeader } from '@/components/page-header';
import { useI18n } from '@/context/i18n';
import { ClientImportDialog } from './_components/client-import-dialog';
import type { Client } from '@/lib/types';
import { useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { getClients, deleteClient } from '@/ai/flows/sheets-service';
import { getGoogleAccessToken } from '@/lib/google-auth';
import { useRouter } from 'next/navigation';


const ALL_COLUMNS = [
    { id: 'name', labelKey: 'clients.columns.name' },
    { id: 'email', labelKey: 'clients.columns.email' },
    { id: 'phone', labelKey: 'clients.columns.phone' },
    { id: 'company', labelKey: 'clients.columns.company' },
    { id: 'status', labelKey: 'clients.columns.status' },
    { id: 'address.street', labelKey: 'clients.columns.street' },
    { id: 'address.city', labelKey: 'clients.columns.city' },
    { id: 'address.state', labelKey: 'clients.columns.state' },
    { id: 'address.zip', labelKey: 'clients.columns.zip' },
    { id: 'address.country', labelKey: 'clients.columns.country' },
    { id: 'createdAt', labelKey: 'clients.columns.createdAt'}
];

export default function ClientsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [isImporting, setIsImporting] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(true);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const { user } = useUser();
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Lead' | 'Lost'>('all');
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    status: true,
    company: true,
    email: true,
    phone: false,
    'address.street': false,
    'address.city': false,
    'address.state': false,
    'address.zip': false,
    'address.country': false,
    createdAt: false,
  });

  const fetchClients = useCallback(async (token: string) => {
    setIsLoading(true);
    setAuthRequired(false);
    try {
      const fetchedClients = await getClients({ accessToken: token });
      setClients(fetchedClients);
      setAuthRequired(false);
    } catch (error: any) {
      console.error("Error fetching clients: ", error);
      if (error.message.includes('UNAUTHENTICATED') || error.message.includes('permission')) {
        setAuthRequired(true);
      } else if (!error.message.includes('popup was closed') && !error.message.includes('popup_closed')) {
        toast({
            variant: "destructive",
            title: t('clients.toasts.fetchError.title'),
            description: error.message || t('clients.toasts.fetchError.description'),
        });
      }
      setClients([]);
    } finally {
      setIsLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    if (user) { 
        getGoogleAccessToken(user, true)
            .then((token) => fetchClients(token))
            .catch(() => {
                setAuthRequired(true);
                setIsLoading(false);
            });
    } else if (!user) {
        setIsLoading(false);
    }
  }, [user, fetchClients]);


  const handleClientsImported = async () => {
    if (!user) return;
    try {
      const token = await getGoogleAccessToken(user, false);
      await fetchClients(token);
    } catch {
       toast({
          variant: "destructive",
          title: "Authentication Required",
          description: "Could not authenticate to refresh client list after import.",
      });
    }
    setIsImporting(false);
  };
  
  const handleEditClick = (client: Client) => {
    router.push(`/edit-client/${client.id}`);
  };

  const handleDeleteClick = (client: Client) => {
    setClientToDelete(client);
  };
  
  const confirmDelete = async () => {
    if (clientToDelete && user) {
      try {
        const accessToken = await getGoogleAccessToken(user, false);
        await deleteClient({ id: clientToDelete.id, accessToken });
        setClients(prevClients => prevClients.filter(c => c.id !== clientToDelete.id));
        toast({
          title: t('clients.toasts.deleteSuccess.title'),
          description: t('clients.toasts.deleteSuccess.description').replace('{name}', `${clientToDelete.firstName} ${clientToDelete.lastName}`),
        });
      } catch (error: any) {
        console.error("Error deleting client: ", error);
        toast({
          variant: "destructive",
          title: t('clients.toasts.deleteError.title'),
          description: error.message || t('clients.toasts.deleteError.description'),
        });
         if (error.message.includes('UNAUTHENTICATED') || error.message.includes('permission')) {
            setAuthRequired(true);
        }
      } finally {
        setClientToDelete(null);
      }
    }
  };

  const handleExportToCSV = () => {
    if (filteredClients.length === 0) {
      toast({
        variant: 'destructive',
        title: t('clients.toasts.exportError.title'),
        description: t('clients.toasts.exportError.description'),
      });
      return;
    }

    const headers = memoizedVisibleColumns.map(col => t(col.labelKey));
    const rows = filteredClients.map(client => {
      return memoizedVisibleColumns.map(col => {
        const cellValue = col.id === 'name'
          ? `${client.firstName || ''} ${client.lastName || ''}`.trim()
          : getNestedValue(client, col.id);
        
        // Handle potential commas in the value by wrapping in quotes
        const processedValue = String(cellValue || '').includes(',') ? `"${cellValue}"` : cellValue;
        return processedValue;
      }).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.href) {
      URL.revokeObjectURL(link.href);
    }
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'clients.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
     toast({
        title: t('clients.toasts.exportSuccess.title'),
        description: t('clients.toasts.exportSuccess.description'),
      });
  };

  const handleGrantPermission = async () => {
    if (!user) return;
    try {
      const token = await getGoogleAccessToken(user, false); // false to force popup
      await fetchClients(token);
    } catch(error: any) {
      if (!error.message.includes('popup_closed')) {
        toast({
          variant: "destructive",
          title: t('clients.toasts.fetchError.title'),
          description: error.message || t('clients.toasts.fetchError.description'),
        });
      }
    }
  }

  const filteredClients = useMemo(() => {
    if (statusFilter === 'all') return clients;
    return clients.filter(client => client.status === statusFilter);
  }, [clients, statusFilter]);

  const handleColumnVisibilityChange = (columnId: string) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnId]: !prev[columnId]
    }));
  };

  // Memoize visible columns to avoid re-calculating on every render
  const memoizedVisibleColumns = useMemo(() => {
    return ALL_COLUMNS.filter(c => visibleColumns[c.id]);
  }, [visibleColumns]);

  const getNestedValue = (obj: any, path: string) => {
    return path.split('.').reduce((acc, part) => acc && acc[part], obj);
  };

  return (
    <>
      <ClientImportDialog 
        isOpen={isImporting} 
        onClose={() => setIsImporting(false)}
        onClientsImported={handleClientsImported} 
      />

      <AlertDialog open={!!clientToDelete} onOpenChange={(open) => !open && setClientToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('clients.deleteDialog.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('clients.deleteDialog.description').replace('{name}', `${clientToDelete?.firstName} ${clientToDelete?.lastName}`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('clients.deleteDialog.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">{t('clients.deleteDialog.delete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PageHeader
        title={t('clients.title')}
        description={t('clients.description')}
      >
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleExportToCSV} disabled={isLoading || authRequired}>
            <Download className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              {t('clients.export')}
            </span>
          </Button>
          <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => setIsImporting(true)} disabled={authRequired}>
            <Upload className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              {t('clients.import')}
            </span>
          </Button>
          <Link href="/add-client">
            <Button size="sm" className="h-8 gap-1">
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                {t('clients.addClient')}
              </span>
            </Button>
          </Link>
        </div>
      </PageHeader>
      <Card>
        <div className="flex items-center justify-between p-4 border-b">
           <div className="flex items-center gap-2">
                 <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 gap-1">
                      <ListFilter className="h-3.5 w-3.5" />
                      <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                        {t('clients.filterBy')}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuLabel>{t('clients.filter.title')}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem checked={statusFilter === 'all'} onCheckedChange={() => setStatusFilter('all')}>{t('clients.filter.all')}</DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem checked={statusFilter === 'Active'} onCheckedChange={() => setStatusFilter('Active')}>{t('clients.status.active')}</DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem checked={statusFilter === 'Lead'} onCheckedChange={() => setStatusFilter('Lead')}>{t('clients.status.lead')}</DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem checked={statusFilter === 'Lost'} onCheckedChange={() => setStatusFilter('Lost')}>{t('clients.status.lost')}</DropdownMenuCheckboxItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <View className="h-3.5 w-3.5" />
                   <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    {t('clients.view.title')}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t('clients.view.toggleColumns')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ALL_COLUMNS.map(column => (
                    <DropdownMenuCheckboxItem
                        key={column.id}
                        className="capitalize"
                        checked={visibleColumns[column.id]}
                        onCheckedChange={() => handleColumnVisibilityChange(column.id)}
                    >
                        {t(column.labelKey)}
                    </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
        <CardContent className="pt-6">
          {isLoading ? (
             <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
             </div>
          ) : authRequired ? (
             <div className="text-center py-16">
                <h3 className="text-lg font-semibold">{t('clients.auth.title')}</h3>
                <p className="text-muted-foreground mt-1 mb-4">
                    {t('clients.auth.description')}
                </p>
                <Button onClick={handleGrantPermission}>
                    <ShieldCheck className="mr-2 h-4 w-4" />
                    {t('clients.auth.button')}
                </Button>
             </div>
          ) : filteredClients.length === 0 && !isLoading ? (
             <div className="text-center py-16">
                <h3 className="text-lg font-semibold">{statusFilter === 'all' ? t('clients.empty.all.title') : t('clients.empty.filtered.title')}</h3>
                <p className="text-muted-foreground mt-1">
                  {statusFilter === 'all' ? t('clients.empty.all.description') : t('clients.empty.filtered.description')}
                </p>
                {statusFilter === 'all' && (
                  <Link href="/add-client" className="mt-4 inline-block">
                      <Button>
                          <PlusCircle className="mr-2 h-4 w-4"/>
                          {t('clients.addClient')}
                      </Button>
                  </Link>
                )}
             </div>
          ) : (
            <div className="relative w-full overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">
                      <span className="sr-only">{t('clients.table.avatar')}</span>
                    </TableHead>
                    {memoizedVisibleColumns.map(col => (
                      <TableHead key={col.id} className="whitespace-nowrap">
                        {t(col.labelKey)}
                      </TableHead>
                    ))}
                    <TableHead className="w-[50px]">
                      <span className="sr-only">{t('clients.table.actions')}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>
                        <Avatar className="h-9 w-9 border">
                          <AvatarImage src={client.avatar} alt="Avatar" />
                          <AvatarFallback>
                            {client.firstName?.[0]}
                            {client.lastName?.[0]}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      {memoizedVisibleColumns.map(col => {
                        const cellValue = col.id === 'name' 
                          ? `${client.firstName || ''} ${client.lastName || ''}`.trim()
                          : getNestedValue(client, col.id);
                        
                        if (col.id === 'status') {
                          return (
                            <TableCell key={col.id} className="whitespace-nowrap">
                              <Badge
                                variant={
                                  client.status === 'Active' ? 'default'
                                  : client.status === 'Lead' ? 'secondary'
                                  : 'destructive'
                                }
                                className="font-normal"
                              >
                                {t(`clients.status.${client.status.toLowerCase()}` as any)}
                              </Badge>
                            </TableCell>
                          )
                        }

                        if (col.id === 'createdAt' && cellValue) {
                           return <TableCell key={col.id} className="whitespace-nowrap">{new Date(cellValue).toLocaleString()}</TableCell>;
                        }

                        return (
                          <TableCell key={col.id} className="whitespace-nowrap">
                            {cellValue || '-'}
                          </TableCell>
                        )
                      })}
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              aria-haspopup="true"
                              size="icon"
                              variant="ghost"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Toggle menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>{t('clients.table.actions')}</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleEditClick(client)}>{t('clients.actions.edit')}</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeleteClick(client)} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                              {t('clients.actions.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground" dangerouslySetInnerHTML={{ __html: t('clients.footer').replace('{count}', filteredClients.length.toString()) }} />
        </CardFooter>
      </Card>
    </>
  );
}
    
