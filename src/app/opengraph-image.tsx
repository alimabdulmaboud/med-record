import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "سجلي الطبي — MySeha";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "linear-gradient(135deg, #042f2e 0%, #0f172a 100%)",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontFamily: "sans-serif",
          padding: "60px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "96px",
            height: "96px",
            borderRadius: "24px",
            background: "#0d9488",
            fontSize: "48px",
            fontWeight: "bold",
            color: "white",
            marginBottom: "32px",
            boxShadow: "0 10px 25px rgba(13, 148, 136, 0.4)",
          }}
        >
          M
        </div>
        <div
          style={{
            fontSize: "56px",
            fontWeight: "900",
            marginBottom: "16px",
            letterSpacing: "-1px",
          }}
        >
          سجلي الطبي — MySeha
        </div>
        <div
          style={{
            fontSize: "26px",
            color: "#99f6e4",
            maxWidth: "800px",
            lineHeight: 1.4,
          }}
        >
          السجل الطبي الموحد للأسرة وإدارة العيادات التخصصية
        </div>
        <div
          style={{
            marginTop: "40px",
            fontSize: "18px",
            color: "#94a3b8",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          myseha.cc
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
