import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GiftLoop — Christmas gift exchange, without the group-chat chaos",
  description:
    "Create a gift-exchange group, share one link, match anonymously, ask secret questions, and get AI gift ideas that respect the budget.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
