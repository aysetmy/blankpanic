import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const q = (searchParams.get("q") || "").trim().toLowerCase();
        const category = searchParams.get("category") || "";
        const difficulty = searchParams.get("difficulty") || "";
        const sort =
            searchParams.get("sort") === "newest"
                ? "p.created_at DESC, p.id DESC"
                : "p.likes DESC, p.id DESC";

        const conditions: string[] = [];
        const values: unknown[] = [];

        if (q) {
            values.push(`%${q}%`);
            conditions.push(
                `(LOWER(p.title) LIKE $${values.length} OR LOWER(p.author) LIKE $${values.length} OR LOWER(p.description) LIKE $${values.length})`
            );
        }
        if (category) {
            values.push(category);
            conditions.push(`p.category = $${values.length}`);
        }
        if (difficulty) {
            values.push(difficulty);
            conditions.push(`p.difficulty = $${values.length}`);
        }

        const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

        const { rows } = await pool.query(
            `
      SELECT
        p.id,
        p.title,
        p.description,
        p.author,
        p.category,
        p.difficulty,
        p.trend_month AS "month",
        p.is_trend AS "isTrend",
        p.colors,
        p.likes,
        p.created_at AS "createdAt",
        COALESCE(
          json_agg(
            json_build_object(
              'id', a.id,
              'artist', a.artist_name,
              'medium', a.medium,
              'url', a.image_url
            )
            ORDER BY a.created_at DESC
          ) FILTER (WHERE a.id IS NOT NULL),
          '[]'::json
        ) AS artworks
      FROM prompts p
      LEFT JOIN artworks a ON a.prompt_id = p.id
      ${whereClause}
      GROUP BY p.id
      ORDER BY ${sort}
      `,
            values
        );

        return NextResponse.json(rows);
    } catch (err) {
        console.error("GET /api/prompts error:", err);
        return NextResponse.json({ error: "Failed to load prompts" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const colors: string[] = Array.isArray(body.colors) ? body.colors.slice(0, 6) : [];

        if (!body.title || !body.description || !body.author || colors.length < 1) {
            return NextResponse.json(
                { error: "Missing required fields or palette colors" },
                { status: 400 }
            );
        }

        const { rows } = await pool.query(
            `
      INSERT INTO prompts (title, description, author, category, difficulty, trend_month, is_trend, colors)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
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
            ]
        );

        return NextResponse.json({ ...rows[0], artworks: [] }, { status: 201 });
    } catch (err) {
        console.error("POST /api/prompts error:", err);
        return NextResponse.json({ error: "Failed to create prompt" }, { status: 500 });
    }
}