import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { disconnectGoogle } from "@/lib/integrations/google";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.globalRole !== "admin") {
    return NextResponse.redirect(new URL("/login", request.url), 303);
  }
  await disconnectGoogle(user.id);
  return NextResponse.redirect(new URL("/hq/calendar?disconnected=1", request.url), 303);
}
