import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "TicketApp" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>;
}
