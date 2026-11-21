import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "@/lib/wordpress";

export const revalidate = 300;

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) notFound();

  // post.link always comes from our own WORDPRESS_SITE_URL's REST API, never
  // user input — but we still gate the iframe on https explicitly, since an
  // http embed inside this https site would be blocked by the browser as
  // mixed content anyway. This is the one thing that would actually break it.
  const isSecureEmbed = post.link.startsWith("https://");

  return (
    <div className="px-6 md:px-16 py-16 md:py-20">
      <Link href="/blog" className="text-xs tracking-wider uppercase text-gold-dark">
        &larr; Back to Blog
      </Link>

      <h1 className="font-serif text-2xl md:text-4xl mt-4">{post.title}</h1>

      {isSecureEmbed ? (
        <iframe
          src={post.link}
          title={post.title}
          className="w-full mt-6 rounded border border-black/10 bg-white"
          style={{ height: "85vh" }}
          loading="lazy"
          referrerPolicy="no-referrer"
          // No allow-top-navigation: the embedded WordPress page can run its
          // own scripts and open new tabs, but it can never redirect this
          // host tab out from under the visitor.
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-popups-to-escape-sandbox"
        />
      ) : (
        <p className="text-sm text-ink-soft font-light mt-8">
          This post can&apos;t be embedded securely right now.{" "}
          <a href={post.link} className="text-gold-dark underline">
            Read it on WordPress instead &rarr;
          </a>
        </p>
      )}
    </div>
  );
}
