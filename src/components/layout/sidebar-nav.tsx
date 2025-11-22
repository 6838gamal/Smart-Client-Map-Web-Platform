
'use client';

import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  LayoutDashboard,
  Mail,
  Map,
  MessageCircle,
  Send,
  UserPlus,
  Users,
  TrendingUp,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useI18n } from '@/context/i18n';
import { useToast } from '@/hooks/use-toast';

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { toast } = useToast();

  const handleComingSoonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    toast({
      title: t('upgrade.toast.title'),
      description: t('upgrade.toast.description'),
    });
  };

  const navItems = [
    { href: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { href: '/clients', icon: Users, label: t('nav.clients') },
    { href: '/add-client', icon: UserPlus, label: t('nav.addClient') },
    { href: '/map', icon: Map, label: t('nav.mapView') },
    { href: '/messaging', icon: Send, label: t('nav.messaging'), comingSoon: true },
    { href: '/analysis', icon: BarChart3, label: t('nav.clientAnalysis') },
    { href: '/market-analysis', icon: TrendingUp, label: t('nav.marketAnalysis'), comingSoon: true },
    { href: '/smart-agent', icon: BrainCircuit, label: t('nav.smartAgent') },
    { href: '/training', icon: BookOpen, label: t('nav.agentTraining'), comingSoon: true },
    { href: '/contact', icon: Mail, label: t('nav.contactDeveloper') },
  ];

  const renderLink = (item: any) => {
    const isComingSoon = item.comingSoon;
    const props = {
      href: isComingSoon ? '#' : item.href,
      onClick: isComingSoon ? handleComingSoonClick : undefined,
    };
    return (
        <Link {...props}>
            <item.icon className="h-4 w-4" />
            <span>{item.label}</span>
        </Link>
    );
  }


  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton
            asChild
            isActive={pathname.startsWith(item.href) && item.href !== '/' || pathname === item.href}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
              (pathname.startsWith(item.href) && item.href !== '/' || pathname === item.href) && !item.comingSoon && 'bg-accent text-primary',
              item.comingSoon && 'cursor-not-allowed opacity-60'
            )}
          >
            {renderLink(item)}
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
