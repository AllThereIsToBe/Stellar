/**
 * Social Page — Friends, leaderboards, and study accountability.
 */

import { useState } from "react";
import { Users, Trophy, UserPlus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { totalFocusMinutes, type TimeWindow } from "@stellar/core";

export default function SocialPage() {
  const sessions = useStore((s) => s.focusSessions);
  const [tab, setTab] = useState<"friends" | "leaderboard">("leaderboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [leaderboardWindow, setLeaderboardWindow] = useState<TimeWindow>("week");

  const myMinutes = totalFocusMinutes(sessions, leaderboardWindow);

  return (
    <div className="flex flex-col h-full p-6 gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Social</h1>
        <div className="flex gap-1 rounded-lg border border-[hsl(var(--border))] overflow-hidden">
          <button
            className={cn("px-4 py-1.5 text-sm font-medium", tab === "leaderboard" && "bg-[hsl(var(--primary))] text-white")}
            onClick={() => setTab("leaderboard")}
          >
            <Trophy className="h-3.5 w-3.5 inline mr-1.5" />Leaderboard
          </button>
          <button
            className={cn("px-4 py-1.5 text-sm font-medium", tab === "friends" && "bg-[hsl(var(--primary))] text-white")}
            onClick={() => setTab("friends")}
          >
            <Users className="h-3.5 w-3.5 inline mr-1.5" />Friends
          </button>
        </div>
      </div>

      {tab === "leaderboard" && (
        <div className="space-y-4">
          {/* Window Selector */}
          <div className="flex gap-2">
            {(["week", "month", "year"] as const).map((w) => (
              <Button
                key={w}
                size="sm"
                variant={leaderboardWindow === w ? "primary" : "outline"}
                onClick={() => setLeaderboardWindow(w)}
              >
                {w === "week" ? "This Week" : w === "month" ? "This Month" : "This Year"}
              </Button>
            ))}
          </div>

          {/* Your Stats */}
          <Card className="p-4 border-[hsl(var(--primary)/0.3)]">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-[hsl(var(--primary)/0.15)] flex items-center justify-center">
                <Trophy className="h-6 w-6 text-[hsl(var(--primary))]" />
              </div>
              <div>
                <p className="text-sm font-medium">Your Focus</p>
                <p className="text-2xl font-bold">{myMinutes} min</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  {Math.round(myMinutes / 60)} hours {leaderboardWindow === "week" ? "this week" : leaderboardWindow === "month" ? "this month" : "this year"}
                </p>
              </div>
            </div>
          </Card>

          {/* Leaderboard Placeholder */}
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="h-10 w-10 mx-auto mb-3 text-[hsl(var(--muted-foreground))]" />
              <p className="text-sm font-medium mb-1">Connect to see the leaderboard</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                Sign in to the Stellar server and add friends to see how you compare.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "friends" && (
        <div className="space-y-4">
          {/* Add Friend */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
              <Input
                placeholder="Search by username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button>
              <UserPlus className="h-4 w-4" /> Add Friend
            </Button>
          </div>

          {/* Friends List Placeholder */}
          <Card>
            <CardContent className="py-12 text-center">
              <UserPlus className="h-10 w-10 mx-auto mb-3 text-[hsl(var(--muted-foreground))]" />
              <p className="text-sm font-medium mb-1">No friends yet</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                Search for your study buddies by username and send them a friend request.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
