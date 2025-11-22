'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/context/i18n';
import { Sparkles } from 'lucide-react';

export default function BroadcastPage() {
  const { t } = useI18n();

  return (
    <>
      <PageHeader
        title={t('messaging.title')}
        description={t('messaging.description')}
      />

      <Card className="flex items-center justify-center h-[60vh]">
        <CardContent className="text-center">
            <Sparkles className="mx-auto h-12 w-12 mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold">{t('upgrade.toast.title')}</h3>
            <p className="text-muted-foreground mt-2">{t('upgrade.toast.description')}</p>
        </CardContent>
      </Card>
    </>
  );
}
