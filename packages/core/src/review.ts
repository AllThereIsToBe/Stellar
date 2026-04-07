/**
 * SM-2 Spaced Repetition Algorithm.
 * Calculates the next review interval, easiness factor, and repetition count
 * based on the user's self-assessed quality rating (0-5).
 *
 * Reference: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
 */

import type { Flashcard, ReviewRating } from "./types.js";

export interface ReviewResult {
  readonly easeFactor: number;
  readonly interval: number;
  readonly repetitions: number;
  readonly nextReview: string;
}

/**
 * Apply SM-2 algorithm to compute the next review schedule.
 * @param card - The flashcard being reviewed
 * @param rating - User's self-rating: 0 (blackout) to 5 (perfect)
 * @returns Updated scheduling fields for the card
 */
export function computeReview(card: Flashcard, rating: ReviewRating): ReviewResult {
  let { easeFactor, interval, repetitions } = card;

  if (rating < 3) {
    /* Failed recall — reset to learning phase */
    repetitions = 0;
    interval = 1;
  } else {
    /* Successful recall — advance interval */
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  }

  /* Update easiness factor (never below 1.3) */
  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02))
  );

  const now = new Date();
  now.setDate(now.getDate() + interval);
  const nextReview = now.toISOString().split("T")[0]!;

  return { easeFactor, interval, repetitions, nextReview };
}

/**
 * Check if a flashcard is due for review today.
 * @param card - The flashcard to check
 * @param today - Optional date string (YYYY-MM-DD), defaults to today
 */
export function isDueForReview(card: Flashcard, today?: string): boolean {
  const reference = today ?? new Date().toISOString().split("T")[0]!;
  return card.nextReview <= reference && card.status !== "suspended";
}

/**
 * Count how many cards are due for review.
 * @param cards - Array of flashcards
 * @param today - Optional date string
 */
export function countDueCards(cards: readonly Flashcard[], today?: string): number {
  return cards.filter((c) => isDueForReview(c, today)).length;
}
