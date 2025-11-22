
'use client';

import { PageHeader } from '@/components/page-header';
import { useI18n } from '@/context/i18n';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LifeBuoy, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';

export default function SupportPage() {
  const { t } = useI18n();
  const { toast } = useToast();

  const faqs = [
    { id: 'q1', q: t('support.faqs.q1'), a: t('support.faqs.a1') },
    { id: 'q2', q: t('support.faqs.q2'), a: t('support.faqs.a2') },
    { id: 'q3', q: t('support.faqs.q3'), a: t('support.faqs.a3') },
    { id: 'q4', q: t('support.faqs.q4'), a: t('support.faqs.a4') },
  ];

  const handleComingSoonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    toast({
      title: t('upgrade.toast.title'),
      description: t('upgrade.toast.description'),
    });
  };

  return (
    <>
      <PageHeader
        title={t('support.title')}
        description={t('support.description')}
      />
      <div className="max-w-4xl mx-auto space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>{t('support.faqTitle')}</CardTitle>
            </CardHeader>
            <CardContent>
                <Accordion type="single" collapsible className="w-full">
                    {faqs.map(faq => (
                        <AccordionItem value={faq.id} key={faq.id}>
                            <AccordionTrigger>{faq.q}</AccordionTrigger>
                            <AccordionContent>{faq.a}</AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><LifeBuoy />{t('support.contactTitle')}</CardTitle>
                    <CardDescription>{t('support.contactDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/contact">
                        <Button className="w-full">{t('support.contactButton')}</Button>
                    </Link>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BookOpen />{t('support.trainingTitle')}</CardTitle>
                    <CardDescription>{t('support.trainingDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button variant="outline" className="w-full cursor-not-allowed" onClick={handleComingSoonClick}>{t('support.trainingButton')}</Button>
                </CardContent>
            </Card>
        </div>

      </div>
    </>
  );
}

    