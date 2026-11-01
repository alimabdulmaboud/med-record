import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور — بصحة",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
