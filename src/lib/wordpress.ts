/**
 * Headless WordPress blog integration. The client writes posts in the normal
 * wp-admin editor at WORDPRESS_SITE_URL; this just reads the public REST API
 * (no auth needed — /wp-json/wp/v2/posts is open by default). Falls back to
 * [] / null gracefully if the env var isn't set yet, same pattern as the
 * rest of the media pipeline (see src/lib/videoLinks.ts, googleDrive.ts).
 */

export type BlogPost = {
  id: number;
  slug: string;
  date: string;
  title: string;
  /** Plain-ish excerpt HTML as WordPress generates it (safe, client-authored). */
  excerpt: string;
  /** Full post body HTML, as written in the WordPress editor. */
  content: string;
  featuredImage: { url: string; alt: string } | null;
  /** The post's live URL on WordPress — used to embed it directly via iframe. */
  link: string;
};

const SITE_URL = process.env.WORDPRESS_SITE_URL;

type WpRenderedField = { rendered: string };

type WpMedia = {
  source_url?: string;
  alt_text?: string;
};

type WpPost = {
  id: number;
  slug: string;
  date: string;
  link: string;
  title: WpRenderedField;
  excerpt: WpRenderedField;
  content: WpRenderedField;
  _embedded?: {
    "wp:featuredmedia"?: WpMedia[];
  };
};

function toBlogPost(post: WpPost): BlogPost {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  return {
    id: post.id,
    slug: post.slug,
    date: post.date,
    link: post.link,
    title: post.title.rendered,
    excerpt: post.excerpt.rendered,
    content: post.content.rendered,
    featuredImage: media?.source_url
      ? { url: media.source_url, alt: media.alt_text || post.title.rendered }
      : null,
  };
}

/** All published posts, most recent first (WordPress's default order). */
export async function getBlogPosts(): Promise<BlogPost[]> {
  if (!SITE_URL) return [];

  try {
    const res = await fetch(`${SITE_URL}/wp-json/wp/v2/posts?per_page=20&_embed`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      console.error(`WordPress posts fetch failed: ${res.status}`);
      return [];
    }
    const posts: WpPost[] = await res.json();
    return posts.map(toBlogPost);
  } catch (err) {
    console.error("WordPress posts fetch threw:", err);
    return [];
  }
}

/** A single post by slug, or null if missing/unconfigured. */
export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  if (!SITE_URL) return null;

  try {
    const res = await fetch(
      `${SITE_URL}/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_embed`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) {
      console.error(`WordPress post fetch failed: ${res.status}`);
      return null;
    }
    const posts: WpPost[] = await res.json();
    return posts[0] ? toBlogPost(posts[0]) : null;
  } catch (err) {
    console.error("WordPress post fetch threw:", err);
    return null;
  }
}

export const isWordpressConfigured = Boolean(SITE_URL);
