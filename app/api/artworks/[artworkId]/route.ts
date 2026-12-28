import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ artworkId: string }> }
) {
    try {
        const { artworkId } = await context.params;
        const { rowCount } = await pool.query(`DELETE FROM artworks WHERE id = $1`, [artworkId]);

        if (!rowCount) {
            return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
        }

        return NextResponse.json({ deleted: true, artworkId });
    } catch (err) {
        console.error("DELETE /api/artworks/[artworkId] error:", err);
        return NextResponse.json({ error: "Failed to delete artwork" }, { status: 500 });
    }
}