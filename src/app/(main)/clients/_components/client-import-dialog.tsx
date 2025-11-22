
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/context/i18n';
import type { Client } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useUser } from '@/firebase';

interface ClientImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onClientsImported: (clients: Client[]) => void;
}

type Stage = 'upload' | 'mapping' | 'importing';

const clientFields = [
  "firstName", "lastName", "email", "phone", "company", 
  "address.street", "address.city", "address.state", "address.zip", "address.country"
];

export function ClientImportDialog({ isOpen, onClose, onClientsImported }: ClientImportDialogProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const { user } = useUser();
  const [stage, setStage] = useState<Stage>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFile = e.target.files[0];
      if (selectedFile && selectedFile.type === 'text/csv') {
        setFile(selectedFile);
      } else {
        toast({
          variant: "destructive",
          title: t('importClient.errors.invalidFileTypeTitle'),
          description: t('importClient.errors.invalidFileTypeDescription'),
        });
      }
    }
  };

  const processFile = () => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const allRows = text.split('\n').map(row => row.trim()).filter(row => row);
      if (allRows.length > 0) {
        const fileHeaders = allRows[0].split(',').map(h => h.trim());
        setHeaders(fileHeaders);
        setRows(allRows.slice(1).map(row => row.split(',').map(cell => cell.trim())));
        setStage('mapping');
      }
    };
    reader.readAsText(file);
  };
  
  const handleMappingChange = (header: string, clientField: string) => {
    setMapping(prev => ({ ...prev, [header]: clientField }));
  };

  const handleImport = () => {
    if (!user) return;
    setIsLoading(true);

    const genericAvatarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    const genericAvatarDataUri = `data:image/svg+xml;base64,${btoa(genericAvatarSvg.replace('currentColor', '#a1a1aa'))}`;
        
    const newClients: Client[] = rows.map((row, rowIndex) => {
      const client: any = {
        id: `imported-${Date.now()}-${rowIndex}`,
        status: 'Lead',
        avatar: genericAvatarDataUri,
        userId: user.uid,
      };

      headers.forEach((header, index) => {
        const mappedField = mapping[header];
        if (mappedField) {
          const value = row[index];
          if (mappedField.includes('.')) {
            const [parent, child] = mappedField.split('.');
            if (!client[parent]) client[parent] = {};
            client[parent][child] = value;
          } else {
            client[mappedField] = value;
          }
        }
      });
      
      // Ensure address object exists if it wasn't created, but don't add lat/lng
      if (!client.address) client.address = {};

      return client as Client;
    });

    // Simulate import delay
    setTimeout(() => {
        onClientsImported(newClients);
        toast({
            title: t('importClient.toast.successTitle'),
            description: t('importClient.toast.successDescription').replace('{count}', newClients.length.toString()),
        });
        resetState();
    }, 1000);
  };

  const resetState = () => {
    setStage('upload');
    setFile(null);
    setHeaders([]);
    setRows([]);
    setMapping({});
    setIsLoading(false);
    onClose();
  }


  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && resetState()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('importClient.title')}</DialogTitle>
          <DialogDescription>
            {stage === 'upload' && t('importClient.descriptionUpload')}
            {stage === 'mapping' && t('importClient.descriptionMapping')}
          </DialogDescription>
        </DialogHeader>

        {stage === 'upload' && (
          <div className="grid gap-4 py-4">
            <Label htmlFor="csv-file">{t('importClient.fileInputLabel')}</Label>
            <Input id="csv-file" type="file" accept=".csv" onChange={handleFileChange} />
          </div>
        )}
        
        {stage === 'mapping' && (
            <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
                <p className="text-sm text-muted-foreground">{t('importClient.mappingInstruction')}</p>
                {headers.map((header) => (
                    <div key={header} className="grid grid-cols-2 items-center gap-4">
                        <Label htmlFor={`map-${header}`} className="text-right">{header}</Label>
                        <Select onValueChange={(value) => handleMappingChange(header, value)}>
                            <SelectTrigger id={`map-${header}`}>
                                <SelectValue placeholder={t('importClient.mappingSelectPlaceholder')} />
                            </SelectTrigger>
                            <SelectContent>
                                {clientFields.map(field => (
                                <SelectItem key={field} value={field}>
                                    {t(`importClient.clientFields.${field.replace('.', '_')}` as any, { defaultValue: field })}
                                </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                ))}
            </div>
        )}
        
        {stage === 'importing' && (
             <div className="flex flex-col items-center justify-center gap-4 py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
                <p>{t('importClient.importingMessage')}</p>
             </div>
        )}


        <DialogFooter>
          <Button variant="outline" onClick={resetState}>{t('importClient.cancel')}</Button>
          {stage === 'upload' && <Button onClick={processFile} disabled={!file}>{t('importClient.next')}</Button>}
          {stage === 'mapping' && <Button onClick={handleImport} disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null} {t('importClient.importButton')}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
