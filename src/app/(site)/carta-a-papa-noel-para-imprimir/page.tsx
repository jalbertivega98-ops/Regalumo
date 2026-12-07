import { FreeLetterLanding, freeLetterMetadata } from "@/components/letter/FreeLetterLanding";

export const revalidate = 300;
export const metadata = freeLetterMetadata("noel");

export default function Page() {
  return <FreeLetterLanding world="noel" />;
}
