import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import PageShell from '@/components/PageShell';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { richTextToHtml } from '@/lib/rich-text';
import { DEFAULT_LOCALE, isLocale, localizedPath } from '@/lib/i18n-routing';
import type { Locale } from '@/lib/i18n';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function getRequestLocale() {
  const requestHeaders = await headers();
  const value = requestHeaders.get('x-bahari-locale') || DEFAULT_LOCALE;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

async function getPost(slug: string, locale: string) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('cms_content')
    .select('*')
    .eq('content_type', 'blog')
    .eq('locale', locale)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function getPostLanguages(slug: string) {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('cms_content')
    .select('locale,slug')
    .eq('content_type', 'blog')
    .eq('slug', slug)
    .eq('status', 'published');
  if (error) throw error;
  return data || [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const post = await getPost(slug, locale);
  if (!post) return { title: 'Article not found', robots: { index: false, follow: true } };

  const description = post.seo_description || post.excerpt || undefined;
  const pageTitle = (post.seo_title || post.title).replace(/\\s*[|—–-]\\s*Bahari Asili Safaris\\s*$/i, '').trim();
  const canonicalPath = localizedPath(`/blog/${encodeURIComponent(post.slug)}`, locale);
  const languages = await getPostLanguages(slug);
  const languageAlternates = Object.fromEntries(
    languages
      .filter((item: { locale: string; slug: string }) => isLocale(item.locale))
      .map((item: { locale: string; slug: string }) => [
        item.locale,
        new URL(localizedPath(`/blog/${encodeURIComponent(item.slug)}`, item.locale as Locale), SITE_URL).toString(),
      ]),
  );
  if (languageAlternates.en) languageAlternates['x-default'] = languageAlternates.en;

  const canonical = new URL(canonicalPath, SITE_URL).toString();
  return {
    title: pageTitle,
    description,
    alternates: { canonical, languages: languageAlternates },
    openGraph: {
      title: pageTitle,
      description,
      type: 'article',
      url: canonical,
      images: post.image ? [{ url: post.image, alt: post.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: post.image ? [post.image] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const post = await getPost(slug, locale);
  if (!post) notFound();
  const bodyHtml = richTextToHtml(post.body);
  return <PageShell><article className="bg-sand-50 py-12 lg:py-20"><div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8"><header className="mb-10">{post.category && <p className="mb-3 text-xs font-bold uppercase tracking-widest text-safari-500">{post.category}</p>}<h1 className="font-poppins text-3xl font-bold text-foreground sm:text-5xl">{post.title}</h1>{(post.author || post.published_at) && <p className="mt-4 text-sm text-muted-foreground">{post.author ? `By ${post.author}` : ''}{post.author && post.published_at ? ' · ' : ''}{post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}</p>}</header>{post.image && <div className="relative mb-10 h-64 overflow-hidden rounded-2xl sm:h-96"><Image src={post.image} alt={post.title} fill sizes="100vw" className="object-cover" priority /></div>}<div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10"><p className="mb-8 text-lg leading-8 text-muted-foreground">{post.excerpt}</p><div className="rich-content font-inter text-base leading-8 text-foreground" dangerouslySetInnerHTML={{ __html: bodyHtml }} /></div></div></article></PageShell>;
}
