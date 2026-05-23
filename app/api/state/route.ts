import { NextResponse } from "next/server";
import { readState, writeState, type DashboardState } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const state = await readState();
    return NextResponse.json(state);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<DashboardState>;
    const current = await readState();
    const next = await writeState({
      todos: body.todos ?? current.todos,
      builds: body.builds ?? current.builds,
      logs: body.logs ?? current.logs,
      updatedAt: current.updatedAt,
    });
    return NextResponse.json(next);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
