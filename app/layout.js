import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata = {
  metadataBase: new URL("https://mylyfeapp.com"),
  title: "MyLyfe: your life, a few seconds at a time",
  description:
    "A video diary you share with your closest friends. Film the small moments, and get them back as a montage every month. Free on iPhone.",
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${poppins.variable} antialiased`}>{children}</body>
    </html>
  );
}
