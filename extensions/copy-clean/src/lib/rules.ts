/**
 * Names are compared in lower case and may end in "*", which matches any ending.
 * Only add a name here when it means the same on every site. Otherwise, add it to SITE_RULES.
 */
export const TRACKERS = [
  // Campaigns: Google Analytics, Matomo and HubSpot ads
  "utm_*", "mtm_*", "pk_campaign", "pk_kwd", "pk_source", "pk_medium",
  "hsa_acc", "hsa_ad", "hsa_cam", "hsa_grp", "hsa_kw", "hsa_mt", "hsa_net", "hsa_src", "hsa_tgt", "hsa_ver",
  // Ad clicks: Google, Microsoft, Meta, X, TikTok, LinkedIn, Pinterest, Yandex
  "gclid", "gclsrc", "dclid", "gbraid", "wbraid", "gad_source", "gad_campaignid", "srsltid",
  "msclkid", "fbclid", "twclid", "ttclid", "li_fat_id", "epik", "yclid", "ysclid", "_openstat",
  // Analytics sessions carried from one site to another
  "_ga", "_gl", "__hstc", "__hssc", "__hsfp",
  // Newsletters: Mailchimp, HubSpot, Marketo, Omeda, Vero, MailerLite, Klaviyo
  "mc_cid", "mc_eid", "_hsenc", "_hsmi", "hsctatracking", "mkt_tok", "oly_anon_id", "oly_enc_id",
  "vero_id", "vero_conv", "ml_subscriber", "ml_subscriber_hash", "_kx",
  // Shares from apps: Instagram, Facebook, Branch
  "igshid", "igsh", "mibextid", "_branch_match_id",
  // Affiliate networks
  "irclickid", "irgwc", "cjevent", "wickedid",
];

interface SiteRule {
  host: RegExp;
  /** Only on these paths. Without it, on the whole site. */
  path?: RegExp;
  params: string[];
}

const AMAZON_HOST = /^(www\.|m\.|smile\.)?amazon\.(com|[a-z]{2}|com?\.[a-z]{2})$/;
const GOOGLE_HOST = /^(www\.)?google\.(com|cat|[a-z]{2}|com?\.[a-z]{2})$/;

/** Parameters that track on these sites but could mean something else anywhere else. */
export const SITE_RULES: SiteRule[] = [
  {
    host: /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/,
    params: ["si", "feature", "pp", "ab_channel", "source_ve_path", "embeds_referring_euri", "embeds_referring_origin"],
  },
  { host: /^open\.spotify\.com$/, params: ["si", "dlsi", "sp_cid"] },
  {
    // "si" and "stick" stay: here they choose what the side panel shows.
    host: GOOGLE_HOST,
    path: /^\/search$/,
    params: [
      "ved", "ei", "sei", "sa", "usg", "oq", "aqs", "uact", "sclient", "source", "sourceid", "sxsrf", "sca_esv",
      "sca_upv", "gs_lp", "gs_lcp", "gs_lcrp", "gs_ssp", "iflsg", "rlz", "biw", "bih", "dpr", "cshid", "ictx",
    ],
  },
  { host: GOOGLE_HOST, path: /^\/maps(\/|$)/, params: ["entry", "g_ep"] },
  {
    // Product pages have their own rule below. This is for searches, categories and shops.
    host: AMAZON_HOST,
    params: [
      "ref", "ref_", "pd_rd_*", "pf_rd_*", "qid", "crid", "sprefix", "dib", "dib_tag", "tag", "linkcode", "linkid",
      "ascsubtag", "creative", "creativeasin", "camp", "content-id",
    ],
  },
  { host: /(^|\.)(x|twitter)\.com$/, path: /\/status\//, params: ["s", "t", "cxt", "ref_src", "ref_url"] },
  { host: /(^|\.)facebook\.com$/, params: ["__tn__", "__cft__*", "__xts__*", "rdid"] },
  { host: /(^|\.)tiktok\.com$/, params: ["_t", "_r", "is_from_webapp", "sender_device", "is_copy_url", "web_id"] },
  { host: /(^|\.)reddit\.com$/, params: ["share_id", "rdt"] },
  { host: /(^|\.)linkedin\.com$/, params: ["trk", "trackingid", "refid", "lipi", "rcm"] },
  {
    host: /(^|\.)ebay\.(com|[a-z]{2}|com?\.[a-z]{2})$/,
    params: ["_trkparms", "_trksid", "mkcid", "mkevt", "mkrid", "campid", "toolid", "customid"],
  },
];

/** The product ID, after an optional language and title: /-/en/Some-Title/dp/B000000000/ref=... */
const PRODUCT_PATH = /^(\/-\/[a-z]{2}(?:-[a-z]{2})?)?(?:\/[^/]+)?\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/ref=[^/]*)?\/?$/i;
/** Chosen variant (th, psc), seller (smid, m) and the open list of sellers (aod). */
const PRODUCT_PARAMS = ["th", "psc", "smid", "m", "aod"];

/** For an Amazon product page, its short path and the only parameters worth keeping. */
export function amazonProduct(url: URL): { path: string; params: string[] } | undefined {
  const match = AMAZON_HOST.test(url.hostname) ? PRODUCT_PATH.exec(url.pathname) : null;
  if (!match) return undefined;
  const [, language = "", id] = match;
  return { path: `${language}/dp/${id}`, params: PRODUCT_PARAMS };
}
