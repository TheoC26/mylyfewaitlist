import { headers } from "next/headers";
import { after } from "next/server";
import CircleJoinActions from "@/components/CircleJoinActions";
import {
  circleHex,
  initials,
  inkHex,
  loadCircleLink,
  namesLine,
  washHex,
} from "@/lib/circleLink";
import { NO_PHOTO_FILL, placeFaces } from "@/lib/faceLayout";
import { recordLinkView } from "@/lib/linkAnalytics";

// Goes through /download so Instagram's in-app browser gets its way out.
const GET_APP = "/download";

/** "ios", "mac" (maybe an iPad on the desktop site), or "other". */
function platformOf(ua) {
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Macintosh/i.test(ua)) return "mac";
  return "other";
}

export async function generateMetadata({ params }) {
  const { code } = await params;
  const link = await loadCircleLink(code);
  // Invite links are private to whoever got one.
  const robots = { index: false, follow: false };
  if (!link || link.status === "closed") return { title: "MyLyfe", robots };

  const who = link.shared_by?.name;
  const people = namesLine(link.circle.members, link.circle.member_count);
  const title = `Join ${link.circle.name} on MyLyfe`;
  const description = who
    ? `${who} invited you. ${people} are sharing videos here.`
    : `${people} are sharing videos here.`;
  return {
    // The preview image needs an absolute URL in the card.
    metadataBase: new URL("https://mylyfeapp.com"),
    title,
    description,
    robots,
    openGraph: { title, description, siteName: "MyLyfe" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CircleLinkPage({ params }) {
  const { code } = await params;
  const link = await loadCircleLink(code);
  const ua = (await headers()).get("user-agent") ?? "";

  // Counted after the response is sent, so the page never waits on it.
  after(() =>
    recordLinkView({
      code,
      ua,
      status: !link ? "error" : link.status === "closed" ? "closed" : link.status === "full" ? "full" : "live",
    }),
  );

  if (!link || link.status === "closed") {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-black">
          {link ? "This link doesn't work anymore" : "Couldn't load this link"}
        </h1>
        <p className="mt-3 text-[15px] leading-6 text-black/50">
          {link
            ? "Ask whoever sent it for a new one."
            : "Try again in a minute."}
        </p>
        <a
          href={GET_APP}
          className="mt-8 flex h-[52px] w-full items-center justify-center rounded-2xl bg-[#f4f4f6] text-[16px] font-semibold text-black"
        >
          Get MyLyfe
        </a>
      </Shell>
    );
  }

  const { circle, shared_by: sharer } = link;

  return (
    <Shell>
      <CircleFace
        name={circle.name}
        color={circle.color}
        photo={circle.photo_url}
        members={circle.members}
      />

      <p className="mt-6 text-[15px] text-black/50">
        {sharer ? (
          <>
            <span className="font-semibold text-black">{sharer.name}</span>{" "}
            invited you to
          </>
        ) : (
          "You're invited to"
        )}
      </p>
      <h1 className="mt-1 text-[28px] font-semibold leading-tight text-black">
        {circle.name}
      </h1>
      <p className="mt-2 text-[15px] leading-6 text-black/50">
        {namesLine(circle.members, circle.member_count)}
      </p>

      {link.status === "full" ? (
        <p className="mt-8 rounded-2xl bg-[#f4f4f6] px-5 py-4 text-[15px] leading-6 text-black/60">
          This circle is full right now.
        </p>
      ) : (
        <CircleJoinActions
          code={code}
          circleName={circle.name}
          color={circleHex(circle.color)}
          ink={inkHex(circle.color)}
          platform={platformOf(ua)}
        />
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-6 py-16">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        {children}
      </div>
    </main>
  );
}

/**
 * The circle's photo, or its members' faces packed on a wash of its color
 * the way the app draws them, or its first letter when nobody's there yet.
 */
function CircleFace({ name, color, photo, members }) {
  const size = 128;
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  const faces = placeFaces(members, size);
  if (faces.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-full text-[46px] font-medium"
        style={{
          width: size,
          height: size,
          backgroundColor: circleHex(color),
          color: inkHex(color),
        }}
      >
        {initials(name)}
      </div>
    );
  }
  return (
    <div
      className="relative overflow-hidden rounded-full"
      style={{ width: size, height: size, backgroundColor: washHex(color) }}
    >
      {faces.map(({ person, size: d, left, top }) => (
        <div
          key={person.id}
          className="absolute flex items-center justify-center overflow-hidden rounded-full font-medium text-white"
          style={{
            width: d,
            height: d,
            left,
            top,
            backgroundColor: NO_PHOTO_FILL,
            fontSize: Math.max(8, Math.round(d * 0.38)),
          }}
        >
          {person.profile_pic_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={person.profile_pic_url}
              alt={person.name}
              className="h-full w-full object-cover"
            />
          ) : (
            initials(person.name)
          )}
        </div>
      ))}
    </div>
  );
}
