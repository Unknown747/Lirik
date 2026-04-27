import { useEffect } from "react";

type JsonLdObject = Record<string, unknown>;

export interface SeoProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  canonical?: string;
  type?: string;
  keywords?: string[];
  siteName?: string;
  twitterHandle?: string;
  noindex?: boolean;
  jsonLd?: JsonLdObject | JsonLdObject[];
}

const SEO_FLAG = "data-seo-managed";

function upsertMeta(
  selector: string,
  attr: { name?: string; property?: string },
  content: string,
) {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    if (attr.name) el.setAttribute("name", attr.name);
    if (attr.property) el.setAttribute("property", attr.property);
    el.setAttribute(SEO_FLAG, "true");
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector(
    `link[rel="${rel}"][${SEO_FLAG}="true"]`,
  ) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    el.setAttribute(SEO_FLAG, "true");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function useSeo(props: SeoProps) {
  const {
    title,
    description,
    image,
    url,
    canonical,
    type = "website",
    keywords,
    siteName,
    twitterHandle,
    noindex = false,
    jsonLd,
  } = props;

  const keywordKey = keywords?.filter(Boolean).join("|") ?? "";
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const fullTitle =
      siteName && title && !title.includes(siteName)
        ? `${title} | ${siteName}`
        : title;

    if (fullTitle) {
      document.title = fullTitle;
      upsertMeta(
        `meta[property="og:title"][${SEO_FLAG}="true"]`,
        { property: "og:title" },
        fullTitle,
      );
      upsertMeta(
        `meta[name="twitter:title"][${SEO_FLAG}="true"]`,
        { name: "twitter:title" },
        fullTitle,
      );
    }

    if (description) {
      upsertMeta(
        `meta[name="description"][${SEO_FLAG}="true"]`,
        { name: "description" },
        description,
      );
      upsertMeta(
        `meta[property="og:description"][${SEO_FLAG}="true"]`,
        { property: "og:description" },
        description,
      );
      upsertMeta(
        `meta[name="twitter:description"][${SEO_FLAG}="true"]`,
        { name: "twitter:description" },
        description,
      );
    }

    if (image) {
      upsertMeta(
        `meta[property="og:image"][${SEO_FLAG}="true"]`,
        { property: "og:image" },
        image,
      );
      upsertMeta(
        `meta[name="twitter:image"][${SEO_FLAG}="true"]`,
        { name: "twitter:image" },
        image,
      );
    }

    const currentUrl =
      url ?? (typeof window !== "undefined" ? window.location.href : "");

    if (currentUrl) {
      upsertMeta(
        `meta[property="og:url"][${SEO_FLAG}="true"]`,
        { property: "og:url" },
        currentUrl,
      );
    }

    upsertMeta(
      `meta[property="og:type"][${SEO_FLAG}="true"]`,
      { property: "og:type" },
      type,
    );
    upsertMeta(
      `meta[name="twitter:card"][${SEO_FLAG}="true"]`,
      { name: "twitter:card" },
      image ? "summary_large_image" : "summary",
    );

    if (siteName) {
      upsertMeta(
        `meta[property="og:site_name"][${SEO_FLAG}="true"]`,
        { property: "og:site_name" },
        siteName,
      );
    }
    if (twitterHandle) {
      upsertMeta(
        `meta[name="twitter:site"][${SEO_FLAG}="true"]`,
        { name: "twitter:site" },
        twitterHandle,
      );
    }

    if (keywordKey) {
      upsertMeta(
        `meta[name="keywords"][${SEO_FLAG}="true"]`,
        { name: "keywords" },
        keywordKey.replace(/\|/g, ", "),
      );
    }

    upsertMeta(
      `meta[name="robots"][${SEO_FLAG}="true"]`,
      { name: "robots" },
      noindex ? "noindex, follow" : "index, follow",
    );

    const canonicalHref =
      canonical ??
      (currentUrl ? currentUrl.split("?")[0].split("#")[0] : "");
    if (canonicalHref) upsertLink("canonical", canonicalHref);

    document.head
      .querySelectorAll(`script[type="application/ld+json"][${SEO_FLAG}="true"]`)
      .forEach((s) => s.remove());

    const ldArr: JsonLdObject[] = Array.isArray(jsonLd)
      ? jsonLd
      : jsonLd
        ? [jsonLd]
        : [];
    for (const obj of ldArr) {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.setAttribute(SEO_FLAG, "true");
      s.textContent = JSON.stringify(obj);
      document.head.appendChild(s);
    }
  }, [
    title,
    description,
    image,
    url,
    canonical,
    type,
    keywordKey,
    siteName,
    twitterHandle,
    noindex,
    jsonLdKey,
  ]);
}
