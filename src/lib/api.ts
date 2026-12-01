import "server-only";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError, type ZodType, type output } from "zod";
import { currentOwner } from "./auth";
import { isSameOrigin } from "./origin";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function guardAdmin(request: Request) {
  const owner = await currentOwner();
  if (!owner) throw new ApiError(401, "Your session has ended. Please sign in again.");
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && !isSameOrigin(request)) throw new ApiError(403, "Please make this change from your ReviewLink dashboard.");
  return owner;
}

export function guardOrigin(request: Request) {
  if (!isSameOrigin(request)) throw new ApiError(403, "Please submit this form from ReviewLink.");
}

export async function parseJson<T extends ZodType>(request: Request, schema: T, maxBytes = 100_000): Promise<output<T>> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes) throw new ApiError(413, "That upload is a little too large.");
  if (!request.body) throw new ApiError(400, "Please send a valid request.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { await reader.cancel(); throw new ApiError(413, "That upload is a little too large."); }
    chunks.push(value);
  }
  const buffer = Buffer.concat(chunks);
  let body: unknown;
  try { body = JSON.parse(buffer.toString("utf8")); }
  catch { throw new ApiError(400, "We could not read that request. Please try again."); }
  return schema.parse(body);
}

export function validateLogo(value?: string | null) {
  if (!value) return;
  const [header, base64] = value.split(",");
  const bytes = Buffer.from(base64, "base64");
  const valid = (header === "data:image/png;base64" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (header === "data:image/jpeg;base64" && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    || (header === "data:image/webp;base64" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP");
  if (!valid || bytes.byteLength > 61_440) throw new ApiError(400, "Please upload a valid logo smaller than 60 KB after compression.");
}

export function apiError(error: unknown) {
  if (error instanceof ZodError) return NextResponse.json({ error: error.issues[0]?.message || "Check the form and try again.", fields: error.flatten().fieldErrors }, { status: 400 });
  if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return NextResponse.json({ error: "That link is already taken. Please choose a different slug.", fields: { slug: ["This link is already in use."] } }, { status: 409 });
    if (error.code === "P2025") return NextResponse.json({ error: "This item no longer exists." }, { status: 404 });
    if (error.code === "P2003") return NextResponse.json({ error: "That business no longer exists. Please choose another." }, { status: 409 });
  }
  // Deliberately avoid logging inputs, database URLs, or identifying request information.
  console.error("ReviewLink request failed:", error instanceof Error ? error.name : "UnknownError");
  return NextResponse.json({ error: "Something went wrong. Please try again in a moment." }, { status: 500 });
}
