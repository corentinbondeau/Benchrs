import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";

/**
 * Reset poll responses for an event
 * Deletes all attendance records for the event (soft reset)
 * Creates a new fresh poll for the event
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
    const { error: deleteError } = await supabase
      .from("attendances")
      .delete()
      .eq("event_id", eventId);

    if (deleteError) {
      console.error("Error deleting attendances:", deleteError);
      return NextResponse.json(
        {
          error: "Failed to reset poll",
          details: deleteError.message,
        },
        { status: 500 }
      );
    }

    // Get the event to find which team it belongs to
    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("team_id, event_date, description")
      .eq("id", eventId)
      .single();

    if (eventError || !event) {
      console.error("Error fetching event:", eventError);
      return NextResponse.json(
        {
          error: "Failed to fetch event",
          details: eventError?.message || "Event not found",
        },
        { status: 500 }
      );
    }

    // Get all players in the team to create new attendance records
    const { data: players, error: playersError } = await supabase
      .from("team_members")
      .select("user_id")
      .eq("team_id", event.team_id)
      .eq("role", "player");

    if (playersError) {
      console.error("Error fetching players:", playersError);
      return NextResponse.json(
        {
          error: "Failed to fetch team players",
          details: playersError.message,
        },
        { status: 500 }
      );
    }

    // Create new attendance records with neutral status
    if (players && players.length > 0) {
      const attendanceRecords = players.map((player) => ({
        event_id: eventId,
        user_id: player.user_id,
        team_id: event.team_id,
        status: "pending", // neutral/pending status for new poll
        responded_at: null,
        absence_reason: null,
      }));

      const { error: insertError } = await supabase
        .from("attendances")
        .insert(attendanceRecords);

      if (insertError) {
        console.error("Error creating new poll:", insertError);
        return NextResponse.json(
          {
            error: "Failed to create new poll",
            details: insertError.message,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Poll reset successfully and new poll created",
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
