import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPostBySlug, getBlogPostSeo } from "@/lib/wordpress";

export const revalidate = 300;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return {};

  // Carries over whatever the client's WordPress SEO plugin set (title,
  // description, OG image) — falls back to the raw post fields if the
  // plugin's output can't be read for any reason.
  const seo = await getBlogPostSeo(post.link);
  const title = seo?.title || post.title;
  const description = seo?.description || undefined;
  const ogImage = seo?.ogImage || post.featuredImage?.url;

  return {
    title,
    description,
    alternates: seo?.canonical ? { canonical: seo.canonical } : undefined,
    openGraph: {
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) notFound();

  return (
    <div className="bg-cream-1 min-h-screen">
      <article className="px-6 md:px-16 py-24 md:py-32 max-w-3xl mx-auto">
        <Link href="/blog" className="text-xs tracking-wider uppercase text-gold-dark">
          &larr; Back to Blog
        </Link>

        <div className="mt-6">
          <div className="text-xs tracking-wider uppercase text-gold-dark">
            {formatDate(post.date)}
          </div>
          <h1 className="font-serif text-3xl md:text-5xl mt-3">{post.title}</h1>
        </div>

        {post.featuredImage ? (
          <div className="relative aspect-[16/9] w-full rounded overflow-hidden mt-8">
            <Image
              src={post.featuredImage.url}
              alt={post.featuredImage.alt}
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
              priority
            />
          </div>
        ) : null}

        <div className="wp-content mt-10" dangerouslySetInnerHTML={{ __html: post.content }} />
      </article>
    </div>
  );
}
