import Link from "next/link";
import Image from "next/image";
import { getBlogPosts } from "@/lib/wordpress";

export const revalidate = 300;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <div className="bg-cream-1 min-h-screen px-6 md:px-16 py-24 md:py-32">
      <div className="text-center">
        <div className="text-xs tracking-[0.22em] uppercase text-gold-dark">The Journal</div>
        <h1 className="font-serif text-3xl md:text-5xl mt-3.5">Blog</h1>
        <p className="text-sm md:text-base text-ink-soft font-light max-w-[480px] mx-auto mt-5">
          Real weddings, planning notes, and stories from behind the camera.
        </p>
      </div>

      {posts.length === 0 ? (
        <p className="text-sm md:text-base text-ink-soft font-light text-center mt-16">
          No stories published yet &mdash; check back soon.
        </p>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto mt-16">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group block"
            >
              <div className="relative aspect-[4/3] w-full rounded overflow-hidden bg-black/5">
                {post.featuredImage ? (
                  <Image
                    src={post.featuredImage.url}
                    alt={post.featuredImage.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : null}
              </div>
              <div className="text-xs tracking-wider uppercase text-gold-dark mt-4">
                {formatDate(post.date)}
              </div>
              <h2 className="font-serif text-xl md:text-2xl mt-1.5 group-hover:text-gold-dark transition-colors">
                {post.title}
              </h2>
              <div
                className="text-sm text-ink-soft font-light mt-2 line-clamp-3 [&_p]:m-0"
                dangerouslySetInnerHTML={{ __html: post.excerpt }}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
