import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const body = await req.json();

        if (!body.artist || !body.medium || !body.url) {
            return NextResponse.json({ error: "Artist, medium, and image URL are required" }, { status: 400 });
        }

        const { rows } = await pool.query(
            `
      INSERT INTO artworks (prompt_id, artist_name, medium, image_url)
      VALUES ($1, $2, $3, $4)
      RETURNING
        id,
        prompt_id AS "promptId",
        artist_name AS "artist",
        medium,
        image_url AS "url",
        created_at AS "createdAt"
      `,
            [
                id,
                String(body.artist).trim(),
                String(body.medium).trim(),
                String(body.url).trim(),
            ]
        );

        return NextResponse.json(rows[0], { status: 201 });
    } catch (err) {
        console.error("POST /api/prompts/[id]/artworks error:", err);
        return NextResponse.json({ error: "Failed to submit artwork" }, { status: 500 });
    }
}