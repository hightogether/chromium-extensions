import type { SettingKey } from "./settings";

/**
 * Every Twitch selector used to hide or control something, grouped by setting.
 * When Twitch changes, this is the file to fix. (Looks live in public/theme.css.)
 *
 * - `hide`: elements removed with `display: none` while the setting is on.
 * - `css`: extra rules for the same setting. `&` stands for <html> with the setting on.
 *
 * Never match visible text or aria-labels: they change with the language. Avoid generated
 * classes too ("Layout-sc-...", "dYBfPS"). In names like "dropsHighlight--aEhSV" only the
 * last part is generated, so match the start.
 *
 * <html> also carries data-twm-page: home | other.
 */
interface Rules {
  hide?: string[];
  css?: string;
}

/**
 * Animation given to elements the scripts must notice. It starts when the element shows up,
 * so one `animationstart` listener replaces an observer that would run on every chat message.
 */
export const APPEARED = "twm-appeared";

/** Set by src/page.ts on chat events and notices, with the type Twitch gives them. */
export const CHAT_TYPE = "data-twm-chat-type";
const chatTypes = (types: string[]) => types.map((type) => `[${CHAT_TYPE}="${type}"]`).join(", ");

/** Type for the rotating block on top of the chat: top gifters, cheerers and gift offers. */
export const LEADERBOARD_TYPE = "leaderboard";

/** Type for the events only recognized by the class of something inside them. */
export const EXTRA_TYPE = "extra";
const EXTRA_PARTS = ':is([class*="dropsHighlight--"], [class*="hypeTrain"], [class*="promotionHighlight--"])';

/** Cards over the chat. Not here, so kept: pinned_chat, poll, prediction, raid, shared_chat... */
const EXTRA_EVENTS = `:is(${chatTypes([
  EXTRA_TYPE,
  "mw-drop-available",
  "creator_goal",
  "community_challenge",
  "hype_train",
  "pinata",
  "promotion",
  "community_boost",
  "rocket_boost_opportunity",
  "community_gift",
  "community_sub_gift",
  "social_sharing_badge",
  "shoutout",
])})`;

/** Notices over the message box. Kept: sharing a resub, moderation, earned badges... */
const EXTRA_NOTICES = `:is(${chatTypes([
  "drop",
  "drop-earned",
  "wallet-drop",
  "hype-train-rewards",
  "multimonth-upsell",
  "st-promo",
  "subtember-promo-bits",
  "bits-badge-tier",
  "reward-bits-granted",
  "custom-power-ups-nudge",
  "category-cheermote-awareness",
  "clip-live-nudge",
  "community-points-rewards",
  "social-sharing-badge",
  "top-supporter-badge",
  "weekly-rewards-progress",
  "weekly-rewards-ftue",
  "emote-leveling-chest",
  "emote-leveling-collection",
  "turn-off-animated-emotes",
])})`;

const EVENT = ".community-highlight";
const NOTICE = '[data-test-selector="chat-private-callout-queue__callout-container"]';
const CHAT_TOP = ".chat-room__content > :first-child";
/** One row per message, in a live chat and in the chat of a recording. */
const MESSAGE = ":is(.chat-scrollable-area__message-container > *, .video-chat__message-list-wrapper ul > li)";
const CHAT_COLUMN = '[data-a-target="right-column-chat-bar"]';
const CAROUSEL = '[data-a-target="front-page-carousel"]';
/** Watching a stream or a recording, not the Home, About or Videos tabs of a channel. */
const WATCHING = ".channel-root--watch";
const VOD_ENDED = ".autoplay-vod__content-container";
const VOD_SUGGESTIONS = ".other-vods__container";

export const RULES: Partial<Record<SettingKey, Rules>> = {
  hideRecommended: {
    hide: [
      ...["recommended-channel", "similarity-channel", "popular-channel", "recommended-collab-channel"].map(
        (name) => `.side-nav-section:has([data-test-selector="${name}"])`,
      ),
      // The collapsed menu does not name its links. Only the followed channels have this header.
      ".side-nav--collapsed .side-nav-section:not(:has(.followed-side-nav-header))",
    ],
  },

  hideCarousel: {
    hide: [CAROUSEL],
  },

  hidePromos: {
    hide: [
      ".top-nav__prime",
      "#twilight-sticky-footer-root > :has(.upsell-bottom-banner__coolcat)",
      // Display ads: home, Browse and category pages.
      '[data-a-target="frontpage-headliner-layout"]',
      "#headliner",
      "#directory-banner",
      "#directory-rectangle",
      // The goals of the channel, under the stream.
      ".about-section__actions",
      // Offers between the stream and the About panel (discounts, Turbo, Prime, Bits...). They
      // have no name of their own, but the box always comes first, before the real content.
      "#live-channel-stream-information ~ div > div:first-child:not(:last-child)",
      // Offers above the chat. The last box stays: Twitch moves the stream there during some ads.
      ".chat-shell div:has(+ .stream-chat) > :not(:last-child)",
      // Sponsored decoration of a channel.
      '[class*="channel-skins-banner__"]',
      '[class*="channel-skins-ribbon__"]',
      '[data-test-selector^="channel-skins-"]',
      // Campaigns across the top of the site. Account notices there have no such images.
      'div:has(+ .top-nav):has([class*="decorationImage--"], [class*="coverImage--"])',
      '.top-nav ~ div:not(:has(main)):has([class*="decorationImage--"], [class*="coverImage--"])',
    ],
  },

  hideHomeFeed: {
    hide: [CAROUSEL, '[data-a-target="front-page-main-content"]'],
    // Only the search box is left, so move it to the middle of the page.
    css: `
      &[data-twm-page="home"] .top-nav__search-container {
        position: fixed;
        top: 38vh;
        left: 50%;
        width: min(640px, 80vw);
        max-width: none;
        transform: translateX(-50%);
      }
      &[data-twm-page="home"] .search-box {
        width: 100%;
        max-width: none;
      }
    `,
  },

  hideViewerCount: {
    hide: [
      // Under the stream.
      ':has(> [data-a-target="animated-channel-viewers-count"])',
      // Side menu: keep the red dot.
      '[data-a-target="side-nav-live-status"] .tw-channel-status-indicator ~ *',
      // Cards. Recordings use the same label for their length, views and date, so only live ones.
      ":has(> * > .tw-channel-status-text-indicator) .tw-media-card-stat",
      ".game-card .tw-card-body > p",
      '[data-test-selector^="search-result-"][data-test-selector$="__viewer-count"]',
      ".carousel-metadata a ~ p",
      // Category header: the count and the dot after it, before the followers.
      ".directory-header-new__info div:has(> h1) + div > :nth-child(-n + 2)",
    ],
    // Over the player, one sentence holds the category (a link) and the count (plain text).
    css: `
      & [data-test-selector="stream-info-card-component__description"] {
        font-size: 0 !important;
      }
      & [data-test-selector="stream-info-card-component__description"] a {
        font-size: 1.4rem !important;
      }
      /* Related channels in the search page: loose text after the category. */
      & .search-result-related-live-channels__row-container :has(> div > p > a[href^="/directory/category/"]) {
        font-size: 0 !important;
      }
      & .search-result-related-live-channels__row-container :has(> div > p > a[href^="/directory/category/"]) > * {
        font-size: 1.3rem;
      }
    `,
  },

  stopAutoplay: {
    // Not `display: none`: src/features/autoplay.ts has to notice it and press its button.
    css: `
      & :is(${VOD_ENDED}, ${VOD_SUGGESTIONS}) {
        visibility: hidden !important;
      }
      & ${VOD_ENDED} {
        animation: ${APPEARED} 1ms;
      }
    `,
  },

  hideSecondaryButtons: {
    hide: [
      '[data-a-target="gift-button"]',
      '[data-a-target="bits-button"]',
      '[data-a-target="top-nav-get-bits-button"]',
    ],
  },

  hideAbout: {
    hide: [`${WATCHING} #live-channel-about-panel`, `${WATCHING} .channel-panels`],
    // Twitch puts a black box twice the size of the player behind it. The About section used to
    // cover what sticks out below.
    css: `
      & ${WATCHING} .channel-root__player {
        overflow: clip;
      }
    `,
  },

  hideChatExtras: {
    hide: [
      // Top gifters, cheerers and gift offers, which take turns on top of the chat. The offers
      // have no name in the page, so src/page.ts recognizes the block.
      `${CHAT_TOP}[${CHAT_TYPE}="${LEADERBOARD_TYPE}"]`,
      `${CHAT_TOP}:has([data-testid^="leaderboard-"], [class*="channelLeaderboard"])`,
      `${EVENT}${EXTRA_EVENTS}`,
      `${NOTICE}:has(> ${EXTRA_NOTICES})`,
      // Only ever a hype train or a pinata.
      ".sticky-community-highlight",
      // The edge of a second card, drawn behind the first one.
      ".community-highlight-stack__backlog-card",
    ],
    css: `
      & :is(${EVENT}, ${EVENT} ${EXTRA_PARTS}, ${NOTICE} > *, ${CHAT_TOP}, ${CHAT_TOP} button) {
        animation: ${APPEARED} 1ms;
      }
      /* Twitch shows one card at a time. If that one is hidden, show those waiting behind. */
      & .community-highlight-stack__card:has(${EXTRA_EVENTS}) ${EVENT}:not(${EXTRA_EVENTS}) {
        display: flex !important;
      }
      & .community-highlight-stack__card:not(:has(${EVENT}:not(${EXTRA_EVENTS}))) {
        display: none !important;
      }
    `,
  },

  easierChat: {
    // src/features/stripes.ts notices each message. The colors are in public/theme.css.
    css: `
      & ${MESSAGE} {
        animation: ${APPEARED} 1ms;
      }
    `,
  },

  hideChat: {
    hide: [CHAT_COLUMN],
    // Twitch measures these boxes and resizes the player to match.
    css: `
      & .channel-root__player--with-chat,
      & .channel-root__info--with-chat .channel-info-content,
      & .persistent-player--theatre {
        width: 100% !important;
      }
    `,
  },
};

/** Elements the scripts need to reach, for what CSS cannot do. */
export const HOOKS = {
  carousel: CAROUSEL,
  vodEnded: VOD_ENDED,
  vodEndedButton: `${VOD_ENDED} button`,
  chatEvent: EVENT,
  chatExtraPart: `${EVENT} ${EXTRA_PARTS}`,
  chatNotice: `${NOTICE} > *`,
  chatTop: CHAT_TOP,
  chatMessage: MESSAGE,
} as const;
