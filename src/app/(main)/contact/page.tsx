
'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/context/i18n';
import { Linkedin, Mail, Send, Twitter, Youtube, Facebook, Instagram, Phone } from 'lucide-react';
import Link from 'next/link';

// Custom TikTok Icon
const TikTokIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M16.6 5.82a4.42 4.42 0 0 1-4.42 4.42v3.76a4.42 4.42 0 1 1-4.42-4.42h0a4.42 4.42 0 0 1 4.42 4.42V5.82h3.76a4.42 4.42 0 1 1-3.76-3.76V10.2a4.42 4.42 0 0 1 4.42-4.42Z" />
  </svg>
);

export default function ContactPage() {
  const { t } = useI18n();

  const socialLinks = [
    {
      name: t('contact.social.linkedin'),
      href: 'https://www.linkedin.com/in/gamal-alhwish',
      icon: <Linkedin />,
      className: 'bg-[#0077B5] hover:bg-[#0077B5]/90 text-white',
    },
    {
      name: t('contact.social.whatsapp'),
      href: 'https://wa.me/774440982',
      icon: <Phone />, // Using phone as a stand-in for WhatsApp
      className: 'bg-[#25D366] hover:bg-[#25D366]/90 text-white',
    },
    {
      name: t('contact.social.telegram'),
      href: 'https://t.me/Gamalalhwish',
      icon: <Send />,
      className: 'bg-[#26A5E4] hover:bg-[#26A5E4]/90 text-white',
    },
    {
      name: t('contact.social.twitter'),
      href: 'https://x.com/alhwysh787472?s=09',
      icon: <Twitter />,
      className: 'bg-black hover:bg-black/80 text-white',
    },
    {
      name: t('contact.social.youtube'),
      href: 'https://youtube.com/@gamalabdualnasseralhwish?si=LUOCx4DVnSWShIJA',
      icon: <Youtube />,
      className: 'bg-[#FF0000] hover:bg-[#FF0000]/90 text-white',
    },
    {
      name: t('contact.social.facebook'),
      href: 'https://www.facebook.com/jmal.alhwysh.2025?mibextid=rS40aB7S9Ucbxw6v',
      icon: <Facebook />,
      className: 'bg-[#1877F2] hover:bg-[#1877F2]/90 text-white',
    },
    {
      name: t('contact.social.tiktok'),
      href: 'https://www.tiktok.com/@gamalalmaqtaryfor',
      icon: <TikTokIcon className="h-5 w-5" />,
      className: 'bg-black hover:bg-black/80 text-white',
    },
    {
      name: t('contact.social.instagram'),
      href: 'https://www.instagram.com/gamal_almaqtary_tech_services/',
      icon: <Instagram />,
      className: 'bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 text-white',
    },
    {
      name: t('contact.social.email'),
      href: 'mailto:applicationsdeveloper6838@gmail.com',
      icon: <Mail />,
      className: 'bg-gray-500 hover:bg-gray-500/90 text-white',
    },
  ];
  
  return (
    <>
      <PageHeader
        title={t('contact.title')}
        description={t('contact.description')}
      />
      <div className="max-w-2xl mx-auto">
        <Card>
            <CardHeader>
                <CardTitle>{t('contact.cardTitle')}</CardTitle>
                <CardDescription>
                  {t('contact.cardDescription')}
                </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {socialLinks.map((link) => (
                    <Button key={link.name} asChild className={link.className}>
                        <Link href={link.href} target="_blank" rel="noopener noreferrer">
                            {link.icon}
                            <span>{link.name}</span>
                        </Link>
                    </Button>
                ))}
            </CardContent>
        </Card>
      </div>
    </>
  );
}
