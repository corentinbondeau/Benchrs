import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { FeedbackSurvey } from '@/types/feedback';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(request: NextRequest) {
  try {
    const data: FeedbackSurvey = await request.json();

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase
      .from('feedback_surveys')
      .insert([{
        user_role: data.user_role,
        club_name: data.club_name || null,
        email: data.email || null,
        phone: data.phone || null,
        experience_years: data.experience_years || null,
        satisfaction_score: data.satisfaction_score || null,
        priority_needs: data.priority_needs || [],
        missing_features: data.missing_features || [],
        free_feedback: data.free_feedback || null,
        feature_requests: data.feature_requests || null
      }]);

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Feedback enregistré avec succès' },
      { status: 201 }
    );
  } catch (err) {
    console.error('Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
