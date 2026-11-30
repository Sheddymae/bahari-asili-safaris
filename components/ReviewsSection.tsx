'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getHomeLanding } from '@/lib/home-landing-i18n';
import { Card, CardBody, Container, Section, SectionHeader, buttonVariants } from '@/components/design-system';

export interface Review {
  author: string;
  rating: number;
  text: string;
  source: 'google' | 'tripadvisor' | 'website';
  date?: string;
  avatar?: string;
}
export interface PlatformInfo { rating: number; totalReviews: number; url: string; }
export const FALLBACK_TESTIMONIALS: Review[] = [];

async function fetchReviews(): Promise<{reviews:Review[];google:PlatformInfo|null;tripadvisor:PlatformInfo|null}> {
  try {
    const response = await fetch('/api/reviews', { cache: 'no-store' });
    if (!response.ok) return {reviews:[],google:null,tripadvisor:null};
    return await response.json();
  } catch { return {reviews:[],google:null,tripadvisor:null}; }
}

export function Stars({rating}:{rating:number}) {
  return <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>{[1,2,3,4,5].map(n=><Star key={n} className={`h-4 w-4 ${n<=Math.round(rating)?'fill-[var(--brand-primary)] text-[var(--brand-primary)]':'text-[var(--brand-text-muted)]'}`} aria-hidden="true"/>)}</div>;
}

function ReviewCard({review}:{review:Review}) {
  return (
    <Card className="h-full">
      <CardBody>
        <div className="flex items-center justify-between gap-3">
          <div><p className="font-poppins text-sm font-semibold text-[var(--brand-text)]">{review.author}</p>{review.date&&<p className="font-inter text-xs text-[var(--brand-text-muted)]">{review.date}</p>}</div>
          <span className="rounded-pill bg-[var(--brand-sand)] px-2.5 py-1 font-inter text-xs font-semibold text-[var(--brand-primary-deep)]">{review.source==='google'?'Google':review.source==='tripadvisor'?'TripAdvisor':'Guest review'}</span>
        </div>
        <Stars rating={review.rating}/>
        <p className="mt-3 font-inter text-sm leading-6 text-[var(--brand-text)]">“{review.text}”</p>
      </CardBody>
    </Card>
  );
}

function PlatformLink({info,label}:{info:PlatformInfo;label:string}) {
  if (!info.url) return null;
  return <a href={info.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'secondary' })}>{label}<ExternalLink className="h-4 w-4" aria-hidden="true"/></a>;
}

export default function ReviewsSection() {
  const { locale } = useLanguage();
  const c = getHomeLanding(locale);
  const [data,setData]=useState<{reviews:Review[];google:PlatformInfo|null;tripadvisor:PlatformInfo|null}>({reviews:[],google:null,tripadvisor:null});
  const [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;(async()=>{const next=await fetchReviews();if(active){setData(next);setLoading(false);}})();return()=>{active=false;};},[]);

  return (
    <Section aria-label={c.reviews.title}>
      <Container>
        <SectionHeader title={c.reviews.title} />
        {loading ? <div className="h-28 animate-pulse rounded-[var(--radius-lg)] border border-[var(--brand-border)] bg-[var(--brand-sand)]" aria-hidden="true"/> :
          data.reviews.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{data.reviews.slice(0,6).map((review,i)=><ReviewCard key={`${review.source}-${i}`} review={review}/>)}</div> :
          <Card>
            <CardBody>
              <p className="font-inter text-base leading-7 text-[var(--brand-text)]">{data.google?.url||data.tripadvisor?.url ? c.reviews.empty : c.reviews.emptyNoLinks}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {data.google && <PlatformLink info={data.google} label={c.reviews.google} />}
                {data.tripadvisor && <PlatformLink info={data.tripadvisor} label={c.reviews.tripadvisor} />}
              </div>
            </CardBody>
          </Card>}
      </Container>
    </Section>
  );
}
