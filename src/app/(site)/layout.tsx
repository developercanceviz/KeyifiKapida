import { SiteChrome } from "@/components/layout/SiteChrome";

// Content is managed in the admin panel; pages refresh on every admin save
// (revalidatePath) and at most every 5 minutes otherwise.
export const revalidate = 300;

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
