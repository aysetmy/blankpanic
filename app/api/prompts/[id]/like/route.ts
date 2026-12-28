import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function POST(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const { rows } = await pool.query(
            `UPDATE prompts SET likes = likes + 1 WHERE id = $1 RETURNING id, likes`,
            [id]
        );

        if (!rows.length) {
            return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
        }

        return NextResponse.json(rows[0]);
    } catch (err) {
        console.error("POST /api/prompts/[id]/like error:", err);
        return NextResponse.json({ error: "Failed to like prompt" }, { status: 500 });
    }
}