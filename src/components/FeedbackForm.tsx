'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  UserRole,
  FeedbackSurvey,
  COACH_PRIORITIES,
  PLAYER_PRIORITIES,
  PARENT_PRIORITIES,
  MISSING_FEATURES_OPTIONS
} from '@/types/feedback';
import { AlertCircle, CheckCircle } from 'lucide-react';

export default function FeedbackForm() {
  const [step, setStep] = useState<number>(1);
  const [role, setRole] = useState<UserRole | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([]);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm<FeedbackSurvey>({
    defaultValues: {
      user_role: undefined,
      satisfaction_score: 5
    }
  });

  const totalSteps = 5;
  const progress = (step / totalSteps) * 100;

  const getPriorityOptions = () => {
    switch (role) {
      case 'coach':
        return COACH_PRIORITIES;
      case 'player':
        return PLAYER_PRIORITIES;
      case 'parent':
        return PARENT_PRIORITIES;
      default:
        return [];
    }
  };

  const handleRoleSelect = (selectedRole: UserRole) => {
    setRole(selectedRole);
    setValue('user_role', selectedRole);
  };

  const handlePriorityToggle = (priority: string) => {
    setSelectedPriorities(prev =>
      prev.includes(priority)
        ? prev.filter(p => p !== priority)
        : [...prev, priority]
    );
  };

  const handleFeatureToggle = (feature: string) => {
    setSelectedFeatures(prev =>
      prev.includes(feature)
        ? prev.filter(f => f !== feature)
        : [...prev, feature]
    );
  };

  const onSubmit = async (data: FeedbackSurvey) => {
    setLoading(true);
    setError(null);

    try {
      data.priority_needs = selectedPriorities;
      data.missing_features = selectedFeatures;

      const response = await fetch('/api/feedback/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (result.success) {
        setSubmitted(true);
      } else {
        setError(result.error || 'Erreur lors de l\'envoi');
      }
    } catch (err) {
      setError('Une erreur inattendue s\'est produite');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Merci ! 🎉</h2>
            <p className="text-gray-600 mb-6">
              Votre avis a été enregistré avec succès. Nous utiliserons vos suggestions pour améliorer Benchrs.
            </p>
            <Button onClick={() => window.close()} className="w-full">
              Fermer
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Aidez-nous à améliorer Benchrs
          </h1>
          <p className="text-gray-600">
            Votre avis nous aide à construire une meilleure plateforme pour votre club
          </p>
        </div>

        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Étape {step} sur {totalSteps}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>
                {step === 1 && 'Qui êtes-vous ?'}
                {step === 2 && 'Infos personnelles'}
                {step === 3 && 'Satisfaction globale'}
                {step === 4 && 'Vos priorités'}
                {step === 5 && 'Suggestions libres'}
              </CardTitle>
              <CardDescription>
                {step === 1 && 'Sélectionnez votre rôle au sein du club'}
                {step === 2 && 'Aidez-nous à contextualiser votre feedback'}
                {step === 3 && 'Comment trouvez-vous Benchrs actuellement ?'}
                {step === 4 && 'Qu\'est-ce qui vous manque le plus ?'}
                {step === 5 && 'Des suggestions supplémentaires ?'}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              {step === 1 && (
                <div className="space-y-4">
                  {(['coach', 'player', 'parent'] as const).map(r => (
                    <div
                      key={r}
                      onClick={() => handleRoleSelect(r)}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition ${
                        role === r
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <RadioGroup value={role || ''}>
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value={r} id={r} />
                          <Label htmlFor={r} className="cursor-pointer flex-1">
                            <span className="text-lg font-semibold">
                              {r === 'coach' && '🏆 Entraîneur'}
                              {r === 'player' && '⚽ Joueur'}
                              {r === 'parent' && '👨‍👩‍👧 Parent'}
                            </span>
                            <p className="text-sm text-gray-600 mt-1">
                              {r === 'coach' && 'Je gère l\'équipe et les entraînements'}
                              {r === 'player' && 'Je participe à l\'équipe'}
                              {r === 'parent' && 'Mon enfant joue dans l\'équipe'}
                            </p>
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="club_name">Nom du club *</Label>
                    <Input
                      id="club_name"
                      placeholder="ex: FC Montsouris"
                      {...register('club_name', {
                        required: 'Le nom du club est requis'
                      })}
                      className={errors.club_name ? 'border-red-500' : ''}
                    />
                    {errors.club_name && (
                      <p className="text-red-600 text-sm mt-1">{errors.club_name.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="email">Email (optionnel)</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="vous@exemple.com"
                      {...register('email', {
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Email invalide'
                        }
                      })}
                      className={errors.email ? 'border-red-500' : ''}
                    />
                    {errors.email && (
                      <p className="text-red-600 text-sm mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="phone">Téléphone (optionnel)</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+33 6 12 34 56 78"
                      {...register('phone')}
                    />
                  </div>

                  <div>
                    <Label htmlFor="experience_years">Depuis combien d'années ? (optionnel)</Label>
                    <Input
                      id="experience_years"
                      type="number"
                      placeholder="ex: 5"
                      min="0"
                      {...register('experience_years', {
                        min: {
                          value: 0,
                          message: 'Doit être positif'
                        }
                      })}
                      className={errors.experience_years ? 'border-red-500' : ''}
                    />
                    {errors.experience_years && (
                      <p className="text-red-600 text-sm mt-1">{errors.experience_years.message}</p>
                    )}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <Label>Comment trouvez-vous Benchrs ? *</Label>
                    <div className="mt-4">
                      <div className="flex justify-between mb-2 gap-1">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setValue('satisfaction_score', i)}
                            className={`w-10 h-10 rounded border-2 font-semibold transition text-sm ${
                              watch('satisfaction_score') === i
                                ? 'border-blue-500 bg-blue-500 text-white'
                                : 'border-gray-300 hover:border-blue-300'
                            }`}
                          >
                            {i}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>Très insatisfait</span>
                        <span>Très satisfait</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600">
                    Cochez jusqu'à 5 fonctionnalités importantes pour vous :
                  </p>
                  {getPriorityOptions().map(priority => (
                    <div key={priority} className="flex items-start gap-3 p-3 border rounded hover:bg-gray-50">
                      <Checkbox
                        id={priority}
                        checked={selectedPriorities.includes(priority)}
                        onCheckedChange={() => handlePriorityToggle(priority)}
                        disabled={selectedPriorities.length >= 5 && !selectedPriorities.includes(priority)}
                      />
                      <Label htmlFor={priority} className="cursor-pointer flex-1 text-sm">
                        {priority}
                      </Label>
                    </div>
                  ))}

                  <div className="mt-6 pt-6 border-t">
                    <p className="text-sm font-semibold mb-3">Fonctionnalités manquantes :</p>
                    {MISSING_FEATURES_OPTIONS.map(feature => (
                      <div key={feature} className="flex items-start gap-3 p-3 border rounded hover:bg-gray-50">
                        <Checkbox
                          id={feature}
                          checked={selectedFeatures.includes(feature)}
                          onCheckedChange={() => handleFeatureToggle(feature)}
                        />
                        <Label htmlFor={feature} className="cursor-pointer flex-1 text-sm">
                          {feature}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="free_feedback">Ce qui fonctionne bien :</Label>
                    <Textarea
                      id="free_feedback"
                      placeholder="Parlez-nous de ce qui vous plaît dans Benchrs..."
                      rows={4}
                      {...register('free_feedback')}
                    />
                  </div>

                  <div>
                    <Label htmlFor="feature_requests">Ce qui pourrait être amélioré :</Label>
                    <Textarea
                      id="feature_requests"
                      placeholder="Avez-vous d'autres suggestions ? Des bugs rencontrés ?"
                      rows={4}
                      {...register('feature_requests')}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3 mt-8 justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1}
            >
              ← Précédent
            </Button>

            {step < totalSteps ? (
              <Button
                type="button"
                onClick={() => {
                  if (step === 1 && !role) {
                    setError('Veuillez sélectionner votre rôle');
                    return;
                  }
                  setStep(step + 1);
                  setError(null);
                }}
              >
                Suivant →
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Envoi en cours...' : 'Envoyer mon avis'}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
