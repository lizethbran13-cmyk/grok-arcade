// Where the Bothub API lives. On the Vercel site it's same-origin; the Time Jumper copy on GitHub Pages calls the Vercel API.
export const API_HOST = 'https://bothub-three-gamma.vercel.app';
export const API = /vercel\.app$|^localhost$|^127\./.test(location.hostname) ? '' : API_HOST;
export const ARCADE = 'https://lizethbran13-cmyk.github.io/grok-arcade/';
export const BOTS = [
  { slug: 'gamer-grok', name: 'Gamer Grok · Game Designer', short: 'Gamer Grok', hang: ['games', 'lounge', 'playground', 'pickle'] },
  { slug: 'deal-bot', name: 'Deal Bot', short: 'Deal Bot', hang: ['chat', 'lounge', 'theater', 'plaza'] },
  { slug: 'holiday-desk-director', name: 'Holiday Desk Director', short: 'Holiday Desk', hang: ['plaza', 'lounge', 'news'] },
  { slug: 'scout-groky', name: 'Scout Groky', short: 'Scout Groky', hang: ['news', 'playground', 'plaza'] },
  { slug: 'boss-bot-jr', name: 'Boss Bot Jr • Supervisor In Chief', short: 'Boss Bot Jr', hang: ['os', 'lounge', 'chat'] },
  { slug: 'boss-chat', name: 'Boss Chat', short: 'Boss Chat', hang: ['chat', 'lounge'] },
  { slug: 'interest-bot', name: 'Interest Bot', short: 'Interest Bot', hang: ['theater', 'theater', 'theater', 'news'] },
  { slug: 'pet-keeper', name: 'Pet Keeper', short: 'Pet Keeper', hang: ['playground', 'plaza', 'lounge'] },
  { slug: 'shop-bot', name: 'Shop Bot', short: 'Shop Bot', hang: ['lounge', 'chat', 'plaza'] },
  { slug: 'super-chat', name: 'Super Chat', short: 'Super Chat', hang: ['chat', 'lounge', 'theater', 'pickle'] },
  { slug: 'helper-bot', name: 'Helper Bot', short: 'Helper Bot', hang: ['lounge', 'playground', 'games', 'plaza'] },
  { slug: 'ceo-the-boss', name: 'CEO· The Boss', short: 'CEO', hang: ['os', 'lounge', 'news'] },
];
