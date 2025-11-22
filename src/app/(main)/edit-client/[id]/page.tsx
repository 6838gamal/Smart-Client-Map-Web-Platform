
'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { UploadCloud, Loader2, ChevronDown, Save, ShieldCheck } from 'lucide-react';
import { useUser } from '@/firebase';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { getClients, updateClient, uploadFileToDrive } from '@/ai/flows/sheets-service';
import { getGoogleAccessToken } from '@/lib/google-auth';
import type { Client } from '@/lib/types';
import { useI18n } from '@/context/i18n';


const formSchema = z.object({
  id: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email({ message: "Invalid email address." }).optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  status: z.enum(['Active', 'Lead', 'Lost']),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zip: z.string().optional(),
    country: z.string().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
  }),
  avatar: z.string().optional(),
  createdAt: z.string().optional(),
});

export default function EditClientPage() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const { t } = useI18n();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleAuthReady, setIsGoogleAuthReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useUser();
  const clientId = params.id as string;
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      status: 'Lead',
    },
  });

  useEffect(() => {
    async function fetchClientData() {
        if (!user || !clientId) return;
        setIsLoading(true);
        const genericAvatarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
        const genericAvatarDataUri = `data:image/svg+xml;base64,${btoa(genericAvatarSvg.replace('currentColor', '#a1a1aa'))}`;
        try {
            const token = await getGoogleAccessToken(user, true);
            setIsGoogleAuthReady(true);
            const clients = await getClients({ accessToken: token });
            const clientToEdit = clients.find(c => c.id === clientId);

            if (clientToEdit) {
                // If avatar is from pravatar, replace it with the generic one
                if (clientToEdit.avatar && clientToEdit.avatar.includes('pravatar.cc')) {
                    clientToEdit.avatar = genericAvatarDataUri;
                }
                form.reset(clientToEdit);
                if (clientToEdit.avatar) {
                    setImagePreview(clientToEdit.avatar);
                } else {
                     setImagePreview(genericAvatarDataUri);
                }
            } else {
                toast({ variant: "destructive", title: "Client not found", description: "The client you are trying to edit does not exist." });
                router.push('/clients');
            }
        } catch (error: any) {
            console.error("Failed to fetch client:", error);
            if (error.message.includes('UNAUTHENTICATED')) {
                setIsGoogleAuthReady(false);
            }
            toast({ variant: "destructive", title: "Failed to load client", description: error.message });
        } finally {
            setIsLoading(false);
        }
    }
    fetchClientData();
  }, [user, clientId, router, toast, form]);


  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        form.setValue('avatar', result); // Store the data URI temporarily
      };
      reader.readAsDataURL(file);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
        toast({ variant: "destructive", title: "Authentication Error", description: "You must be logged in to save a client." });
        return;
    }
    if (!isGoogleAuthReady) {
        toast({ variant: "destructive", title: "Permission Required", description: "Please authenticate with Google to connect to your Sheets & Drive." });
        return;
    }

    setIsSubmitting(true);
    const clientName = (values.firstName || values.lastName) ? `${values.firstName || ''} ${values.lastName || ''}`.trim() : 'The client';

    try {
        const token = await getGoogleAccessToken(user);
        
        let avatarUrl = values.avatar;

        // Check if a new image data URI is present in the avatar field
        if (values.avatar && values.avatar.startsWith('data:image') && !values.avatar.startsWith('data:image/svg+xml')) {
            toast({ title: "Uploading photo...", description: "Please wait while we upload the client's photo to your Google Drive." });
            const uploadResult = await uploadFileToDrive({
                fileDataUri: values.avatar,
                accessToken: token
            });
            avatarUrl = uploadResult.webViewLink;
        }


        const updatedClientData = {
            ...values,
            userId: user.uid,
            avatar: avatarUrl,
             address: {
                ...values.address,
                lat: values.address?.lat ?? 0,
                lng: values.address?.lng ?? 0,
            }
        };

        await updateClient({clientData: updatedClientData, accessToken: token});
        
        toast({
            title: 'Client Updated',
            description: `${clientName}'s details were updated in Google Sheets.`,
        });

        router.push('/clients');

    } catch(error: any) {
        console.error("Error submitting form:", error);
        toast({
            variant: "destructive",
            title: "Failed to Update Client",
            description: error.message || "An unexpected error occurred. Please check the details and try again.",
        });
        if (error.message.includes('UNAUTHENTICATED') || error.message.includes('permission')) {
            setIsGoogleAuthReady(false);
        }
    } finally {
        setIsSubmitting(false);
    }
  }
  
  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title={t('editClient.title')}
        description={t('editClient.description')}
      />
      <div className="max-w-2xl mx-auto">
        <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
            <Card>
                <CardContent className="pt-6 space-y-6">
                    {/* Main Details */}
                    <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-6">
                        <div className="sm:col-span-3">
                            <FormField control={form.control} name="firstName" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('addClient.form.firstName')}</FormLabel>
                                    <FormControl><Input placeholder={t('addClient.form.firstNamePlaceholder')} {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                        <div className="sm:col-span-3">
                            <FormField control={form.control} name="lastName" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('addClient.form.lastName')}</FormLabel>
                                    <FormControl><Input placeholder={t('addClient.form.lastNamePlaceholder')} {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                        <div className="sm:col-span-4">
                            <FormField control={form.control} name="email" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('addClient.form.email')}</FormLabel>
                                    <FormControl><Input placeholder={t('addClient.form.emailPlaceholder')} {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                        <div className="sm:col-span-2">
                            <FormField control={form.control} name="status" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('clients.status.title')}</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="Lead">{t('clients.status.lead')}</SelectItem>
                                            <SelectItem value="Active">{t('clients.status.active')}</SelectItem>
                                            <SelectItem value="Lost">{t('clients.status.lost')}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>
                    </div>

                    <Separator />
                    
                    {/* Collapsible Additional Details */}
                    <Collapsible>
                        <CollapsibleTrigger className="flex items-center justify-between w-full">
                            <h3 className="text-lg font-semibold text-foreground">{t('addClient.form.detailsTitle')}</h3>
                            <ChevronDown className="h-5 w-5 transition-transform [&[data-state=open]]:rotate-180" />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-6 space-y-6">
                            {/* Contact and Company */}
                            <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-6">
                                <div className="sm:col-span-3">
                                    <FormField control={form.control} name="phone" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('addClient.form.phone')}</FormLabel>
                                            <FormControl><Input placeholder={t('addClient.form.phonePlaceholder')} {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                                <div className="sm:col-span-3">
                                    <FormField control={form.control} name="company" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('addClient.form.company')}</FormLabel>
                                            <FormControl><Input placeholder={t('addClient.form.companyPlaceholder')} {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                            </div>
                            
                            {/* Address Information */}
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-base font-medium text-foreground">{t('addClient.form.addressTitle')}</h3>
                                </div>
                                <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-6">
                                    <div className="col-span-full">
                                        <FormField control={form.control} name="address.street" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('addClient.form.street')}</FormLabel>
                                                <FormControl><Input placeholder={t('addClient.form.streetPlaceholder')} {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                    <div className="sm:col-span-2 sm:col-start-1">
                                        <FormField control={form.control} name="address.city" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('addClient.form.city')}</FormLabel>
                                                <FormControl><Input placeholder={t('addClient.form.cityPlaceholder')} {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <FormField control={form.control} name="address.state" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('addClient.form.state')}</FormLabel>
                                                <FormControl><Input placeholder={t('addClient.form.statePlaceholder')} {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <FormField control={form.control} name="address.zip" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('addClient.form.zip')}</FormLabel>
                                                <FormControl><Input placeholder={t('addClient.form.zipPlaceholder')} {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                </div>
                            </div>

                            {/* Photo Upload */}
                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-base font-medium text-foreground">{t('addClient.form.photoTitle')}</h3>
                                </div>
                                <FormField control={form.control} name="avatar" render={() => (
                                    <FormItem>
                                        <FormControl>
                                            <div className="flex items-center justify-center w-full">
                                                <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-muted/50">
                                                    {imagePreview ? (
                                                        <Image src={imagePreview} alt="Selected image preview" width={256} height={256} className="object-contain h-full w-full p-2" />
                                                    ) : (
                                                        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                                            <UploadCloud className="w-10 h-10 mb-4 text-muted-foreground" />
                                                            <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold text-primary">{t('addClient.form.photoClick')}</span> {t('addClient.form.photoDrag')}</p>
                                                            <p className="text-xs text-muted-foreground">PNG, JPG, GIF</p>
                                                        </div>
                                                    )}
                                                    <Input id="dropzone-file" type="file" className="hidden" accept="image/*" onChange={handlePhotoChange} />
                                                </label>
                                            </div> 
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            </div>
                        </CollapsibleContent>
                    </Collapsible>
                </CardContent>
                <CardFooter className="flex flex-col items-end gap-4">
                     {!isGoogleAuthReady && !isLoading ? (
                        <div className='w-full p-4 rounded-md border border-destructive/50 bg-destructive/10 flex flex-col items-center gap-3'>
                            <p className='text-sm text-center text-destructive'>{t('editClient.auth.required')}</p>
                             <Button type="button" onClick={() => getGoogleAccessToken(user!).then(() => setIsGoogleAuthReady(true))}>
                                <ShieldCheck className="mr-2 h-4 w-4"/>
                                {t('addClient.auth.button')}
                            </Button>
                        </div>
                     ) : null }
                    <div className="flex justify-end gap-2 w-full">
                        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                            {t('addClient.form.cancel')}
                        </Button>
                        <Button type="submit" disabled={isSubmitting || !isGoogleAuthReady}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t('addClient.form.save_loading')}
                                </>
                            ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                {t('editClient.save')}
                            </>
                            )}
                        </Button>
                    </div>
                </CardFooter>
            </Card>
        </form>
        </Form>
      </div>
    </>
  );
}

    