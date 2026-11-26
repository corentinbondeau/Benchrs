import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

/**
 * Reset poll responses for an event
 * Deletes all attendance records for the event (soft reset)
 * Coaches can then send new convocations
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const supabase = createAdminClient();

  if (!eventId) {
    return NextResponse.json(
      { error: "Missing event ID" },
      { status: 400 }
    );
  }

  try {
    // Delete all attendance records for this event
    // This resets poll responses but keeps the event intact
    const { error: deleteError } = await supabase
      .from("attendances")
      .delete()
      .eq("event_id", eventId);

    if (deleteError) {
      console.error("Error resetting poll:", deleteError);
      return NextResponse.json(
        {
          error: "Failed to reset poll",
          details: deleteError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Poll reset successfully",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in reset-poll:", error);
    return NextResponse.json(
      {
        error: "Failed to reset poll",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
