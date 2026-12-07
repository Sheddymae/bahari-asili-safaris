'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Phone, Mail, MessageCircle, ChevronRight } from 'lucide-react';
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
      <section className="border-t border-border pt-12 pb-16 bg-background">
        <div className="container-premium">
          <div className="text-center mb-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/10 px-3 py-1 font-sans text-xs font-semibold tracking-widest text-teal backdrop-blur-sm mb-4">
              {t.nav.contact}
            </span>
            <h1 className="font-sans font-semibold text-2xl sm:text-4xl lg:text-5xl text-foreground mb-4">{t.contact.title}</h1>
            <p className="font-sans text-muted-foreground text-base max-w-xl mx-auto">
              24-hour assistance in Italian, English, and French. Reach us however&apos;s easiest.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            <div className="p-6 rounded-xl border border-border bg-white text-center shadow-sm transition-all duration-300 hover:border-primary hover:shadow-sm">
              <div className="w-11 h-11 mx-auto rounded-full bg-teal/10 flex items-center justify-center mb-3">
                <MapPin className="w-5 h-5 text-teal" />
              </div>
              <p className="font-sans text-sm text-foreground">{t.footer.address}</p>
            </div>
            <div className="p-6 rounded-xl border border-border bg-white text-center shadow-sm transition-all duration-300 hover:border-primary hover:shadow-sm">
              <div className="w-11 h-11 mx-auto rounded-full bg-teal/10 flex items-center justify-center mb-3">
                <Phone className="w-5 h-5 text-teal" />
              </div>
              <a href={`tel:${PHONE_TEL}`} className="font-sans text-sm text-foreground hover:text-primary transition-colors">{t.footer.phone}</a>
            </div>
            <div className="p-6 rounded-xl border border-border bg-white text-center shadow-sm transition-all duration-300 hover:border-primary hover:shadow-sm">
              <div className="w-11 h-11 mx-auto rounded-full bg-teal/10 flex items-center justify-center mb-3">
                <Mail className="w-5 h-5 text-teal" />
              </div>
              <a href={`mailto:${t.footer.email}`} className="font-sans text-sm text-foreground hover:text-primary transition-colors">{t.footer.email}</a>
            </div>
            <a
              href={whatsappHref('Hello Bahari Asili Safaris, I would like to enquire about a safari.')}
              target="_blank"
              rel="noopener noreferrer"
              className="p-6 rounded-xl border border-border bg-white text-center shadow-sm transition-all duration-300 hover:border-primary hover:shadow-sm"
            >
              <div className="w-11 h-11 mx-auto rounded-full bg-teal/10 flex items-center justify-center mb-3">
                <MessageCircle className="w-5 h-5 text-teal" />
              </div>
              <p className="font-sans text-sm text-foreground">{t.contact.whatsAppTitle}</p>
            </a>
          </div>

          <div className="text-center">
            <button
              onClick={openBooking}
              className="btn-pill btn-pill-teal inline-flex items-center justify-center gap-2"
            >
              {t.contact.quoteTitle} <ChevronRight className="h-4 w-4" aria-hidden="true" />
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
