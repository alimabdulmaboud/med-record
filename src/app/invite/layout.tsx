import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "قبول الدعوة — MySeha",
  robots: {
    index: false,
    follow: false,
  },
};

export default function InviteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
