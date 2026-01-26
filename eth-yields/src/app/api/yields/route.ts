import { getYields } from "@/lib/yields";

export async function GET() {
  const data = await getYields();

  return Response.json(data, {
    headers: {
      // Changed from 60s to 600s (10 minutes)
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
    },
  });
}