import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { StoreProvider } from "@/components/StoreProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "SR Tiny Crafts | Little Hands, Big Creativity!",
  description:
    "Shop DIY toys, kids' painting kits, creative activity products, birthday return gifts & customised school hampers in Mokila, Hyderabad. 200+ happy orders completed!",
  keywords: [
    "SR Tiny Crafts",
    "DIY painting kits for kids",
    "return gifts Hyderabad",
    "Mokila kids crafts",
    "customised birthday return gifts",
    "screen-free kids activities",
  ],
  openGraph: {
    title: "SR Tiny Crafts — Little Hands, Big Creativity!",
    description:
      "Playful DIY painting kits, return gifts & customised creative packs for kids. 1-hour local delivery in Mokila, Hyderabad.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito+Sans:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased">
        <StoreProvider>
          <CartProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CartDrawer />
          </CartProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
