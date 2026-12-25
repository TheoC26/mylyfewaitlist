import Finale from "@/components/landing/Finale";
import Friends from "@/components/landing/Friends";
import Hero from "@/components/landing/Hero";
import Montage from "@/components/landing/Montage";
import Month from "@/components/landing/Month";
import RealClips from "@/components/landing/RealClips";
import Stage from "@/components/landing/Stage";
import Story from "@/components/landing/Story";
import Footer from "@/components/Footer";
import Header from "@/components/site/Header";
import { fetchAppRating } from "@/lib/appStore";
import { fetchWallVideos, pickWallClips } from "@/lib/wall";

/** Rebuilt every five minutes, so an approved or removed clip shows up soon. */
export const revalidate = 300;

/** Safari on iPhone shows its own App Store banner, or Open if it's installed. */
export const metadata = { itunes: { appId: "6758522939" } };

export default async function Home() {
  const [videos, rating] = await Promise.all([
    fetchWallVideos(60),
    fetchAppRating(),
  ]);

  return (
    <>
      <Header cta="hero-cta" />
      <main className="bg-white">
        <Stage>
          <Hero rating={rating} />
          <Story />
          <Month />
          <Montage />
        </Stage>
        <Friends />
        <RealClips videos={pickWallClips(videos)} rating={rating} />
        <Finale />
      </main>
      <Footer />
    </>
  );
}
