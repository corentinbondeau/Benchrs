'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { AlertCircle } from 'lucide-react';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

interface FeedbackStats {
  total: number;
  byRole: Record<string, number>;
  avgSatisfaction: number;
  topNeeds: Array<{ name: string; count: number }>;
}

export default function FeedbackDashboard() {
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      const { data, error } = await supabase
        .from('feedback_surveys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setFeedbacks(data || []);

      // Calculer les stats
      const total = data?.length || 0;
      const byRole = {
        coach: data?.filter(f => f.user_role === 'coach').length || 0,
        player: data?.filter(f => f.user_role === 'player').length || 0,
        parent: data?.filter(f => f.user_role === 'parent').length || 0
      };

      const avgSatisfaction = data && data.length > 0
        ? Math.round(
            data.reduce((sum, f) => sum + (f.satisfaction_score || 0), 0) / data.length
          )
        : 0;

      // Compter les besoins
      const needsCount: Record<string, number> = {};
      data?.forEach(f => {
        if (f.priority_needs && Array.isArray(f.priority_needs)) {
          f.priority_needs.forEach((need: string) => {
            needsCount[need] = (needsCount[need] || 0) + 1;
          });
        }
      });

      const topNeeds = Object.entries(needsCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));

      setStats({
        total,
        byRole,
        avgSatisfaction,
        topNeeds
      });
    } catch (err) {
      console.error('Error fetching feedbacks:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Chargement...</div>;
  }

  if (!stats) {
    return (
      <div className="p-8">
        <div className="flex gap-2 text-orange-700 bg-orange-50 p-4 rounded">
          <AlertCircle className="w-5 h-5" />
          <p>Aucun feedback pour le moment</p>
        </div>
      </div>
    );
  }

  const roleData = [
    { name: 'Coachs', value: stats.byRole.coach },
    { name: 'Joueurs', value: stats.byRole.player },
    { name: 'Parents', value: stats.byRole.parent }
  ];

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Dashboard Feedback</h1>
        <p className="text-gray-600">Analyse des réponses des utilisateurs</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Réponses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Satisfaction Moyenne</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.avgSatisfaction}/10</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Coachs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.byRole.coach}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Joueurs & Parents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.byRole.player + stats.byRole.parent}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Distribution par rôle */}
        <Card>
          <CardHeader>
            <CardTitle>Distribution par Rôle</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={roleData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {roleData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Needs */}
        <Card>
          <CardHeader>
            <CardTitle>Top 10 Besoins</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.topNeeds}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} interval={0} tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Feedbacks */}
      <Card>
        <CardHeader>
          <CardTitle>Derniers Feedbacks</CardTitle>
          <CardDescription>Les 10 réponses les plus récentes</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {feedbacks.slice(0, 10).map((feedback) => (
              <div key={feedback.id} className="border-b pb-4 last:border-b-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex gap-2">
                    <Badge variant="outline" className="capitalize">
                      {feedback.user_role === 'coach' && '🏆 Coach'}
                      {feedback.user_role === 'player' && '⚽ Joueur'}
                      {feedback.user_role === 'parent' && '👨‍👩‍👧 Parent'}
                    </Badge>
                    <Badge variant="secondary">
                      {feedback.club_name || 'Club non spécifié'}
                    </Badge>
                  </div>
                  <span className="text-sm text-gray-500">
                    Score: {feedback.satisfaction_score}/10
                  </span>
                </div>

                {feedback.free_feedback && (
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Positif:</strong> {feedback.free_feedback.substring(0, 100)}...
                  </p>
                )}

                {feedback.feature_requests && (
                  <p className="text-sm text-gray-700">
                    <strong>À Améliorer:</strong> {feedback.feature_requests.substring(0, 100)}...
                  </p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
