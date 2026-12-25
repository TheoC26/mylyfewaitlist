import { cutStyle } from "@/lib/moments";
import {
  CHATS,
  CIRCLES,
  FRIEND,
  NUDGES_LEFT,
  STREAK,
  TIME_LEFT,
  YOU,
} from "@/lib/phones";
import { Flame, Icon } from "@/components/site/icons";
import LoopVideo from "./LoopVideo";

/**
 * The app's screens, drawn in HTML so they stay sharp at any size and the
 * videos inside them play. The names and messages in them are in lib/phones.js.
 *
 * Everything is measured off the app running on an iPhone 17, 402 by 874
 * points. u() is one of those points: the phone is 420 wide with its frame, so
 * a phone scales as one piece. The app's liquid glass is drawn as white or
 * light gray over a blur.
 */
export const u = (n) => `calc(${n} * 100cqw / 420)`;
const text = (size, line, weight = 500) => ({
  fontSize: u(size),
  lineHeight: u(line),
  fontWeight: weight,
});
const box = (w, h = w) => ({ width: u(w), height: u(h) });

function Shell({ children, label, className = "" }) {
  return (
    <div role="img" aria-label={label} className={`phone ${className}`}>
      <div className="phone-screen" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-10" style={{ height: u(62) }}>
      <span
        className="absolute text-center"
        style={{
          left: u(34),
          top: u(21),
          width: u(80),
          fontFamily: "-apple-system, system-ui, sans-serif",
          ...text(17, 22, 600),
        }}
      >
        9:41
      </span>
      <span
        className="absolute rounded-full bg-black"
        style={{ left: u(138), top: u(14), ...box(126, 37) }}
      />
      <svg
        viewBox="0 0 79 13"
        className="absolute"
        style={{ left: u(289), top: u(26), ...box(79, 13) }}
      >
        <rect x="0" y="8" width="3.2" height="4.5" rx="1" />
        <rect x="5" y="5.6" width="3.2" height="6.9" rx="1" />
        <rect x="10" y="3" width="3.2" height="9.5" rx="1" />
        <rect x="15" y="0.4" width="3.2" height="12.1" rx="1" />
        <path d="M33.7 2.6c2.4 0 4.6.95 6.2 2.5.13.12.33.12.45 0l1.2-1.2a.34.34 0 0 0 0-.49 11.2 11.2 0 0 0-15.7 0 .34.34 0 0 0 0 .49l1.2 1.2c.12.12.32.12.45 0a8.9 8.9 0 0 1 6.2-2.5Zm0 3.95c1.3 0 2.57.49 3.53 1.36.13.12.33.12.46-.01l1.2-1.22a.35.35 0 0 0 0-.5 7.6 7.6 0 0 0-10.36 0 .35.35 0 0 0 0 .5l1.2 1.22c.12.13.32.13.45.01a5.2 5.2 0 0 1 3.52-1.36Zm2.35 2.67a.33.33 0 0 1-.01.5l-2.1 2.1a.34.34 0 0 1-.48 0l-2.1-2.1a.33.33 0 0 1 0-.5 3.6 3.6 0 0 1 4.69 0Z" />
        <rect x="51.5" y="0.5" width="23.5" height="12" rx="3.8" fill="none" stroke="currentColor" opacity="0.38" />
        <path d="M76.4 4.4v4.2a2.3 2.3 0 0 0 0-4.2Z" opacity="0.42" />
        <rect x="53.1" y="2.1" width="20.3" height="8.8" rx="2.4" />
      </svg>
    </div>
  );
}

const TABS = [
  ["feed", 14.5, 82, 24],
  ["camera", 111, 180, 26],
  ["message", 305.5, 82, 24],
];

function TabBar({ on }) {
  return (
    <div className="absolute inset-x-0 bottom-0 text-white" style={{ height: u(74) }}>
      {TABS.map(([name, left, w, size]) => (
        <span
          key={name}
          className={`absolute flex items-center justify-center ${on === name ? "bg-white text-black" : ""}`}
          style={{ left: u(left), top: u(8), ...box(w, 42), borderRadius: u(14) }}
        >
          <Icon name={name} strokeWidth={2.25} style={box(size)} />
        </span>
      ))}
    </div>
  );
}

/** A page: white, over the black tab bar, with the app's rounded corners. */
function Page({ children, className = "bg-white", top = 0 }) {
  return (
    <div
      className={`absolute inset-x-0 overflow-hidden ${className}`}
      style={{
        top: u(top),
        height: u(800 - top),
        borderRadius: top ? u(25) : `0 0 ${u(25)} ${u(25)}`,
      }}
    >
      {children}
    </div>
  );
}

function Face({ face, size, className = "", style }) {
  return (
    <span
      className={`block shrink-0 rounded-full bg-[#e5e5e5] ${className}`}
      style={{ ...box(size), ...cutStyle(face), ...style }}
    />
  );
}

/** Your photo, the nudge counter and Friends, in the same spot on every page. */
function TopBar({ title, camera = false, plus = false }) {
  const pill = camera ? "phone-glass" : "bg-[#f2f2f4]";
  return (
    <div className="absolute inset-x-0 z-10 flex items-center" style={{ top: u(63), height: u(48), padding: `0 ${u(7)}` }}>
      <Face face={YOU.face} size={48} />
      {plus && (
        <span
          className="flex items-center justify-center rounded-full bg-[#f2f2f4]"
          style={{ ...box(34), marginLeft: u(10) }}
        >
          <Icon name="plus" strokeWidth={2.5} style={box(17)} />
        </span>
      )}
      {title && (
        <span
          className="absolute inset-x-0 text-center tracking-[-0.018em]"
          style={text(17, 24, 600)}
        >
          {title}
        </span>
      )}
      <span className="ml-auto flex" style={{ gap: u(7) }}>
        <span
          className={`flex items-center rounded-full ${pill}`}
          style={{ height: u(42), padding: `0 ${u(12.25)}`, gap: u(5.25), ...text(15.75, 22, 600) }}
        >
          {NUDGES_LEFT}
          <Icon name="nudge" strokeWidth={2.25} style={box(19)} />
        </span>
        <span
          className={`flex items-center rounded-full ${pill}`}
          style={{ height: u(42), padding: `0 ${u(12)}`, gap: u(7), ...text(15.75, 22, 600) }}
        >
          <Icon name="users" strokeWidth={2.5} style={box(18)} />
          {camera && "Friends"}
        </span>
      </span>
    </div>
  );
}

/** Emoji, where each bubble rests in the corner of the video. */
const BUBBLES = [
  ["❤️", 16, 12, 232, 65],
  ["👏", 45, 56, 236, 109],
  ["😭", 74, 12, 240, 65],
];

/**
 * One clip in the feed. On a friend's, reactions fly up out of the row under
 * the video. On your own they arrive by themselves.
 */
export function FeedPhone({ src, poster, clip, className }) {
  const { name, face, when, circle, replyTo } = clip;
  return (
    <Shell className={className} label="The feed in MyLyfe, playing a video">
      <Page>
        <StatusBar />
        <TopBar title="MyLyfe" />
        <div className="absolute inset-x-0" style={{ top: u(127), height: u(613) }}>
          <LoopVideo
            src={src}
            poster={poster}
            eager
            className="absolute inset-0 rounded-[calc(16*100cqw/420)] bg-[#1a1a1a]"
          />
          <div
            className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/45 to-transparent"
            style={{ height: u(100), borderRadius: `${u(16)} ${u(16)} 0 0` }}
          />
          <div
            className="absolute inset-x-0 flex items-center text-white"
            style={{ top: u(10), padding: `0 ${u(8)} 0 ${u(10)}` }}
          >
            <Face face={face} size={28} />
            <span className="min-w-0 flex-1" style={{ marginLeft: u(8) }}>
              <span className="block" style={text(13, 17, 600)}>{name}</span>
              <span className="flex items-center text-white/85" style={text(11, 15)}>
                {when}
                {circle && (
                  <>
                    <span className="text-white/60" style={{ margin: `0 ${u(4)}` }}>·</span>
                    <span
                      className="rounded-full"
                      style={{ ...box(6), marginRight: u(3), backgroundColor: circle.color }}
                    />
                    {circle.name}
                  </>
                )}
              </span>
            </span>
            {!circle && (
              <span className="flex items-center justify-center" style={box(30)}>
                <Icon name="dots" strokeWidth={2.25} style={box(22)} />
              </span>
            )}
          </div>
          <span
            className="phone-glass-gray absolute flex items-center justify-center rounded-full text-white"
            style={{ right: u(10), bottom: u(10), ...box(34) }}
          >
            <Icon name="volume" strokeWidth={2.25} style={box(16)} />
          </span>
        </div>

        <div
          className="absolute flex items-center"
          style={{ top: u(750), left: u(10), right: u(10), height: u(40) }}
        >
          <span
            className="flex h-full min-w-0 flex-1 items-center justify-between rounded-full bg-[#ededee]"
            style={{ padding: `0 ${u(5)} 0 ${u(14)}` }}
          >
            <span className="truncate text-[#8a8a8f]" style={text(14, 20, 400)}>
              Reply to {replyTo}…
            </span>
            <span
              className="flex shrink-0 items-center justify-center rounded-full bg-[#1c1c1e] text-white"
              style={box(30)}
            >
              <Icon name="up" strokeWidth={2.75} style={box(20)} />
            </span>
          </span>
          <span className="flex" style={{ marginLeft: u(4) }}>
            {BUBBLES.map(([emoji], i) => (
              <span
                key={emoji}
                className={`flex items-center justify-center ${circle ? "" : "tapped"}`}
                style={{ ...box(33, 40), fontSize: u(23), lineHeight: 1, "--n": i }}
              >
                {emoji}
              </span>
            ))}
          </span>
          <span
            className="flex shrink-0 items-center justify-center rounded-full bg-[#ededee]"
            style={{ ...box(36), marginLeft: u(2) }}
          >
            <Icon name="smile" style={box(19)} />
          </span>
        </div>

        {BUBBLES.map(([emoji, left, up, fromX, fromY], i) => (
          <span
            key={emoji}
            className="bubble absolute"
            style={{
              left: u(left),
              top: u(740 - up - 46),
              ...box(46),
              "--n": i,
              "--from-x": circle ? "0px" : u(fromX),
              "--from-y": circle ? u(14) : u(fromY),
            }}
          >
            <span
              className="bob flex h-full w-full items-center justify-center rounded-full bg-white/90"
              style={{ fontSize: u(24), lineHeight: 1, "--n": i }}
            >
              {emoji}
            </span>
          </span>
        ))}
      </Page>
      <TabBar on="feed" />
    </Shell>
  );
}

/** Where the members' photos sit inside a circle: center and width, by count. */
const SLOTS = {
  2: [[0.396, 0.396, 0.541], [0.718, 0.718, 0.312]],
  3: [[0.355, 0.392, 0.486], [0.751, 0.289, 0.274], [0.662, 0.693, 0.316]],
  4: [[0.35, 0.367, 0.456], [0.737, 0.279, 0.281], [0.681, 0.625, 0.325], [0.378, 0.742, 0.239]],
  5: [[0.393, 0.375, 0.428], [0.758, 0.29, 0.264], [0.704, 0.619, 0.306], [0.416, 0.729, 0.224], [0.18, 0.606, 0.141]],
};
const SMALL_SLOTS = [[0.38, 0.38, 0.61], [0.64, 0.64, 0.55]];

function CircleFace({ circle, size, className = "" }) {
  if (circle.photo) return <Face face={circle.photo} size={size} className={className} />;
  const slots = size < 40 ? SMALL_SLOTS : SLOTS[circle.faces.length];
  return (
    <span
      className={`relative block shrink-0 rounded-full ${className}`}
      style={{
        ...box(size),
        backgroundColor: `color-mix(in srgb, ${circle.color} 13%, white)`,
      }}
    >
      {slots.map(([x, y, d], i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${(x - d / 2) * 100}%`,
            top: `${(y - d / 2) * 100}%`,
            width: `${d * 100}%`,
            height: `${d * 100}%`,
            ...cutStyle(circle.faces[i]),
          }}
        />
      ))}
    </span>
  );
}

/** The last few videos, as a hand of cards: tilt, across, down, size, shade. */
const STACK = [
  [7, 8, 1, 0.88, 0.24, [320, 960, 320]],
  [-11, -7, 0, 0.93, 0.14, [0, 660, 300]],
  [0, 0, 0, 1, 0, [360, 580, 280]],
];

/**
 * The camera: pick who it's for, film, and it lands on the stack. The record
 * button grows and fills while a ring runs round it, and what you can't use
 * mid-clip gets out of the way.
 */
export function CameraPhone({ src, poster, className }) {
  const chip = "flex items-center justify-center rounded-full bg-[#ececee] text-[#1c1c1e]";
  const [first, second, third] = CIRCLES;
  return (
    <Shell className={className} label="The camera in MyLyfe, filming dinner with friends">
      <div className="absolute inset-x-0 top-0 bg-white" style={{ height: u(106) }} />
      <StatusBar />
      <TopBar camera />
      <Page top={56} className="bg-black text-white">
        <LoopVideo src={src} poster={poster} className="absolute inset-0" />

        <div className="absolute flex flex-col items-center" style={{ left: u(4), top: u(60), gap: u(3.5) }}>
          <span
            className="flex items-center rounded-full bg-black"
            style={{ height: u(25), padding: `0 ${u(8.75)}`, gap: u(3.5), ...text(12.25, 18, 600) }}
          >
            {TIME_LEFT}
            <Icon name="clock" strokeWidth={3} style={box(14)} />
          </span>
          <span
            className="flex items-center rounded-full bg-[#f97316]"
            style={{ height: u(25), padding: `0 ${u(8.75)}`, gap: u(3.5), ...text(12.25, 18, 600) }}
          >
            {STREAK}
            <Flame style={box(14)} />
          </span>
        </div>

        <div className="absolute flex flex-col items-center" style={{ right: u(13), top: u(67), gap: u(6), width: u(34) }}>
          {["flip", "flashOff", "dual"].map((name) => (
            <span
              key={name}
              className={`flex items-center justify-center ${name === "dual" ? "off-air" : ""}`}
              style={box(34)}
            >
              <Icon name={name} style={box(24)} />
            </span>
          ))}
          <div className="off-air flex flex-col items-center" style={{ marginTop: u(9), gap: u(6) }}>
            <span className={`${chip} opacity-30`} style={box(32)}>
              <Icon name="users" strokeWidth={2.5} style={box(18)} />
            </span>
            <span className="relative">
              <CircleFace circle={first} size={32} />
              <span
                className="tag absolute flex items-center whitespace-nowrap"
                style={{
                  right: u(42),
                  top: u(3),
                  height: u(26),
                  padding: `0 ${u(10)}`,
                  borderRadius: u(9),
                  backgroundColor: first.color,
                  color: first.ink,
                  ...text(13, 18, 600),
                }}
              >
                {first.name}
              </span>
            </span>
            <CircleFace circle={second} size={32} className="opacity-30" />
            <CircleFace circle={third} size={32} className="opacity-30" />
            <span className={chip} style={box(32)}>
              <Icon name="plus" strokeWidth={2.5} style={box(17)} />
            </span>
          </div>
        </div>

        <div
          className="off-air absolute left-1/2 flex -translate-x-1/2 rounded-full bg-black/50"
          style={{ bottom: u(137.5), padding: u(3.5) }}
        >
          {["0.5x", "1x", "2x"].map((zoom) => (
            <span
              key={zoom}
              className={`flex items-center justify-center rounded-full ${zoom === "1x" ? "bg-white/25 text-[#facc15]" : ""}`}
              style={{ ...box(49, 28), ...text(12.25, 18, 600) }}
            >
              {zoom}
            </span>
          ))}
        </div>

        <div
          className="off-air absolute flex items-center justify-center"
          style={{ left: 0, bottom: u(40), ...box(177, 80) }}
        >
          <span className="stack relative" style={box(33, 50)}>
            {STACK.map(([turn, x, y, size, shade, face]) => (
              <span
                key={turn}
                className="absolute inset-0 bg-white"
                style={{
                  padding: u(1.5),
                  borderRadius: u(7),
                  transform: `translate(${u(x)}, ${u(y)}) rotate(${turn}deg) scale(${size})`,
                }}
              >
                <span
                  className="relative block h-full w-full overflow-hidden bg-cover"
                  style={{ borderRadius: u(5.5) }}
                >
                  <span
                    className="absolute left-1/2 top-0 aspect-square h-full -translate-x-1/2"
                    style={cutStyle(face)}
                  />
                  <span className="absolute inset-0 bg-black" style={{ opacity: shade }} />
                </span>
              </span>
            ))}
          </span>
        </div>

        <span
          className="shutter absolute left-1/2 rounded-full bg-white"
          style={{ bottom: u(40), marginLeft: u(-40), ...box(80) }}
        >
          <span
            className="shutter-ready absolute rounded-full bg-black"
            style={{ inset: u(5) }}
          />
          <svg viewBox="0 0 80 80" className="on-air absolute inset-0 h-full w-full -rotate-90">
            <circle
              cx="40"
              cy="40"
              r="37"
              pathLength="100"
              fill="none"
              stroke="#000"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="100"
              className="shutter-ring"
            />
          </svg>
        </span>
        <span
          className="on-air absolute flex items-center justify-center rounded-full bg-[#fca5a5] text-[#991b1b]"
          style={{ right: u(68), bottom: u(59), ...box(42) }}
        >
          <Icon name="trash" style={box(22)} />
        </span>
        <span
          className="tag absolute inset-x-0 text-center"
          style={{ bottom: u(12), ...text(13, 18, 600) }}
        >
          {first.name}
        </span>
      </Page>
      <TabBar on="camera" />
    </Shell>
  );
}

/** Circles along the top, friends under them, and a hand to nudge each one. */
export function MessagesPhone({ className }) {
  return (
    <Shell className={className} label="Messages in MyLyfe, with circles, friends and nudges">
      <Page>
        <StatusBar />
        <TopBar title="Messages" plus />
        <div
          className="absolute inset-x-0 grid grid-cols-3"
          style={{ top: u(121), padding: `0 ${u(14)}` }}
        >
          {CIRCLES.map((circle) => (
            <span key={circle.name} className="flex flex-col items-center" style={{ height: u(130) }}>
              <CircleFace circle={circle} size={93} />
              <span className="text-[#6b6b70]" style={{ marginTop: u(6), ...text(13, 17, 400) }}>
                {circle.name}
              </span>
            </span>
          ))}
        </div>
        <div className="absolute inset-x-0" style={{ top: u(385) }}>
          {CHATS.map((chat, i) => (
            <div
              key={chat.name}
              className="relative flex items-center"
              style={{ height: u(64), padding: `0 ${u(14)}` }}
            >
              {chat.unread && (
                <span className="absolute rounded-full bg-black" style={{ left: u(4), ...box(6) }} />
              )}
              <span
                className={`shrink-0 rounded-full ${chat.ring ? "border-black" : "border-transparent"}`}
                style={{ ...box(50), borderWidth: u(2), padding: u(1.5) }}
              >
                <span className="block h-full w-full rounded-full" style={cutStyle(chat.face)} />
              </span>
              <span className="min-w-0 flex-1" style={{ margin: `0 ${u(7)} 0 ${u(12)}` }}>
                <span className="block truncate" style={text(14, 19, chat.unread ? 600 : 500)}>
                  {chat.name}
                </span>
                <span
                  className={`block truncate ${chat.unread ? "" : "text-[#6b6b70]"}`}
                  style={{ marginTop: u(1), ...text(12, 17, chat.unread ? 500 : 400) }}
                >
                  {chat.line}
                </span>
              </span>
              <span className="flex" style={{ gap: u(4), marginRight: u(7) }}>
                {chat.circles.map((color) => (
                  <span key={color} className="rounded-full" style={{ ...box(12), backgroundColor: color }} />
                ))}
              </span>
              <span className="flex items-center justify-center" style={{ ...box(26, 30), marginRight: u(2) }}>
                <Icon
                  name="nudge"
                  strokeWidth={2.25}
                  className={i === 0 ? "poke" : ""}
                  style={box(18)}
                />
              </span>
              <span className="text-right text-[#6b6b70]" style={{ minWidth: u(24), ...text(12, 17, 400) }}>
                {chat.when}
              </span>
            </div>
          ))}
        </div>
      </Page>
      <TabBar on="message" />
    </Shell>
  );
}

/** The trees' own sizes in pixels. The app draws them all at one scale. */
const TREE_SIZES = [
  [126, 98], [151, 159], [185, 203], [210, 227], [228, 248],
  [259, 270], [268, 282], [306, 302], [342, 331],
];
const TREE_SCALE = 0.345;

/** Sets how far a friend's phone has grown, from 0 to 8. */
export function growFriend(phone, stage) {
  const tree = phone.querySelector("[data-tree]");
  const [w, h] = TREE_SIZES[stage];
  tree.src = `/moments/tree-${stage + 1}.png`;
  tree.style.width = u(w * TREE_SCALE);
  tree.style.height = u(h * TREE_SCALE);
  phone.querySelectorAll("[data-together]").forEach((el, i) => {
    el.textContent = Math.round((FRIEND.together[i][0] * stage) / 8);
  });
  return tree;
}

function Section({ title, detail, top }) {
  return (
    <div
      className="absolute inset-x-0 flex items-baseline justify-between"
      style={{ top: u(top), padding: `0 ${u(16)}` }}
    >
      <span className="tracking-[-0.018em]" style={text(17, 24, 600)}>{title}</span>
      {detail && <span className="text-black/40" style={text(12, 17, 400)}>{detail}</span>}
    </div>
  );
}

/** A friend's page. The tree grows, and the numbers with it, as you scroll. */
export function FriendPhone({ phoneRef, className }) {
  const together = FRIEND.together.map(([value, label]) => (
    <span key={label} className="block text-center">
      <span data-together="" className="block" style={text(22, 28, 600)}>{value}</span>
      <span className="block text-black/45" style={text(12, 16, 400)}>{label}</span>
    </span>
  ));
  const circles = CIRCLES.filter((c) => FRIEND.circles.includes(c.name));
  const [w, h] = TREE_SIZES[8];
  return (
    <Shell className={className} label="A friendship in MyLyfe, shown as a tree that grows">
      <div className="absolute inset-0 bg-[#ccc]" />
      <StatusBar />
      <div
        ref={phoneRef}
        className="absolute inset-x-0 bottom-0 bg-white"
        style={{ top: u(62), borderRadius: `${u(36)} ${u(36)} 0 0` }}
      >
        <span className="absolute" style={{ left: u(14), top: u(14) }}>
          <Icon name="settings" style={box(32)} />
        </span>
        <span className="absolute" style={{ right: u(14), top: u(14) }}>
          <Icon name="close" style={box(32)} />
        </span>

        <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: u(56) }}>
          <Face
            face={FRIEND.face}
            size={152}
            className="border-[#e5e7eb]"
            style={{ borderWidth: u(2), backgroundOrigin: "border-box" }}
          />
          <span style={{ marginTop: u(13), ...text(21, 28, 600) }}>{FRIEND.name}</span>
          <span className="text-[#818181]" style={{ marginTop: u(-4), ...text(12.25, 17, 600) }}>
            {FRIEND.username}
          </span>
          <span className="flex" style={{ marginTop: u(12), gap: u(35) }}>
            {[
              [FRIEND.friends, "Friends"],
              [FRIEND.streak, "Streak"],
              [FRIEND.best, "Best"],
            ].map(([value, label]) => (
              <span key={label} className="flex flex-col items-center">
                <span className="flex items-center" style={{ gap: u(3.5), ...text(21, 28, 400) }}>
                  {label === "Streak" && <Flame className="text-[#f97316]" style={box(20)} />}
                  {value}
                </span>
                <span className="flex items-center text-[#818181]" style={{ gap: u(2), ...text(10.5, 14, 600) }}>
                  {label}
                  {label === "Best" && <Flame style={box(10)} />}
                </span>
              </span>
            ))}
          </span>
        </div>

        <div
          className="absolute flex items-center justify-center border border-[#c4c4c4] bg-[linear-gradient(100deg,#dcdcdc,#f1f1f1_45%,#ebebeb)]"
          style={{ left: u(17.5), right: u(17.5), top: u(342), height: u(58), borderRadius: u(21), gap: u(10.5), ...text(14, 20, 600) }}
        >
          <Icon name="chat" strokeWidth={3} style={box(18)} />
          Message
        </div>

        <Section title="Your Lyfe together" detail={FRIEND.since} top={431} />
        <div
          className="absolute flex items-center overflow-hidden bg-[#f4f4f6]"
          style={{ left: u(16), right: u(16), top: u(461), height: u(149), borderRadius: u(20), paddingTop: u(14) }}
        >
          <span
            className="absolute inset-x-0 text-center text-black/40"
            style={{ top: u(9), ...text(12, 17, 400) }}
          >
            Last 30 days
          </span>
          <span className="flex flex-1 flex-col" style={{ gap: u(12) }}>{together.slice(0, 2)}</span>
          <span style={{ width: u(124) }} />
          <span className="flex flex-1 flex-col" style={{ gap: u(12) }}>{together.slice(2)}</span>
          <span className="absolute inset-x-0 bottom-0 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              data-tree=""
              src="/moments/tree-9.png"
              alt=""
              className="origin-bottom"
              style={box(w * TREE_SCALE, h * TREE_SCALE)}
            />
          </span>
        </div>

        <Section title="Circles together" top={638} />
        <div className="absolute flex" style={{ left: u(16), top: u(668), gap: u(10) }}>
          {circles.map((circle) => (
            <span key={circle.name} className="flex flex-col items-center" style={{ width: u(84) }}>
              <CircleFace circle={circle} size={72} />
              <span className="text-black/60" style={{ marginTop: u(6), ...text(12, 17, 400) }}>
                {circle.name}
              </span>
            </span>
          ))}
        </div>
      </div>
    </Shell>
  );
}
