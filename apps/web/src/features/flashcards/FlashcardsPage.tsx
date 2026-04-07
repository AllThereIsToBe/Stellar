/**
 * Flashcards Page — SM-2 spaced repetition review.
 * Shows due cards, lets user rate recall quality, tracks progress.
 */

import { useState, useMemo } from "react";
import { Plus, Brain } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RichContent } from "@/components/RichContent";
import { useStore } from "@/lib/store";
import { isDueForReview, countDueCards } from "@stellar/core";
import type { ReviewRating, CourseId } from "@stellar/core";

export default function FlashcardsPage() {
  const flashcards = useStore((s) => s.flashcards);
  const courses = useStore((s) => s.courses);
  const addFlashcard = useStore((s) => s.addFlashcard);
  const reviewFlashcard = useStore((s) => s.reviewFlashcard);

  const [showAnswer, setShowAnswer] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [newCourseId, setNewCourseId] = useState<CourseId | "">("");
  const [filterCourse, setFilterCourse] = useState<CourseId | "all">("all");

  const today = new Date().toISOString().split("T")[0]!;

  const dueCards = useMemo(() => {
    let cards = flashcards.filter((c) => isDueForReview(c, today));
    if (filterCourse !== "all") {
      cards = cards.filter((c) => c.courseId === filterCourse);
    }
    return cards;
  }, [flashcards, today, filterCourse]);

  const currentCard = dueCards[0];
  const totalDue = countDueCards(flashcards, today);

  const handleRate = (rating: ReviewRating) => {
    if (!currentCard) return;
    reviewFlashcard(currentCard.id, rating);
    setShowAnswer(false);
  };

  const handleAddCard = () => {
    if (!newFront.trim() || !newBack.trim()) return;
    addFlashcard({
      front: newFront.trim(),
      back: newBack.trim(),
      courseId: newCourseId || undefined,
      tagIds: [],
    });
    setNewFront("");
    setNewBack("");
    setShowNew(false);
  };

  return (
    <div className="flex flex-col h-full p-6 gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Flashcards</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            {totalDue} cards due today &middot; {flashcards.length} total
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value as CourseId | "all")}
            className="h-10 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-3 text-sm"
          >
            <option value="all">All courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.code}</option>
            ))}
          </select>
          <Button onClick={() => setShowNew(true)}>
            <Plus className="h-4 w-4" /> Add Card
          </Button>
        </div>
      </div>

      {/* New Card Form */}
      {showNew && (
        <Card className="p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[hsl(var(--muted-foreground))] mb-1 block">
                Front (question) — supports LaTeX
              </label>
              <textarea
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="What is the derivative of $\sin(x)$?"
                className="w-full h-24 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-3 py-2 text-sm resize-none"
                autoFocus
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[hsl(var(--muted-foreground))] mb-1 block">
                Back (answer) — supports LaTeX
              </label>
              <textarea
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="$\cos(x)$"
                className="w-full h-24 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-3 py-2 text-sm resize-none"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <select
              value={newCourseId}
              onChange={(e) => setNewCourseId(e.target.value as CourseId)}
              className="h-9 rounded-[var(--radius)] border border-[hsl(var(--input))] bg-transparent px-2 text-sm"
            >
              <option value="">No course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code}</option>
              ))}
            </select>
            <Button size="sm" onClick={handleAddCard}>Add Card</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowNew(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      {/* Review Area */}
      <div className="flex-1 flex items-center justify-center">
        {!currentCard ? (
          <div className="text-center">
            <Brain className="h-16 w-16 mx-auto mb-4 text-[hsl(var(--success))]" />
            <h2 className="text-xl font-bold mb-2">
              {flashcards.length === 0 ? "No flashcards yet" : "All caught up!"}
            </h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))] max-w-sm">
              {flashcards.length === 0
                ? "Create flashcards manually or let the AI generate them from your course materials."
                : "No cards due for review right now. Come back later or add new cards."}
            </p>
          </div>
        ) : (
          <div className="w-full max-w-2xl">
            {/* Progress */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 h-2 rounded-full bg-[hsl(var(--secondary))]">
                <div
                  className="h-full rounded-full bg-[hsl(var(--primary))] transition-all"
                  style={{
                    width: `${((totalDue - dueCards.length) / Math.max(totalDue, 1)) * 100}%`,
                  }}
                />
              </div>
              <span className="text-xs text-[hsl(var(--muted-foreground))]">
                {totalDue - dueCards.length}/{totalDue}
              </span>
            </div>

            {/* Card */}
            <Card
              className="min-h-[300px] flex flex-col items-center justify-center p-8 cursor-pointer"
              onClick={() => !showAnswer && setShowAnswer(true)}
            >
              <div className="text-center">
                <p className="text-xs text-[hsl(var(--muted-foreground))] mb-4">
                  {showAnswer ? "Answer" : "Question"} &middot; Tap to flip
                </p>
                <RichContent
                  content={showAnswer ? currentCard.back : currentCard.front}
                  className="text-lg"
                />
              </div>
            </Card>

            {/* Rating Buttons */}
            {showAnswer && (
              <div className="flex justify-center gap-2 mt-4">
                {([
                  { rating: 0 as ReviewRating, label: "Blackout", variant: "destructive" as const },
                  { rating: 1 as ReviewRating, label: "Wrong", variant: "destructive" as const },
                  { rating: 2 as ReviewRating, label: "Hard", variant: "warning" as const },
                  { rating: 3 as ReviewRating, label: "Okay", variant: "secondary" as const },
                  { rating: 4 as ReviewRating, label: "Good", variant: "primary" as const },
                  { rating: 5 as ReviewRating, label: "Easy", variant: "primary" as const },
                ]).map(({ rating, label, variant }) => (
                  <Button
                    key={rating}
                    variant={variant === "warning" ? "outline" : variant === "primary" ? "primary" : variant}
                    size="sm"
                    onClick={() => handleRate(rating)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
