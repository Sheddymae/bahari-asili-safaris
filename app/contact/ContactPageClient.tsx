'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { useLanguage } from '@/contexts/LanguageContext';
import { PHONE_TEL, whatsappHref } from '@/lib/contact-info';

const BookingModal = dynamic(() => import('@/components/BookingModal'), { ssr: false });

export default function ContactPageClient() {
  const { t } = useLanguage();
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const openBooking = useCallback(() => setIsBookingOpen(true), []);
  const closeBooking = useCallback(() => setIsBookingOpen(false), []);

  return (
    <PageShell>
      <section className="py-20 lg:py-28 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="font-sans text-muted-foreground font-semibold text-sm block mb-2">
              {t.nav.contact}
            </span>
            <h1 className="font-sans font-semibold text-3xl sm:text-4xl lg:text-5xl text-foreground mb-3">
              {t.contact.title}
            </h1>
            <p className="font-sans text-muted-foreground text-base max-w-xl mx-auto">
              24-hour assistance in Italian, English, and French. Reach us however&apos;s easiest.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            <div className="bg-white rounded-xl p-6 border border-border shadow-none text-center">
              <div className="w-11 h-11 mx-auto rounded-full bg-surface flex items-center justify-center mb-3">
                <MapPin className="w-5 h-5 text-foreground" />
              </div>
              <p className="font-sans text-sm text-foreground">{t.footer.address}</p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-border shadow-none text-center">
              <div className="w-11 h-11 mx-auto rounded-full bg-surface flex items-center justify-center mb-3">
                <Phone className="w-5 h-5 text-foreground" />
              </div>
              <a href={`tel:${PHONE_TEL}`} className="font-sans text-sm text-foreground hover:text-foreground">
                {t.footer.phone}
              </a>
            </div>
            <div className="bg-white rounded-xl p-6 border border-border shadow-none text-center">
              <div className="w-11 h-11 mx-auto rounded-full bg-surface flex items-center justify-center mb-3">
                <Mail className="w-5 h-5 text-foreground" />
              </div>
              <a href={`mailto:${t.footer.email}`} className="font-sans text-sm text-foreground hover:text-foreground">
                {t.footer.email}
              </a>
            </div>
            <a
              href={whatsappHref('Hello Bahari Asili Safaris, I would like to enquire about a safari.')}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-xl p-6 border border-border shadow-none text-center hover:border-border transition-colors"
            >
              <div className="w-11 h-11 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <MessageCircle className="w-5 h-5 text-foreground" />
              </div>
              <p className="font-sans text-sm text-foreground">{t.contact.whatsAppTitle}</p>
            </a>
          </div>

          <div className="text-center">
            <button
              onClick={openBooking}
              className="bg-primary hover:bg-primary-hover text-primary-foreground font-sans font-semibold px-8 py-3.5 brand-button brand-button-primary rounded-xl transition-all duration-200 active:scale-95"
            >
              {t.contact.quoteTitle}
            </button>
          </div>
        </div>
      </section>

      {isBookingOpen && (
        <BookingModal isOpen={isBookingOpen} onClose={closeBooking} selectedTour="General Enquiry" />
      )}
    </PageShell>
  );
}
