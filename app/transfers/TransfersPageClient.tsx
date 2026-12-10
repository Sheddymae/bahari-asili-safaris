'use client';

import { useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { MapPin, Plane, CarFront, Clock, Ticket, UserRound, ArrowUpRight, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import PageShell from '@/components/PageShell';
import { Button, ButtonLink } from '@/components/design-system';
import { BoardingPassLoader } from '@/components/loading';
import { TRANSFER_PRICES, JKIA_FLY_DRIVE } from '@/lib/pricing-2027';
import { getPricingCopy } from '@/lib/pricing-i18n';
import { TransferPricingSection, JkiaFlyDriveCard } from '@/components/pricing/TransferPricingSection';
import { PricesPolicies } from '@/components/pricing/PricesPolicies';

const BookingModal = dynamic(() => import('@/components/BookingModal'), { ssr: false });

interface TransferDestination {
  code: string;
  name: string;
  time: string;
  desc: string;
  image: string;
  imageAlt: string;
  featured?: boolean;
  bookingValue: string;
}

interface TransferService {
  icon: any;
  title: string;
  desc: string;
}

const TRANSFER_DESTINATIONS: TransferDestination[] = [
  {
    code: 'MYD',
    name: 'Malindi Airport',
    time: '30 min',
    desc: 'The closest airport to Watamu. A short, scenic private transfer straight to your safari start point or beach stay.',
    image: '/images/gallery/coast-beach.png',
    imageAlt: 'Kenyan coast near Watamu',
    featured: true,
    bookingValue: 'Airport Transfer – MYD (Malindi)',
  },
  {
    code: 'MBA',
    name: 'Mombasa Moi Airport',
    time: '2 hours',
    desc: 'The major coastal hub. A comfortable private road transfer from Mombasa to Watamu, planned around your arrival time.',
    image: '/images/home/services-safari-jeep.jpg',
    imageAlt: 'Safari vehicle ready for a private transfer',
    bookingValue: 'Airport Transfer – MBA (Mombasa)',
  },
  {
    code: 'NBO',
    name: 'Nairobi JKIA',
    time: 'Fly + drive',
    desc: 'Connect your international arrival with a coordinated domestic flight and private transfer towards the Kenyan coast.',
    image: '/images/safaris/safari-4day-naivasha-nakuru-mara.jpg',
    imageAlt: 'Kenyan safari landscape',
    bookingValue: 'Airport Transfer – NBO (Nairobi)',
  },
  {
    code: 'UKD',
    name: 'Diani / Ukunda',
    time: '2 hours',
    desc: 'Private transfers for Ukunda Airstrip arrivals and comfortable connections between Diani Beach, Mombasa and other coastal stays.',
    image: '/images/gallery/coast-beach.png',
    imageAlt: 'Kenyan coast near Diani',
    bookingValue: 'Diani / Ukunda Transfer',
  },
];

const TRANSFER_SERVICES: TransferService[] = [
  { icon: UserRound, title: 'Meet & Greet', desc: 'Name board, porter, fast-track through arrivals' },
  { icon: CarFront, title: 'Private 4×4 Driver', desc: 'Air-conditioned vehicle, professional English/Italian speaking driver' },
  { icon: Clock, title: '24/24 Assistance', desc: 'Italian, English, French — always reachable by phone or WhatsApp' },
  { icon: Ticket, title: 'Tickets & Permits', desc: 'All park entry fees, marine reserve tickets, and permits included' },
];

export default function TransfersPageClient() {
  const { t, locale, isRTL } = useLanguage();
  const tr = t.transfers;
  const pricingCopy = getPricingCopy(locale);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const openBooking = useCallback((transferType: string) => {
    setSelectedTransfer(transferType);
    setIsBookingOpen(true);
  }, []);

  const closeBooking = useCallback(() => setIsBookingOpen(false), []);

  const handleBook = useCallback((value: string) => {
    setLoading(true);
    // Small delay to demonstrate loading skeleton, then open booking
    setTimeout(() => {
      setLoading(false);
      openBooking(value);
    }, 600);
  }, [openBooking]);

  if (loading) {
    return (
      <PageShell>
        <main className="min-h-[70vh] flex flex-col items-center justify-center pt-20">
          <BoardingPassLoader />
          <p className="font-sans text-sm text-muted-foreground">Preparing your transfer options…</p>
        </main>
        {isBookingOpen && (
          <BookingModal isOpen={isBookingOpen} onClose={closeBooking} selectedTour={selectedTransfer} />
        )}
      </PageShell>
    );
  }

  return (
    <PageShell>
      <main className="overflow-x-hidden pt-20">
        {/* ===== HERO SECTION ===== */}
        <section className="relative bg-teal overflow-hidden">
          <div className="absolute inset-0 bg-[url('/images/gallery/safari-sunset.png')] bg-cover bg-center opacity-30" aria-hidden="true" />
          <div className="relative container-premium section-lg">
            <div className={`max-w-2xl ${isRTL ? 'ml-auto' : 'mr-auto'}`}>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-sans text-xs font-semibold tracking-widest text-white/80 backdrop-blur-sm mb-4">
                <MapPin className="h-3 w-3" />
                {tr.label}
              </span>
              <h1 className="font-sans font-semibold text-white leading-[1.05] mb-4">
                {tr.title} <span className="block text-white/90">{tr.titleHighlight}</span>
              </h1>
              <p className="font-sans text-white/80 text-lg leading-relaxed mb-8 max-w-lg">
                {tr.subtitle}
              </p>
              <ButtonLink href="/transfers" variant="orange" size="lg">
                {tr.cta} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* ===== FEATURED TRANSFER ===== */}
        <section className="bg-warm section-lg border-y border-border">
          <div className="container-premium">
            <div className="grid lg:grid-cols-12 gap-0 lg:gap-8 items-center">
              {/* Image side - takes more visual weight */}
              <div className="lg:col-span-7 relative min-h-[400px]">
                <Image
                  src={TRANSFER_DESTINATIONS[0].image}
                  alt={TRANSFER_DESTINATIONS[0].imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover h-full w-full"
                  priority
                />
                <div className="absolute inset-0 bg-black/20" />
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="bg-white p-5 rounded-xl shadow-md">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3 py-1 font-sans text-[10px] font-semibold text-white">
                        <Plane className="h-3 w-3" />
                        {TRANSFER_DESTINATIONS[0].code}
                      </span>
                      <span className="font-sans text-xs font-semibold text-muted-foreground">{TRANSFER_DESTINATIONS[0].time}</span>
                    </div>
                    <h3 className="font-sans font-semibold text-xl text-foreground mb-2">{TRANSFER_DESTINATIONS[0].name}</h3>
                    <p className="font-sans text-sm text-muted-foreground line-clamp-2">{TRANSFER_DESTINATIONS[0].desc}</p>
                  </div>
                </div>
              </div>

              {/* Content side */}
              <div className="lg:col-span-5 flex flex-col justify-center py-10">
                <h2 className="font-sans font-semibold text-3xl text-foreground mb-4">{tr.title}</h2>
                <p className="font-sans text-muted-foreground text-lg leading-relaxed mb-8">
                  {tr.subtitle}
                </p>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0">
                      <Plane className="w-5 h-5 text-teal" />
                    </div>
                    <div>
                      <h4 className="font-sans font-semibold text-base text-foreground">Private airport transfers</h4>
                      <p className="font-sans text-sm text-muted-foreground">From Malindi, Mombasa and Nairobi JKIA directly to your safari or coastal stay.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0">
                      <CarFront className="w-5 h-5 text-teal" />
                    </div>
                    <div>
                      <h4 className="font-sans font-semibold text-base text-foreground">Private 4×4 vehicles</h4>
                      <p className="font-sans text-sm text-muted-foreground">Air-conditioned safari vehicles with professional English/Italian speaking drivers.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0">
                      <Clock className="w-5 h-5 text-teal" />
                    </div>
                    <div>
                      <h4 className="font-sans font-semibold text-base text-foreground">24/24 assistance</h4>
                      <p className="font-sans text-sm text-muted-foreground">Italian, English and French — always reachable by phone or WhatsApp.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== TRANSFER OPTIONS GRID ===== */}
        <section className="section-lg">
          <div className="container-premium">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
              <div className="max-w-xl">
                <h2 className="font-sans font-semibold text-2xl text-foreground mb-2">Choose your arrival</h2>
                <p className="font-sans text-muted-foreground">Private transfers from every coastal gateway and international airport.</p>
              </div>
              <ButtonLink href="/transfers" variant="secondary" size="lg">
                View all options <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </ButtonLink>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {TRANSFER_DESTINATIONS.map((dest, index) => {
                const isFeatured = dest.featured;
                return (
                  <article
                    key={dest.code}
                    className={cn(
                      'group relative flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-all duration-300',
                      isFeatured
                        ? 'lg:col-span-2 border-teal shadow-sm'
                        : 'hover:border-primary/50 hover:shadow-md',
                    )}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <Image
                        src={dest.image}
                        alt={dest.imageAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors" />
                      <div className="absolute top-4 left-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-sans text-[10px] font-semibold text-foreground shadow-sm">
                          <Plane className="h-3 w-3 text-muted-foreground" />
                          {dest.code}
                        </span>
                      </div>
                      <div className="absolute bottom-4 left-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 font-sans text-xs font-semibold text-foreground backdrop-blur-sm shadow-sm">
                          {dest.time}
                        </span>
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="font-sans font-semibold text-lg text-foreground mb-2">{dest.name}</h3>
                      <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-3">{dest.desc}</p>
                      <Button
                        type="button"
                        onClick={() => handleBook(dest.bookingValue)}
                        variant="orange"
                        size="lg"
                        className="w-full"
                      >
                        Book this transfer <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== TRANSFER PRICING ===== */}
        <section id="pricing" className="bg-warm section-lg border-t border-border scroll-mt-20">
          <div className="container-premium">
            <div className="max-w-2xl mb-10">
              <h2 className="font-sans font-semibold text-2xl text-foreground mb-2">{pricingCopy.transferPricingTitle}</h2>
              <p className="font-sans text-muted-foreground">{pricingCopy.transferPricingLead}</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              {TRANSFER_PRICES.map((record) => (
                <TransferPricingSection key={record.code} record={record} locale={locale} />
              ))}
              <JkiaFlyDriveCard record={JKIA_FLY_DRIVE} locale={locale} />
            </div>
            <PricesPolicies locale={locale} className="mt-10" />
          </div>
        </section>

        {/* ===== SERVICES SECTION ===== */}
        <section className="bg-white section-lg border-t border-border">
          <div className="container-premium">
            <div className="text-center mb-12">
              <h2 className="font-sans font-semibold text-2xl text-foreground mb-4">Included with every transfer</h2>
              <p className="font-sans text-muted-foreground max-w-2xl mx-auto">Everything you need for a smooth arrival and departure.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {TRANSFER_SERVICES.map((service, index) => {
                const Icon = service.icon;
                return (
                  <article
                    key={service.title}
                    className="p-6 rounded-xl border border-border bg-white flex flex-col items-start hover:border-primary transition-colors group"
                  >
                    <div className="w-12 h-12 rounded-lg bg-teal/10 flex items-center justify-center mb-4 group-hover:bg-primary transition-colors">
                      <Icon className="w-5 h-5 text-teal group-hover:text-white" />
                    </div>
                    <h4 className="font-sans font-semibold text-base text-foreground mb-2">{service.title}</h4>
                    <p className="font-sans text-sm text-muted-foreground leading-relaxed">{service.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== FINAL CTA ===== */}
        <section className="bg-teal section-lg overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('/images/gallery/safari-sunset.png')] bg-cover bg-center opacity-20" aria-hidden="true" />
          <div className="relative container-premium">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-sans font-semibold text-2xl text-white mb-4">Ready to arrange your transfer?</h2>
              <p className="font-sans text-white/80 mb-8">Tell us your flight details and we&apos;ll have a vehicle waiting.</p>
              <Button
                type="button"
                onClick={() => handleBook('Private 4×4 Driver')}
                variant="orange"
                size="lg"
              >
                Request your transfer <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>

        {isBookingOpen && (
          <BookingModal isOpen={isBookingOpen} onClose={closeBooking} selectedTour={selectedTransfer} />
        )}
      </main>
    </PageShell>
  );
}
