import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Loader2,
  LogIn,
  Send,
  UserCircle,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

function truncatePrincipal(p: string) {
  if (p.length <= 16) return p;
  return `${p.slice(0, 8)}…${p.slice(-6)}`;
}

export default function FriendsTab() {
  const { identity, login, isInitializing, isLoggingIn } =
    useInternetIdentity();
  const { actor, isFetching: actorLoading } = useActor();
  const queryClient = useQueryClient();

  const [displayNameInput, setDisplayNameInput] = useState("");
  const [addFriendInput, setAddFriendInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [expandedFriend, setExpandedFriend] = useState<string | null>(null);

  const isLoggedIn = !!identity && !identity.getPrincipal().isAnonymous();
  const myPrincipal = isLoggedIn ? identity.getPrincipal().toString() : null;

  // Fetch my profile
  const { data: myProfile, isLoading: profileLoading } = useQuery({
    queryKey: ["myProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return await actor.getMyProfile();
    },
    enabled: isLoggedIn && !!actor && !actorLoading,
  });

  // Fetch friends list
  const { data: friends = [], isLoading: friendsLoading } = useQuery({
    queryKey: ["friends"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFriends();
    },
    enabled: isLoggedIn && !!myProfile && !!actor && !actorLoading,
  });

  // Fetch incoming requests
  const { data: requests = [], isLoading: requestsLoading } = useQuery({
    queryKey: ["incomingRequests"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getIncomingRequests();
    },
    enabled: isLoggedIn && !!myProfile && !!actor && !actorLoading,
    refetchInterval: 30_000,
  });

  // Save profile mutation
  const saveProfileMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("Not connected");
      await actor.saveCallerUserProfile({
        displayName: name,
        sessionsCompleted: BigInt(0),
        totalMinutes: BigInt(0),
      });
    },
    onSuccess: () => {
      toast.success("Profile created! Welcome to StudyFlow Friends 🎉");
      queryClient.invalidateQueries({ queryKey: ["myProfile"] });
    },
    onError: () => toast.error("Failed to save profile. Try again."),
  });

  // Send friend request mutation
  const sendRequestMutation = useMutation({
    mutationFn: async (principalStr: string) => {
      if (!actor) throw new Error("Not connected");
      const to = Principal.fromText(principalStr);
      const result = await actor.sendFriendRequest(to);
      if (!result) throw new Error("Request already sent or user not found");
    },
    onSuccess: () => {
      toast.success("Friend request sent! ✉️");
      setAddFriendInput("");
    },
    onError: (err: Error) =>
      toast.error(err.message || "Failed to send request"),
  });

  // Respond to friend request mutation
  const respondMutation = useMutation({
    mutationFn: async ({
      from,
      accept,
    }: { from: Principal; accept: boolean }) => {
      if (!actor) throw new Error("Not connected");
      await actor.respondFriendRequest(from, accept);
    },
    onSuccess: (_, vars) => {
      toast.success(vars.accept ? "Friend accepted! 🎉" : "Request declined.");
      queryClient.invalidateQueries({ queryKey: ["incomingRequests"] });
      queryClient.invalidateQueries({ queryKey: ["friends"] });
    },
    onError: () => toast.error("Failed to respond to request."),
  });

  const handleCopyCode = useCallback(() => {
    if (!myPrincipal) return;
    navigator.clipboard.writeText(myPrincipal).then(() => {
      setCopiedCode(true);
      toast.success("Friend code copied!");
      setTimeout(() => setCopiedCode(false), 2000);
    });
  }, [myPrincipal]);

  const handleSaveProfile = useCallback(() => {
    if (!displayNameInput.trim()) return;
    saveProfileMutation.mutate(displayNameInput.trim());
  }, [displayNameInput, saveProfileMutation]);

  const handleSendRequest = useCallback(() => {
    const val = addFriendInput.trim();
    if (!val) return;
    try {
      Principal.fromText(val); // validate
      sendRequestMutation.mutate(val);
    } catch {
      toast.error("Invalid Principal ID. Check the friend code and try again.");
    }
  }, [addFriendInput, sendRequestMutation]);

  // ─── Not logged in ──────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center gap-6">
        <div className="friends-hero-glow rounded-3xl p-8 glass flex flex-col items-center gap-5 max-w-sm w-full">
          <div className="w-20 h-20 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30">
            <Users className="w-10 h-10 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-display font-semibold text-foreground mb-2">
              Study Together
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Connect with friends, compare study stats, and motivate each other
              to reach your goals.
            </p>
          </div>
          <Button
            data-ocid="friends.login_button"
            onClick={login}
            disabled={isInitializing || isLoggingIn}
            className="w-full gap-2 rounded-xl py-5 text-sm font-semibold"
          >
            {isLoggingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            {isLoggingIn ? "Connecting…" : "Sign in to use Friends"}
          </Button>
        </div>
      </div>
    );
  }

  // ─── Loading ────────────────────────────────────────────────────────────────
  if (profileLoading || actorLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading your profile…</p>
        </div>
      </div>
    );
  }

  // ─── Profile setup ──────────────────────────────────────────────────────────
  if (!myProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6">
        <Card className="glass border-border/50 max-w-sm w-full rounded-2xl">
          <CardHeader className="pb-2">
            <div className="w-14 h-14 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30 mb-3">
              <UserCircle className="w-7 h-7 text-primary" />
            </div>
            <CardTitle className="font-display text-xl">
              Set Your Display Name
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Choose a name friends will see on your profile.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Input
              data-ocid="friends.display_name.input"
              placeholder="e.g. StudyBuddy42"
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveProfile()}
              className="rounded-xl"
              maxLength={32}
            />
            <Button
              data-ocid="friends.display_name.save_button"
              onClick={handleSaveProfile}
              disabled={
                !displayNameInput.trim() || saveProfileMutation.isPending
              }
              className="w-full rounded-xl gap-2"
            >
              {saveProfileMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : null}
              {saveProfileMutation.isPending ? "Saving…" : "Create Profile"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Main Friends UI ────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-8 space-y-5">
      <h1 className="font-display text-2xl font-semibold text-foreground tracking-tight px-1">
        Friends
      </h1>

      {/* My Profile card */}
      <Card className="glass border-border/50 rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <UserCircle className="w-4 h-4 text-primary" />
            My Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xl font-semibold text-foreground">
              {myProfile.displayName}
            </span>
            <Badge
              variant="secondary"
              className="text-xs font-normal rounded-full"
            >
              {friends.length} {friends.length === 1 ? "friend" : "friends"}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/40 rounded-xl p-3 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Total Minutes
              </span>
              <span className="text-lg font-semibold text-foreground">
                {Number(myProfile.totalMinutes)}
              </span>
            </div>
            <div className="bg-muted/40 rounded-xl p-3 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                Sessions
              </span>
              <span className="text-lg font-semibold text-foreground">
                {Number(myProfile.sessionsCompleted)}
              </span>
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">
              Your Friend Code
            </p>
            <div className="flex items-center gap-2 bg-muted/40 rounded-xl px-3 py-2">
              <span className="font-mono text-xs text-foreground flex-1 truncate">
                {myPrincipal}
              </span>
              <Button
                data-ocid="friends.profile.copy_button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 shrink-0 rounded-lg"
                onClick={handleCopyCode}
                aria-label="Copy friend code"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-green-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Friend */}
      <Card className="glass border-border/50 rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            Add Friend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">
            Paste a friend's Principal ID (their Friend Code) to send a request.
          </p>
          <div className="flex gap-2">
            <Input
              data-ocid="friends.add_friend.input"
              placeholder="Principal ID (e.g. aaaaa-aa)"
              value={addFriendInput}
              onChange={(e) => setAddFriendInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendRequest()}
              className="rounded-xl font-mono text-xs"
            />
            <Button
              data-ocid="friends.add_friend.submit_button"
              onClick={handleSendRequest}
              disabled={!addFriendInput.trim() || sendRequestMutation.isPending}
              className="rounded-xl gap-1.5 shrink-0"
            >
              {sendRequestMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Incoming Requests */}
      {(requestsLoading || requests.length > 0) && (
        <Card className="glass border-border/50 rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-amber-500" />
              Incoming Requests
              {requests.length > 0 && (
                <Badge className="ml-auto text-xs rounded-full bg-amber-500/20 text-amber-600 border-amber-500/30">
                  {requests.length}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {requestsLoading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading requests…
              </div>
            )}
            {!requestsLoading && requests.length === 0 && (
              <p
                data-ocid="friends.requests.empty_state"
                className="text-sm text-muted-foreground py-2"
              >
                No pending requests.
              </p>
            )}
            {requests.map((req, i) => (
              <div
                key={req.from.toString()}
                data-ocid={`friends.request.item.${i + 1}`}
                className="flex items-center gap-3 bg-muted/30 rounded-xl px-3 py-2.5"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {req.displayName}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    {truncatePrincipal(req.from.toString())}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Button
                    data-ocid={`friends.request.accept_button.${i + 1}`}
                    size="sm"
                    className="rounded-lg h-8 px-3 text-xs gap-1"
                    onClick={() =>
                      respondMutation.mutate({ from: req.from, accept: true })
                    }
                    disabled={respondMutation.isPending}
                  >
                    <Check className="w-3 h-3" /> Accept
                  </Button>
                  <Button
                    data-ocid={`friends.request.cancel_button.${i + 1}`}
                    size="sm"
                    variant="outline"
                    className="rounded-lg h-8 px-3 text-xs"
                    onClick={() =>
                      respondMutation.mutate({ from: req.from, accept: false })
                    }
                    disabled={respondMutation.isPending}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Friends List */}
      <Card className="glass border-border/50 rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            My Friends
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {friendsLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading friends…
            </div>
          )}
          {!friendsLoading && friends.length === 0 && (
            <div
              data-ocid="friends.list.empty_state"
              className="text-center py-8"
            >
              <Users className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                No friends yet. Send a request to get started!
              </p>
            </div>
          )}
          {friends.map(([principal, profile], i) => {
            const pid = principal.toString();
            const isExpanded = expandedFriend === pid;
            return (
              <div
                key={pid}
                data-ocid={`friends.list.item.${i + 1}`}
                className="rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  className="w-full flex items-center gap-3 bg-muted/30 hover:bg-muted/50 px-3 py-3 transition-colors duration-150"
                  onClick={() => setExpandedFriend(isExpanded ? null : pid)}
                >
                  <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
                    <span className="text-sm font-semibold text-primary">
                      {profile.displayName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium text-foreground">
                      {profile.displayName}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {truncatePrincipal(pid)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground">
                      {Number(profile.totalMinutes)}m
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </button>
                {isExpanded && (
                  <div className="bg-muted/20 px-4 py-3 border-t border-border/30">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-background/50 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                          <Clock className="w-3 h-3" />
                          Study Minutes
                        </p>
                        <p className="text-lg font-semibold text-foreground">
                          {Number(profile.totalMinutes)}
                        </p>
                      </div>
                      <div className="bg-background/50 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                          <BookOpen className="w-3 h-3" />
                          Sessions
                        </p>
                        <p className="text-lg font-semibold text-foreground">
                          {Number(profile.sessionsCompleted)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
