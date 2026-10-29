import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "فضاء العائلة — MySeha",
  robots: {
    index: false,
    follow: false,
  },
};

export default function FamilyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
