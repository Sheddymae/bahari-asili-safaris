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
  return <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>{[1,2,3,4,5].map(n=><Star key={n} className={`h-4 w-4 ${n<=Math.round(rating)?'fill-foreground text-foreground':'text-muted-foreground'}`} aria-hidden="true"/>)}</div>;
}

function ReviewCard({review}:{review:Review}) {
  return (
    <Card className="h-full">
      <CardBody>
        <div className="flex items-center justify-between gap-3">
          <div><p className="font-sans text-sm font-semibold text-foreground">{review.author}</p>{review.date&&<p className="font-sans text-xs text-muted-foreground">{review.date}</p>}</div>
          <span className="rounded-pill bg-surface px-2.5 py-1 font-sans text-xs font-semibold text-foreground">{review.source==='google'?'Google':review.source==='tripadvisor'?'TripAdvisor':'Guest review'}</span>
        </div>
        <Stars rating={review.rating}/>
        <p className="mt-3 font-sans text-sm leading-6 text-foreground">“{review.text}”</p>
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

  // Nothing to show: collapse the whole band rather than render an empty-state card.
  const hasPlatformLinks = Boolean(data.google?.url || data.tripadvisor?.url);
  if (loading || (!data.reviews.length && !hasPlatformLinks)) return null;

  return (
    <Section aria-label={c.reviews.title}>
      <Container>
        <SectionHeader title={c.reviews.title} />
        {loading ? <div className="h-28 animate-pulse rounded-2xl border border-border bg-surface" aria-hidden="true"/> :
          data.reviews.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{data.reviews.slice(0,6).map((review,i)=><ReviewCard key={`${review.source}-${i}`} review={review}/>)}</div> :
          <Card>
            <CardBody>
              <p className="font-sans text-base leading-7 text-foreground">{data.google?.url||data.tripadvisor?.url ? c.reviews.empty : c.reviews.emptyNoLinks}</p>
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
