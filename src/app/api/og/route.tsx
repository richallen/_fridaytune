import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getEditions } from "@/lib/editions";

export const dynamic = "force-dynamic";

const COBALT = "#26408f";
const CREAM = "#f3efe7";
const OCHRE = "#d69432";

export async function GET(req: NextRequest) {
  const sel = req.nextUrl.searchParams.get("e");
  const editions = await getEditions();
  const e =
    editions.find((x) => String(x.issue) === sel || x.id === sel) ??
    editions[0];
  if (!e) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          background: COBALT,
          color: CREAM,
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: OCHRE,
          }}
        >
          <span>{e.catalogue}</span>
          <span style={{ color: CREAM, opacity: 0.7 }}>{e.dateLabel}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              marginTop: 16,
              borderTop: `2px solid ${CREAM}`,
              opacity: 0.35,
            }}
          />
          <div
            style={{
              display: "flex",
              marginTop: 6,
              borderTop: `2px solid ${CREAM}`,
              opacity: 0.35,
            }}
          />
        </div>

        {/* body */}
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            gap: 56,
            marginTop: 40,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                fontSize: 19,
                letterSpacing: 5,
                textTransform: "uppercase",
                opacity: 0.7,
              }}
            >
              Friday Tune — Curation
            </div>
            <div
              style={{
                marginTop: 28,
                fontSize: e.title.length > 24 ? 64 : 84,
                fontWeight: 800,
                lineHeight: 1.02,
                textTransform: "uppercase",
                letterSpacing: -2,
              }}
            >
              {e.title}
            </div>
            <div
              style={{
                marginTop: 22,
                fontSize: 30,
                letterSpacing: 6,
                textTransform: "uppercase",
                color: OCHRE,
              }}
            >
              {`— ${e.artist} —`}
            </div>
          </div>
          {e.coverUrl && (
            <img
              src={e.coverUrl}
              alt={e.title}
              width={300}
              height={300}
              style={{
                borderRadius: 8,
                border: `10px solid ${CREAM}`,
                objectFit: "cover",
              }}
            />
          )}
        </div>

        {/* footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 19,
            letterSpacing: 5,
            textTransform: "uppercase",
            opacity: 0.75,
          }}
        >
          <span>A singles club · every Friday</span>
          <span>fridaytune.co</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
