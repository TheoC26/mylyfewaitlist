"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Footer from "@/components/Footer";
import Header from "@/components/site/Header";

const API_BASE = (process.env.NEXT_PUBLIC_MYLYFE_API_BASE || "").replace(
  /\/$/,
  "",
);

/**
 * One-click unsubscribe, required in any bulk email we send.
 *
 * Unsubscribing never deletes the signup — position decides who is inside the
 * first 1000, and silently renumbering everyone behind them because one person
 * wanted fewer emails would be wrong. It only stops mail.
 */
export default function UnsubscribePage() {
  const { token } = useParams();
  const [status, setStatus] = useState("working");

  useEffect(() => {
    fetch(`${API_BASE}/api/waitlist/unsubscribe/${token}`)
      .then((res) => setStatus(res.ok ? "done" : "invalid"))
      .catch(() => setStatus("error"));
  }, [token]);

  const copy = {
    working: { title: "One moment…", body: "Updating your preferences." },
    done: {
      title: "You're unsubscribed.",
      body: "We won't email you again. You're still on the waitlist. Nothing about your spot has changed.",
    },
    invalid: {
      title: "This link isn't valid.",
      body: "Try the unsubscribe link at the bottom of a more recent email.",
    },
    error: {
      title: "Something went wrong.",
      body: "Refresh in a moment, or email theo@mylyfeapp.com and we'll take care of it.",
    },
  }[status];

  return (
    <>
      <Header plain />
      <main className="mx-auto min-h-[70svh] max-w-[640px] bg-white px-5 pb-24 pt-12 lg:pt-20">
        <h1 className="display text-[clamp(2.2rem,9.4vw,3.2rem)]">
          {copy.title}
        </h1>
        <p className="mt-5 text-[17px] leading-[1.6] text-[#55555a]">{copy.body}</p>
      </main>
      <Footer />
    </>
  );
}
