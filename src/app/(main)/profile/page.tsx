
'use client';

import { PageHeader } from '@/components/page-header';
import { useI18n } from '@/context/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser } from '@/firebase';
import { Sparkles } from 'lucide-react';

export default function ProfilePage() {
  const { t } = useI18n();
  const { user } = useUser();

  return (
    <>
      <PageHeader
        title={t('profile.title')}
        description={t('profile.description')}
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

    