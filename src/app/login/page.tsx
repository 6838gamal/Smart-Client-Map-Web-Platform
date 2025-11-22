
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Chrome } from 'lucide-react';
import { useI18n } from '@/context/i18n';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function LoginPage() {
  const auth = useAuth();
  const { user, loading } = useUser();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();
  const [tagline, setTagline] = useState('');
  const loginBg = PlaceHolderImages.find(p => p.id === 'login-background-modern');

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);
  
  useEffect(() => {
    // This runs only on the client after hydration to avoid mismatches.
    const allTaglines = t('login.taglines');
    const taglines = Array.isArray(allTaglines) ? allTaglines : [t('login.description')];
    if (taglines.length > 0) {
      const randomIndex = Math.floor(Math.random() * taglines.length);
      setTagline(taglines[randomIndex]);
    }
  }, [t]);


  const handleSignIn = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      router.push('/dashboard');
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        console.error(err);
        setError('Failed to sign in with Google. Please try again.');
      }
    }
  };

  if (loading || user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-dashed border-primary"></div>
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center min-h-screen w-full">
        {loginBg && (
            <Image
                src={loginBg.imageUrl}
                alt={loginBg.description}
                data-ai-hint={loginBg.imageHint}
                fill
                className="object-cover"
                quality={80}
                priority
            />
        )}
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 p-6">
            <Card className="w-full max-w-sm">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
                  <svg
                    className="h-8 w-8 text-primary-foreground"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="M12 11.13a3.66 3.66 0 1 1 0-4.26 3.66 3.66 0 0 1 0 4.26z" />
                    <path d="M12 22v-6" />
                  </svg>
                </div>
                <CardTitle className="text-2xl font-bold">{t('login.title')}</CardTitle>
                <CardDescription>
                  {tagline || t('login.description')}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <Button onClick={handleSignIn} className="w-full h-11 text-base">
                  <Chrome className="mr-2 h-5 w-5" />
                  {t('login.button')}
                </Button>
                {error && <p className="text-sm text-destructive text-center">{error}</p>}
              </CardContent>
            </Card>
        </div>
    </div>
  );
}
