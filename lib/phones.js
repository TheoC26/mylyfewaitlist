/**
 * Everything written inside the phone mockups: names, messages, times and
 * numbers. All of it is made up, so change anything here and the phones follow.
 *
 * `face` is a square cut out of public/moments/moments.jpg: how far across,
 * how far down and how wide, in pixels. The sheet is 1280 by 1920.
 */
const FACES = {
  theo: [745, 1590, 165],
  maya: [20, 660, 200],
  sam: [420, 618, 140],
  dad: [822, 615, 145],
  jordan: [955, 1622, 140],
  noor: [1000, 1160, 160],
  chris: [640, 285, 115],
  priya: [60, 210, 125],
  leo: [1145, 1622, 135],
  ben: [865, 288, 95],
  mom: [640, 640, 90],
  ari: [152, 210, 110],
  zoe: [1070, 585, 150],
};

export const YOU = { face: FACES.theo };

/** The colors come from the app's circle gradient. */
export const CIRCLES = [
  { name: "Roommates", color: "#F79256", ink: "#452918", faces: [FACES.jordan, FACES.leo, FACES.sam] },
  { name: "Family", color: "#0AA1B6", ink: "#fff", faces: [FACES.dad, FACES.mom] },
  { name: "Home friends", color: "#7DCFB6", ink: "#233A33", faces: [FACES.noor, FACES.chris, FACES.priya, FACES.ari, FACES.ben] },
  { name: "Lake house", color: "#4D88A0", ink: "#fff", photo: [640, 1080, 320] },
  { name: "Run club", color: "#E76F51", ink: "#fff", faces: [FACES.sam, FACES.zoe, FACES.ari, FACES.chris] },
];
const [ROOMMATES, FAMILY, HOME, LAKE, RUN] = CIRCLES.map((c) => c.color);

/** The phone at the top of the page. It's your own clip, sent to a circle. */
export const HERO_CLIP = {
  name: "theo",
  face: FACES.theo,
  when: "Just now",
  circle: { name: "Roommates", color: ROOMMATES },
  replyTo: "Roommates",
};

/** The second phone in the row: a friend's clip. */
export const FRIEND_CLIP = {
  name: "maya",
  face: FACES.maya,
  when: "2 hours ago",
  replyTo: "maya",
};

export const NUDGES_LEFT = 3;
export const STREAK = 24;
export const TIME_LEFT = "2d";

/** The Messages list, top to bottom. `ring` is a video you haven't seen. */
export const CHATS = [
  { name: "Maya", line: "New moment", when: "2h", face: FACES.maya, circles: [HOME, LAKE], ring: true },
  { name: "Sam", line: "that sunset though", when: "3h", face: FACES.sam, circles: [ROOMMATES, RUN], unread: true },
  { name: "Dad", line: "You nudged them", when: "4h", face: FACES.dad, circles: [FAMILY] },
  { name: "Jordan", line: "Posted 9 hours ago", when: "9h", face: FACES.jordan, circles: [ROOMMATES], ring: true },
  { name: "Noor", line: "ok that was so funny", when: "14h", face: FACES.noor, circles: [HOME] },
  { name: "Chris", line: "Nudged you", when: "22h", face: FACES.chris, circles: [HOME, RUN] },
  { name: "Priya", line: "Posted yesterday", when: "1d", face: FACES.priya, circles: [HOME] },
];

/** The last phone. The four `together` numbers count up as the tree grows. */
export const FRIEND = {
  name: "Maya",
  username: "maya",
  face: [0, 640, 320],
  friends: 38,
  streak: 12,
  best: 41,
  since: "Friends since Mar 9, 2026",
  together: [
    [14, "nudges sent"],
    [31, "videos shared"],
    [248, "messages"],
    [12, "days in a row"],
  ],
  circles: ["Home friends", "Lake house"],
};
