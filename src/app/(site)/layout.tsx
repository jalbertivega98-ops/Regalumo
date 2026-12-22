import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileCta } from "@/components/MobileCta";
import { Snowfall } from "@/components/christmas/Snowfall";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Snowfall />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <MobileCta />
    </>
  );
}
