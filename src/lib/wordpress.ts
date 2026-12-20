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

export type BlogPostSeo = {
  title: string | null;
  description: string | null;
  canonical: string | null;
  ogImage: string | null;
};

/**
 * WordPress always reports `post.link` using its own configured site URL
 * (the main domain), regardless of which host we queried the REST API
 * through. Once the main domain's DNS points at this Next.js app instead of
 * WordPress, fetching that link directly would hit this app, not WordPress.
 * This swaps in WORDPRESS_SITE_URL's host — the stable address WordPress
 * actually lives at — before fetching, so SEO scraping keeps working
 * regardless of where the main domain's DNS points.
 */
function toReachableWpUrl(link: string): string {
  if (!SITE_URL) return link;
  try {
    const url = new URL(link);
    const origin = new URL(SITE_URL);
    url.protocol = origin.protocol;
    url.host = origin.host;
    return url.toString();
  } catch {
    return link;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractMetaContent(headTags: string[], match: { name?: string; property?: string }): string | null {
  for (const tag of headTags) {
    const key = match.name ? "name" : "property";
    const value = match.name ?? match.property;
    const re = new RegExp(`${key}=["']${value}["']`, "i");
    if (re.test(tag)) {
      const content = tag.match(/content=["']([^"']*)["']/i)?.[1];
      if (content) return decodeHtmlEntities(content);
    }
  }
  return null;
}

/**
 * Reads the SEO meta the client's WordPress SEO plugin (Rank Math, Yoast,
 * etc.) actually renders into <head> on the live post — title, description,
 * canonical, OG image. The REST API doesn't expose these unless the plugin's
 * own REST integration is turned on, so this fetches the live, public post
 * HTML instead: it works regardless of plugin or plugin settings, since it's
 * reading exactly what a browser (or Google) would see.
 */
export async function getBlogPostSeo(link: string): Promise<BlogPostSeo | null> {
  try {
    const res = await fetch(toReachableWpUrl(link), { next: { revalidate: 300 } });
    if (!res.ok) return null;

    const html = await res.text();
    const headEnd = html.indexOf("</head>");
    const head = headEnd !== -1 ? html.slice(0, headEnd) : html;
    const metaTags = head.match(/<meta\s+[^>]*>/gi) ?? [];

    const title = head.match(/<title>([^<]*)<\/title>/i)?.[1] ?? null;
    const canonical = head.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i)?.[1] ?? null;

    return {
      title: title ? decodeHtmlEntities(title) : null,
      description: extractMetaContent(metaTags, { name: "description" }),
      canonical,
      ogImage: extractMetaContent(metaTags, { property: "og:image" }),
    };
  } catch (err) {
    console.error("WordPress SEO fetch threw:", err);
    return null;
  }
}

export const isWordpressConfigured = Boolean(SITE_URL);
