
'use client';

import { PageHeader } from '@/components/page-header';
import { useI18n } from '@/context/i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';


export default function SettingsPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader
        title={t('settings.title')}
        description={t('settings.description')}
      />
      <div className="max-w-2xl mx-auto space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>{t('settings.notifications.title')}</CardTitle>
                <CardDescription>{t('settings.notifications.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <Label htmlFor="email-notifications" className="font-semibold">{t('settings.notifications.email')}</Label>
                        <p className="text-sm text-muted-foreground">{t('settings.notifications.emailDescription')}</p>
                    </div>
                    <Switch id="email-notifications" />
                </div>
                 <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <Label htmlFor="push-notifications" className="font-semibold">{t('settings.notifications.push')}</Label>
                        <p className="text-sm text-muted-foreground">{t('settings.notifications.pushDescription')}</p>
                    </div>
                    <Switch id="push-notifications" checked />
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>{t('settings.account.title')}</CardTitle>
                <CardDescription>{t('settings.account.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Button variant="outline">{t('settings.account.changePassword')}</Button>
            </CardContent>
        </Card>

         <Card className="border-destructive">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                    <AlertTriangle />
                    {t('settings.account.deleteAccountTitle')}
                </CardTitle>
                <CardDescription>{t('settings.account.deleteAccountDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Button variant="destructive">{t('settings.account.deleteAccountButton')}</Button>
            </CardContent>
        </Card>
      </div>
    </>
  );
}
