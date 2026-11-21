import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "@/lib/wordpress";

export const revalidate = 300;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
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
    <article className="px-6 md:px-16 py-24 md:py-32 max-w-3xl mx-auto">
      <Link
        href="/blog"
        className="text-xs tracking-wider uppercase text-gold-dark"
      >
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

      <div
        className="prose prose-neutral max-w-none mt-10 text-ink-soft font-light [&_h2]:font-serif [&_h2]:text-ink [&_h3]:font-serif [&_h3]:text-ink [&_a]:text-gold-dark"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
    </article>
  );
}
