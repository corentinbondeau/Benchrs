"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExerciseSchematicView } from "@/components/training/ExerciseSchematic";
import { Badge } from "@/components/ui/badge";
import { Plus, Sparkles } from "lucide-react";
import type { MatchSetPieceType } from "@/types";
import { getTemplatesFor, type SetPieceTemplate } from "@/lib/set-pieces/templates";

interface SetPieceTemplatePickerProps {
  type: MatchSetPieceType;
  onSelect: (template: SetPieceTemplate) => void;
  disabled?: boolean;
}

export function SetPieceTemplatePicker({
  type,
  onSelect,
  disabled = false,
}: SetPieceTemplatePickerProps) {
  const templates = getTemplatesFor(type);
  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const selectedTemplate = templates.find((t) => t.id === selectedId);

  if (templates.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        Aucun template disponible pour ce type de coup d'arrêt
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <label htmlFor="template-select" className="text-xs font-semibold text-muted-foreground mb-1 block">
            Choisir un template
          </label>
          <Select value={selectedId ?? ""} onValueChange={setSelectedId}>
            <SelectTrigger id="template-select" disabled={disabled}>
              <SelectValue placeholder="Sélectionner..." />
            </SelectTrigger>
            <SelectContent>
              {templates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  <div className="flex items-center gap-2">
                    <span>{template.name}</span>
                    {template.difficulty === "complexe" && (
                      <Sparkles className="h-3 w-3 text-amber-500" />
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="sm"
          onClick={() => selectedTemplate && onSelect(selectedTemplate)}
          disabled={!selectedTemplate || disabled}
        >
          <Plus className="h-3.5 w-3.5 mr-1" />
          Utiliser
        </Button>
      </div>

      {selectedTemplate && (
        <div className="rounded-lg bg-muted/50 p-3 space-y-2">
          <div>
            <p className="text-sm font-medium">{selectedTemplate.name}</p>
            <p className="text-xs text-muted-foreground">{selectedTemplate.description}</p>
          </div>

          <div>
            <Badge variant={selectedTemplate.difficulty === "facile" ? "default" : selectedTemplate.difficulty === "moyen" ? "secondary" : "outline"}>
              {selectedTemplate.difficulty}
            </Badge>
          </div>

          {/* Schema preview */}
          {selectedTemplate.elements.length > 0 && (
            <div className="mt-2 rounded border bg-white p-2">
              <ExerciseSchematicView
                schema={{
                  view: "third",
                  elements: selectedTemplate.elements,
                }}
              />
            </div>
          )}

          {/* Notes */}
          {selectedTemplate.notes.length > 0 && (
            <div className="text-xs space-y-1">
              <p className="font-semibold text-muted-foreground">Points clés:</p>
              <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                {selectedTemplate.notes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
