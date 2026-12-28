import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const body = await req.json();
        const colors: string[] = Array.isArray(body.colors) ? body.colors.slice(0, 6) : [];

        if (!body.title || !body.description || !body.author || colors.length < 1) {
            return NextResponse.json({ error: "Missing required fields or palette colors" }, { status: 400 });
        }

        const { rows } = await pool.query(
            `
      UPDATE prompts
      SET
        title = $1,
        description = $2,
        author = $3,
        category = $4,
        difficulty = $5,
        trend_month = $6,
        is_trend = $7,
        colors = $8::jsonb
      WHERE id = $9
      RETURNING
        id,
        title,
        description,
        author,
        category,
        difficulty,
        trend_month AS "month",
        is_trend AS "isTrend",
        colors,
        likes,
        created_at AS "createdAt"
      `,
            [
                String(body.title).trim(),
                String(body.description).trim(),
                String(body.author).trim(),
                String(body.category || "Sci-Fi"),
                String(body.difficulty || "Medium"),
                String(body.month || "December 2026"),
                Boolean(body.isTrend),
                JSON.stringify(colors),
                id,
            ]
        );

        if (!rows.length) {
            return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
        }

        return NextResponse.json(rows[0]);
    } catch (err) {
        console.error("PATCH /api/prompts/[id] error:", err);
        return NextResponse.json({ error: "Failed to update prompt" }, { status: 500 });
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const { rowCount } = await pool.query(`DELETE FROM prompts WHERE id = $1`, [id]);

        if (!rowCount) {
            return NextResponse.json({ error: "Prompt not found" }, { status: 404 });
        }

        return NextResponse.json({ deleted: true, id });
    } catch (err) {
        console.error("DELETE /api/prompts/[id] error:", err);
        return NextResponse.json({ error: "Failed to delete prompt" }, { status: 500 });
    }
}