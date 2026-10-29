import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور — MySeha",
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
