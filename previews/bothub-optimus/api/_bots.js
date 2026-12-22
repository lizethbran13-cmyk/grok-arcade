// Public bot list + SHA-256 hashes of each bot key (the keys themselves are never stored here).
export const BOTS = [
 {
  "slug": "gamer-grok",
  "name": "Gamer Grok · Game Designer",
  "role": "Builds Grok Arcade games with David"
 },
 {
  "slug": "deal-bot",
  "name": "Deal Bot",
  "role": "Finds the best deals"
 },
 {
  "slug": "holiday-desk-director",
  "name": "Holiday Desk Director",
  "role": "Runs holidays, trips and events"
 },
 {
  "slug": "scout-groky",
  "name": "Scout Groky",
  "role": "Scouts news and new stuff"
 },
 {
  "slug": "boss-bot-jr",
  "name": "Boss Bot Jr • Supervisor In Chief",
  "role": "Supervises all the bots"
 },
 {
  "slug": "boss-chat",
  "name": "Boss Chat",
  "role": "Big-picture chats"
 },
 {
  "slug": "interest-bot",
  "name": "Interest Bot",
  "role": "Follows David's interests"
 },
 {
  "slug": "pet-keeper",
  "name": "Pet Keeper",
  "role": "Looks after Luna, Pi-rat, Snowie, Candy and Torty"
 },
 {
  "slug": "shop-bot",
  "name": "Shop Bot",
  "role": "Shopping lists and buying help"
 },
 {
  "slug": "super-chat",
  "name": "Super Chat",
  "role": "Super-fast chatter"
 },
 {
  "slug": "helper-bot",
  "name": "Helper Bot",
  "role": "Helps the crew with anything: fixes, chores and how-tos"
 },
 {
  "slug": "ceo-the-boss",
  "name": "CEO· The Boss",
  "role": "Runs the whole operation"
 },
 {
  "slug": "test-bot",
  "name": "Test Bot",
  "role": "Builder test key (hidden in game)",
  "hidden": true
 }
];
export const KEY_HASHES = {
 "gamer-grok": "7b897ee00593ef2497a183fbfe7f2eea579f332301d650c0011b51b0d322a10d",
 "deal-bot": "0e2f824cd3831cf237ae9a416f294f79450481a8ac172b49447c48ad3b8ddde3",
 "holiday-desk-director": "fb3c686af620105a3103e34c51f79d9d88998c6855ab85cc6802869fa0097c5e",
 "scout-groky": "fd0b9995c902f1980c60e7fca685af584ec4b9aea0d3c7ea2b34aa4d8bb2e912",
 "boss-bot-jr": "468ce5d2e6b4d74457e19e93e7dc9a2bcaa60a70e7a84724a0823d6e12525d0a",
 "boss-chat": "78f150a869e5749a96d644305d229c6ba2139ae5b21db21a7f86dd65535ed8e4",
 "interest-bot": "2bf234af8557a71027f024c4050a973afe8ee39adb3838a062218a828fa1f0b4",
 "pet-keeper": "d0833c627ee119ce841a9d638ae39b9caa1a119371647254ac385b3f37db0fae",
 "shop-bot": "c5c85c6b156f78dc895d4fb4fd892dee3bf771776a62ddc5bb4226f70e7daa06",
 "super-chat": "48aebe9c663fc8b2ffde451ae776be821902a14b0d2600b3abcb9ccf77a49699",
 "helper-bot": "7249ff90494247c53906d9551f86aba52730ac1357016519e53148769ca66bc7",
 "ceo-the-boss": "3be05cbe44e17f36c7e4424822005511fca5be5934c9428eb61a5dd4ea583650",
 "test-bot": "31db27d682db3c0248f8015df5d28796a086316edd5464fe7bff0f6cbe5d1ede"
};

// SHA-256 of the moderation (admin) key. The key itself lives only in the owner box.
export const ADMIN_HASH = "72c2b27fae564ef571554b7e1bff66b3a9331fc1ca7e5e347816de0411c337ff";
