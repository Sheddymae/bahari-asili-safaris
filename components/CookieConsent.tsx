'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/Button';

const COPY = {
  en: { title: 'Privacy & cookies', text: 'We use essential storage to remember your language and optional analytics to understand site usage. You can change your choice at any time.', accept: 'Accept analytics', reject: 'Essential only', privacy: 'Privacy policy' },
  it: { title: 'Privacy e cookie', text: 'Usiamo archiviazione essenziale per ricordare la lingua e analisi opzionali per capire l’uso del sito. Puoi cambiare scelta in qualsiasi momento.', accept: 'Accetta analisi', reject: 'Solo essenziali', privacy: 'Privacy' },
  fr: { title: 'Confidentialité et cookies', text: 'Nous utilisons le stockage essentiel pour mémoriser la langue et des analyses facultatives pour comprendre l’utilisation du site. Vous pouvez modifier votre choix à tout moment.', accept: 'Accepter les analyses', reject: 'Essentiels uniquement', privacy: 'Confidentialité' },
  es: { title: 'Privacidad y cookies', text: 'Usamos almacenamiento esencial para recordar tu idioma y análisis opcionales para comprender el uso del sitio. Puedes cambiar tu elección en cualquier momento.', accept: 'Aceptar analítica', reject: 'Solo esenciales', privacy: 'Privacidad' },
  de: { title: 'Datenschutz und Cookies', text: 'Wir verwenden notwendige Speicherung für Ihre Sprache und optionale Analysen zur Nutzung der Website. Sie können Ihre Auswahl jederzeit ändern.', accept: 'Analysen akzeptieren', reject: 'Nur notwendige', privacy: 'Datenschutz' },
  ar: { title: 'الخصوصية وملفات تعريف الارتباط', text: 'نستخدم التخزين الأساسي لتذكر لغتك وتحليلات اختيارية لفهم استخدام الموقع. يمكنك تغيير اختيارك في أي وقت.', accept: 'قبول التحليلات', reject: 'الأساسي فقط', privacy: 'الخصوصية' },
  zh: { title: '隐私与 Cookie', text: '我们使用必要存储来记住您的语言，并可选择使用分析来了解网站使用情况。您可以随时更改选择。', accept: '接受分析', reject: '仅必要存储', privacy: '隐私政策' },
  sw: { title: 'Faragha na vidakuzi', text: 'Tunatumia hifadhi muhimu kukumbuka lugha yako na uchanganuzi wa hiari kuelewa matumizi ya tovuti. Unaweza kubadilisha chaguo lako wakati wowote.', accept: 'Kubali uchanganuzi', reject: 'Muhimu pekee', privacy: 'Sera ya faragha' },
} as const;

type Locale = keyof typeof COPY;

export default function CookieConsent() {
  const { locale } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [currentLocale, setCurrentLocale] = useState<Locale>('en');
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem('bahari-cookie-consent');
    if (!saved) setVisible(true);
    const candidate = locale as Locale;
    if (candidate in COPY) setCurrentLocale(candidate);
  }, [locale]);

  /*
    Publish the banner height as --cookie-banner-offset so the sticky booking bar
    and the WhatsApp button can sit above it instead of underneath it. Cleared as
    soon as the visitor chooses, so nothing keeps the offset once the banner goes.
  */
  useEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.removeProperty('--cookie-banner-offset');
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const publish = () => root.style.setProperty('--cookie-banner-offset', `${Math.round(el.getBoundingClientRect().height)}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--cookie-banner-offset');
    };
  }, [visible]);

  if (!visible) return null;
  const copy = COPY[currentLocale];

  const choose = (analytics: boolean) => {
    window.localStorage.setItem('bahari-cookie-consent', analytics ? 'analytics' : 'essential');
    window.dispatchEvent(new CustomEvent('bahari:cookie-consent', { detail: { analytics } }));
    setVisible(false);
  };

  return (
    <div ref={cardRef} role="dialog" aria-modal="false" aria-labelledby="cookie-title" className="fixed inset-x-0 bottom-0 z-[200] p-3 sm:p-5">
      <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-white/95 p-4 shadow-2xl backdrop-blur-md sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="max-w-3xl">
            <h2 id="cookie-title" className="font-sans font-semibold text-sm text-foreground sm:text-base">{copy.title}</h2>
            <p className="mt-1 line-clamp-3 font-sans text-xs leading-5 text-muted-foreground sm:line-clamp-none sm:text-sm sm:leading-6">{copy.text} <a href="/privacy" className="font-semibold underline underline-offset-2">{copy.privacy}</a></p>
          </div>
          <div className="flex shrink-0 flex-row gap-2">
            <Button type="button" variant="secondary" size="sm" className="flex-1 sm:flex-none" onClick={() => choose(false)}>{copy.reject}</Button>
            <Button type="button" variant="primary" size="sm" className="flex-1 sm:flex-none" onClick={() => choose(true)}>{copy.accept}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
