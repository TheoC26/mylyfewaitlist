import { ImageResponse } from "next/og";
import {
  circleHex,
  initials,
  inkHex,
  loadCircleLink,
  washHex,
} from "@/lib/circleLink";
import { cardPhoto } from "@/lib/cardPhoto";
import { NO_PHOTO_FILL, placeFaces } from "@/lib/faceLayout";

// The circle, drawn the way the app draws it.
const CIRCLE = 300;

// The card iMessage and WhatsApp show under the link.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A circle on MyLyfe";

export default async function Image({ params }) {
  const { code } = await params;
  const link = await loadCircleLink(code);
  const open = link && link.status !== "closed" ? link : null;
  const color = circleHex(open?.circle.color ?? "#4D88A0");
  const wash = washHex(color);
  const photo = await cardPhoto(open?.circle.photo_url, CIRCLE);
  const faces =
    open && !photo
      ? await Promise.all(
          placeFaces(open.circle.members, CIRCLE).map(async (face) => ({
            ...face,
            photo: await cardPhoto(face.person.profile_pic_url, face.size),
          })),
        )
      : [];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: wash,
        fontFamily: "sans-serif",
      }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          width={CIRCLE}
          height={CIRCLE}
          style={{ borderRadius: CIRCLE / 2, objectFit: "cover" }}
          alt=""
        />
      ) : (
        <div
          style={{
            width: CIRCLE,
            height: CIRCLE,
            borderRadius: CIRCLE / 2,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            backgroundColor: faces.length ? "#ffffff" : color,
            color: inkHex(color),
            fontSize: 110,
          }}
        >
          {faces.length === 0
            ? initials(open?.circle.name ?? "MyLyfe")
            : faces.map(({ person, photo: face, size: d, left, top }) =>
                face ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={person.id}
                    src={face}
                    width={d}
                    height={d}
                    alt=""
                    style={{
                      position: "absolute",
                      left,
                      top,
                      borderRadius: d / 2,
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div
                    key={person.id}
                    style={{
                      position: "absolute",
                      left,
                      top,
                      width: d,
                      height: d,
                      borderRadius: d / 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: NO_PHOTO_FILL,
                      color: "white",
                      fontSize: Math.round(d * 0.38),
                    }}
                  >
                    {initials(person.name)}
                  </div>
                ),
              )}
        </div>
      )}
      <div
        style={{ marginTop: 40, fontSize: 64, fontWeight: 700, color: "#000" }}
      >
        {open ? open.circle.name : "MyLyfe"}
      </div>
      <div style={{ marginTop: 12, fontSize: 32, color: "rgba(0,0,0,0.5)" }}>
        {open?.shared_by
          ? `${open.shared_by.name} invited you to join`
          : "Join on MyLyfe"}
      </div>
    </div>,
    size,
  );
}
