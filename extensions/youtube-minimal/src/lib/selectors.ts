import type { SettingKey } from "./settings";

/**
 * Every YouTube selector used to hide or control something, grouped by setting.
 * When YouTube changes, this is the file to fix. (Looks live in public/theme.css.)
 *
 * - `hide`: elements removed with `display: none` while the setting is on.
 * - `css`: extra rules for the same setting. `&` stands for <html> with the setting on.
 *
 * Never match visible text: it changes with the language. Data that only exists in
 * YouTube's own objects (icon names, tab URLs) is copied to `data-ytm-tag` by src/page.ts.
 *
 * <html> also carries data-ytm-page: home | watch | posts | other.
 */
interface Rules {
  hide?: string[];
  css?: string;
}

const SHORTS_LINK = 'a[href^="/shorts"]';
const HOME = 'ytd-browse[page-subtype="home"]';
/** Watch page with no playlist, open chat or open panel next to the video. */
const EMPTY_SIDE_COLUMN =
  'ytd-watch-flexy:not([playlist]):not([live-chat-present-and-expanded]):not(:has(#secondary [visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]))';
const NOT_POSTS_PAGE = ':not([data-ytm-page="posts"])';

export const RULES: Partial<Record<SettingKey, Rules>> = {
  hideShorts: {
    hide: [
      // Side menu. The full menu renders the Shorts entry without a link, and it is the only
      // direct child of the first section like that.
      "ytd-guide-section-renderer:first-child > #items > ytd-guide-entry-renderer:not(:has(a[href]))",
      `ytd-guide-entry-renderer:has(${SHORTS_LINK})`,
      `ytd-mini-guide-entry-renderer:has(${SHORTS_LINK})`,
      // Shelves: home, subscriptions, search, channels, video descriptions.
      "ytd-rich-shelf-renderer[is-shorts]",
      "ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts], ytm-shorts-lockup-view-model)",
      "ytd-reel-shelf-renderer",
      "ytd-item-section-renderer[page-subtype]:has(> #contents > ytd-reel-shelf-renderer:only-child)",
      "grid-shelf-view-model:has(ytm-shorts-lockup-view-model)",
      // Single items in lists, grids and related videos.
      "ytm-shorts-lockup-view-model",
      `ytd-rich-item-renderer:has(${SHORTS_LINK})`,
      `ytd-video-renderer:has(${SHORTS_LINK})`,
      `ytd-grid-video-renderer:has(${SHORTS_LINK})`,
      `ytd-compact-video-renderer:has(${SHORTS_LINK})`,
      `yt-lockup-view-model:has(${SHORTS_LINK})`,
      // Channel tab.
      '[data-ytm-tag="shorts-tab"]',
    ],
  },

  hidePromos: {
    hide: [
      // Side menu: Trending, Explore, Premium, Playables...
      ...["/feed/trending", "/feed/explore", "/feed/storefront", "/feed/charts", "/feed/news", "/gaming", "/podcasts", "/playables", "/premium", "/labs"].map(
        (path) => `ytd-guide-entry-renderer:has(a[href^="${path}"])`,
      ),
      'ytd-guide-section-renderer:has(a[href="/gaming"], a[href="/premium"]):not(:has(a[href="/"]))',
      'ytd-guide-collapsible-section-entry-renderer:has(a[href="/gaming"])',
      // Home: every full-width block (news, Playables, surveys, banners) except the Shorts
      // shelf, which has its own setting, and the "history is off" notice.
      `${HOME} ytd-rich-section-renderer:not(:has(ytd-rich-shelf-renderer[is-shorts], ytm-shorts-lockup-view-model, ytd-feed-nudge-renderer))`,
      "ytd-statement-banner-renderer",
      "ytd-brand-video-shelf-renderer",
      "ytd-brand-video-singleton-renderer",
      // Playables.
      "ytd-mini-game-card-view-model",
      "mini-game-card-view-model",
      'ytd-rich-item-renderer:has(a[href^="/playables"])',
      // Surveys.
      "ytd-inline-survey-renderer",
      "ytd-single-option-survey-renderer",
      "ytd-checkbox-survey-renderer",
      "ytd-rating-survey-renderer",
      "ytd-slimline-survey-renderer",
      "ytd-multi-stage-survey-renderer",
      "ytd-watch-flexy #survey",
      // Premium notices.
      "yt-mealbar-promo-renderer",
      "tp-yt-paper-dialog:has(yt-mealbar-promo-renderer)",
      // "Turn on your history to get better recommendations", among the related videos.
      "ytd-watch-flexy ytd-feed-nudge-renderer",
      // Shop cards.
      "ytd-merch-shelf-renderer",
      "ytd-ticket-shelf-renderer",
      "ytd-shopping-companion-renderer",
      "ytd-watch-flexy #shopping-timely-shelf",
      "#movie_player .ytp-suggested-action",
      "#movie_player .ytp-timely-shelf-overlay",
      '[data-ytm-tag="store-tab"]',
    ],
    // Community posts stay visible on a channel's Posts tab and on a post's own page.
    css: `
      &${NOT_POSTS_PAGE} ytd-post-renderer,
      &${NOT_POSTS_PAGE} ytd-shared-post-renderer,
      &${NOT_POSTS_PAGE} ytd-backstage-post-thread-renderer,
      &${NOT_POSTS_PAGE} ytd-rich-item-renderer:has(ytd-post-renderer),
      &${NOT_POSTS_PAGE} ytd-shelf-renderer:has(ytd-post-renderer),
      &${NOT_POSTS_PAGE} ytd-item-section-renderer:has(> #contents > ytd-shelf-renderer:only-child ytd-post-renderer) {
        display: none !important;
      }
    `,
  },

  hideEndSuggestions: {
    hide: [
      "#movie_player .ytp-ce-element",
      "#movie_player .ytp-ce-shadow",
      "#movie_player .html5-endscreen",
      "#movie_player .ytp-fullscreen-grid",
    ],
  },

  hideSecondaryButtons: {
    hide: [
      'ytd-watch-metadata [data-ytm-tag="secondary-button"]',
      "ytd-watch-metadata ytd-download-button-renderer",
      "ytd-watch-metadata #sponsor-button",
    ],
  },

  hideHomeFeed: {
    hide: [`${HOME} #primary`, `${HOME} #header`],
    // Only the search box is left, so move it to the middle of the page.
    css: `
      &[data-ytm-page="home"] ytd-masthead #center {
        position: fixed;
        top: 38vh;
        left: 50%;
        width: min(640px, 80vw);
        transform: translateX(-50%);
      }
    `,
  },

  hideRelated: {
    hide: ["ytd-watch-flexy #related"],
    // Drop the empty column too, unless a playlist, a chat or a side panel is using it.
    css: `
      & ${EMPTY_SIDE_COLUMN} #secondary {
        display: none !important;
      }
      & ${EMPTY_SIDE_COLUMN} #columns {
        justify-content: center;
      }
      & ${EMPTY_SIDE_COLUMN} #primary {
        /* Leave room for the title under the player. */
        max-width: max(640px, calc((100vh - 200px) * 16 / 9));
      }
    `,
  },

  hideComments: {
    hide: [
      "ytd-watch-flexy ytd-comments",
      "ytd-watch-metadata #comment-teaser",
      '[target-id="engagement-panel-comments-section"]',
    ],
  },

  hideNotificationCount: {
    hide: ["ytd-notification-topbar-button-renderer .ytSpecIconBadgeShapeBadge"],
  },

  stopAutoplay: {
    hide: ["#movie_player .ytp-autonav-endscreen-countdown-overlay"],
  },

  stopPreviews: {
    hide: [
      // The loader is an invisible layer over the thumbnail: left there, it takes the mouse
      // away from the video and the hover styles (the color coming back) are lost.
      "ytd-video-preview-loader",
      "ytd-video-preview",
      "animated-thumbnail-overlay-view-model",
      "ytd-thumbnail #mouseover-overlay",
    ],
  },
};

/** Elements the scripts need to reach, for what CSS cannot do. */
export const HOOKS = {
  autoplaySwitch: ".ytp-autonav-toggle",
  autoplayState: ".ytp-autonav-toggle-button",
  previewTrigger:
    "ytd-video-renderer, ytd-video-renderer > #dismissible, ytd-rich-item-renderer, yt-lockup-view-model, .ytLockupViewModelContentImage, yt-thumbnail-view-model",
  previewPlayer: "ytd-video-preview",
  watchButtons: "ytd-watch-metadata #actions yt-button-view-model",
  pageManager: "ytd-page-manager",
  browsePage: "ytd-browse",
  channelTab: "yt-tab-shape",
} as const;
