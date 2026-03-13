import Array "mo:core/Array";
import List "mo:core/List";
import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";
import Migration "migration";

// Run migration on upgrade
(with migration = Migration.run)
actor {
  type StudySession = {
    subject : Text;
    scheduledDate : Int;
    durationMinutes : Nat;
    completed : Bool;
    notes : ?Text;
  };

  type StudyStat = {
    date : Text;
    totalMinutes : Nat;
  };

  type SubjectProgress = {
    subject : Text;
    totalMinutes : Nat;
  };

  type MCQStats = {
    subject : Text;
    attempted : Nat;
    correct : Nat;
  };

  public type UserProfile = {
    displayName : Text;
    totalMinutes : Nat;
    sessionsCompleted : Nat;
  };

  type FriendRequest = {
    from : Principal;
    displayName : Text;
  };

  let motivationalQuotes = [
    "Believe you can and you're halfway there.",
    "Hard work beats talent when talent doesn't work hard.",
    "Consistency is the key to success.",
    "Every effort counts, no matter how small.",
    "Learn from yesterday, live for today, hope for tomorrow.",
    "Continuous improvement is better than delayed perfection.",
    "The secret to getting ahead is getting started.",
    "Small steps lead to big achievements.",
    "Stay positive, work hard, make it happen.",
    "Education is the passport to the future.",
    "Don't watch the clock; do what it does. Keep going.",
    "Your future is created by what you do today, not tomorrow.",
    "Success is not the key to happiness. Happiness is the key to success.",
    "Embrace challenges as opportunities to learn.",
    "The only way to do great work is to love what you do.",
    "Set your goals high, and don't stop until you get there.",
    "Strive for progress, not perfection.",
    "Knowledge is power.",
    "Effort is the foundation of achievement.",
    "Dream big, work hard, stay focused.",
  ];

  let sessions = Map.empty<Principal, Map.Map<Nat, StudySession>>();
  let stats = Map.empty<Principal, Map.Map<Text, StudyStat>>();
  let profiles = Map.empty<Principal, UserProfile>();
  let friends = Map.empty<Principal, List.List<Principal>>();
  let friendRequests = Map.empty<Principal, List.List<FriendRequest>>();
  var sessionIdCounter = 0;

  // New subject and MCQ tracking data structures
  let subjects = Map.empty<Principal, List.List<Text>>();
  let subjectProgress = Map.empty<Principal, List.List<SubjectProgress>>();
  let mcqStats = Map.empty<Principal, List.List<MCQStats>>();

  // Initialize the user system state
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Auto-register a caller as #user if not already registered and not anonymous
  func ensureRegistered(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Anonymous callers cannot perform this action");
    };
    switch (accessControlState.userRoles.get(caller)) {
      case (null) {
        // Auto-register as user on first interaction
        accessControlState.userRoles.add(caller, #user);
      };
      case (?_) {};
    };
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (caller.isAnonymous()) { return null };
    profiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    profiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    ensureRegistered(caller);
    profiles.add(caller, profile);
  };

  // Study Session CRUD
  public shared ({ caller }) func createSession(subject : Text, scheduledDate : Int, durationMinutes : Nat, notes : ?Text) : async Nat {
    ensureRegistered(caller);
    let id = sessionIdCounter;
    sessionIdCounter += 1;

    let session : StudySession = {
      subject;
      scheduledDate;
      durationMinutes;
      completed = false;
      notes;
    };

    let userSessions = switch (sessions.get(caller)) {
      case (null) {
        let newSessions = Map.empty<Nat, StudySession>();
        sessions.add(caller, newSessions);
        newSessions;
      };
      case (?existing) { existing };
    };

    userSessions.add(id, session);
    id;
  };

  public query ({ caller }) func getSession(id : Nat) : async StudySession {
    ensureRegistered(caller);

    switch (sessions.get(caller)) {
      case (null) { Runtime.trap("No sessions found for user") };
      case (?userSessions) {
        switch (userSessions.get(id)) {
          case (null) { Runtime.trap("Session not found") };
          case (?session) { session };
        };
      };
    };
  };

  public query ({ caller }) func getAllSessions() : async [(Nat, StudySession)] {
    if (caller.isAnonymous()) { return [] };

    switch (sessions.get(caller)) {
      case (null) { [] };
      case (?userSessions) { userSessions.entries().toArray() };
    };
  };

  public shared ({ caller }) func updateSession(id : Nat, updatedSession : StudySession) : async () {
    ensureRegistered(caller);

    switch (sessions.get(caller)) {
      case (null) { Runtime.trap("No sessions found for user") };
      case (?userSessions) {
        if (not userSessions.containsKey(id)) {
          Runtime.trap("Session does not exist");
        };
        userSessions.add(id, updatedSession);
      };
    };
  };

  public shared ({ caller }) func deleteSession(id : Nat) : async () {
    ensureRegistered(caller);

    switch (sessions.get(caller)) {
      case (null) { Runtime.trap("No sessions found for user") };
      case (?userSessions) {
        userSessions.remove(id);
      };
    };
  };

  // Daily Stats CRUD
  public shared ({ caller }) func updateDailyStats(date : Text, minutes : Nat) : async () {
    ensureRegistered(caller);

    let userStats = switch (stats.get(caller)) {
      case (null) {
        let newStats = Map.empty<Text, StudyStat>();
        stats.add(caller, newStats);
        newStats;
      };
      case (?existing) { existing };
    };

    let current = switch (userStats.get(date)) {
      case (null) {
        let newStat : StudyStat = {
          date;
          totalMinutes = minutes;
        };
        newStat;
      };
      case (?existingStat) {
        let updatedStat : StudyStat = {
          date;
          totalMinutes = existingStat.totalMinutes + minutes;
        };
        updatedStat;
      };
    };

    userStats.add(date, current);
  };

  public query ({ caller }) func getDailyStats(date : Text) : async StudyStat {
    ensureRegistered(caller);

    switch (stats.get(caller)) {
      case (null) { Runtime.trap("No stats found for user") };
      case (?userStats) {
        switch (userStats.get(date)) {
          case (null) { Runtime.trap("Stats not found for this date") };
          case (?stat) { stat };
        };
      };
    };
  };

  public query ({ caller }) func getAllStats() : async [StudyStat] {
    if (caller.isAnonymous()) { return [] };

    switch (stats.get(caller)) {
      case (null) { [] };
      case (?userStats) { userStats.values().toArray() };
    };
  };

  // Profile Management
  public shared ({ caller }) func setDisplayName(name : Text) : async () {
    ensureRegistered(caller);

    let updatedProfile = switch (profiles.get(caller)) {
      case (null) {
        {
          displayName = name;
          totalMinutes = 0;
          sessionsCompleted = 0;
        };
      };
      case (?existing) {
        {
          displayName = name;
          totalMinutes = existing.totalMinutes;
          sessionsCompleted = existing.sessionsCompleted;
        };
      };
    };

    profiles.add(caller, updatedProfile);
  };

  public query ({ caller }) func getMyProfile() : async ?UserProfile {
    if (caller.isAnonymous()) { return null };
    profiles.get(caller);
  };

  // Friends system
  public shared ({ caller }) func sendFriendRequest(to : Principal) : async Bool {
    ensureRegistered(caller);

    if (caller == to) {
      Runtime.trap("Cannot send friend request to yourself");
    };

    let callerFriends = switch (friends.get(caller)) {
      case (null) { List.empty<Principal>() };
      case (?list) { list };
    };

    let alreadyFriends = callerFriends.any(func(p) { p == to });
    if (alreadyFriends) { return false };

    let incomingRequests = switch (friendRequests.get(to)) {
      case (null) { List.empty<FriendRequest>() };
      case (?list) { list };
    };

    let alreadyRequested = incomingRequests.any(func(r) { r.from == caller });
    if (alreadyRequested) { return false };

    let displayName = switch (profiles.get(caller)) {
      case (null) { "" };
      case (?profile) { profile.displayName };
    };

    let newRequest : FriendRequest = {
      from = caller;
      displayName;
    };

    incomingRequests.add(newRequest);
    friendRequests.add(to, incomingRequests);
    true;
  };

  public shared ({ caller }) func respondFriendRequest(from : Principal, accept : Bool) : async () {
    ensureRegistered(caller);

    let incomingRequests = switch (friendRequests.get(caller)) {
      case (null) { List.empty<FriendRequest>() };
      case (?list) { list };
    };

    let filteredRequests = incomingRequests.filter(func(r) { r.from != from });
    friendRequests.add(caller, filteredRequests);

    if (accept) {
      let callerFriends = switch (friends.get(caller)) {
        case (null) { List.empty<Principal>() };
        case (?list) { list };
      };
      callerFriends.add(from);
      friends.add(caller, callerFriends);

      let fromFriends = switch (friends.get(from)) {
        case (null) { List.empty<Principal>() };
        case (?list) { list };
      };
      fromFriends.add(caller);
      friends.add(from, fromFriends);
    };
  };

  public query ({ caller }) func getIncomingRequests() : async [FriendRequest] {
    if (caller.isAnonymous()) { return [] };

    switch (friendRequests.get(caller)) {
      case (null) { [] };
      case (?requests) { requests.toArray() };
    };
  };

  public query ({ caller }) func getFriends() : async [(Principal, UserProfile)] {
    if (caller.isAnonymous()) { return [] };

    let callerFriends = switch (friends.get(caller)) {
      case (null) { List.empty<Principal>() };
      case (?list) { list };
    };

    let friendsArray = callerFriends.toArray();
    friendsArray.map(
      func(p) {
        let profile = switch (profiles.get(p)) {
          case (null) {
            {
              displayName = "";
              totalMinutes = 0;
              sessionsCompleted = 0;
            };
          };
          case (?profile) { profile };
        };
        (p, profile);
      }
    );
  };

  public query ({ caller }) func getFriendStats(friend : Principal) : async UserProfile {
    ensureRegistered(caller);

    let callerFriends = switch (friends.get(caller)) {
      case (null) { List.empty<Principal>() };
      case (?list) { list };
    };

    let isFriend = callerFriends.any(func(p) { p == friend });
    if (not isFriend) {
      Runtime.trap("Not a friend");
    };

    switch (profiles.get(friend)) {
      case (null) { Runtime.trap("Friend has no profile") };
      case (?profile) { profile };
    };
  };

  // Motivation - public access allowed for guests
  public query ({ caller }) func getMotivationalQuotes() : async [Text] {
    motivationalQuotes;
  };

  // StudyFlow New Features
  public shared ({ caller }) func addSubject(name : Text) : async () {
    ensureRegistered(caller);
    let userSubjects = switch (subjects.get(caller)) {
      case (null) { List.empty<Text>() };
      case (?list) { list };
    };

    if (userSubjects.any(func(subject) { subject == name })) {
      Runtime.trap("Subject already exists");
    };

    userSubjects.add(name);
    subjects.add(caller, userSubjects);
  };

  public shared ({ caller }) func removeSubject(name : Text) : async () {
    ensureRegistered(caller);

    let userSubjects = switch (subjects.get(caller)) {
      case (null) { List.empty<Text>() };
      case (?list) { list };
    };

    let updatedSubjects = userSubjects.filter(func(subject) { subject != name });
    subjects.add(caller, updatedSubjects);
  };

  public query ({ caller }) func getSubjects() : async [Text] {
    switch (subjects.get(caller)) {
      case (null) { [] };
      case (?userSubjects) { userSubjects.toArray() };
    };
  };

  public shared ({ caller }) func logSubjectProgress(subject : Text, minutes : Nat) : async () {
    ensureRegistered(caller);

    let userProgress = switch (subjectProgress.get(caller)) {
      case (null) { List.empty<SubjectProgress>() };
      case (?list) { list };
    };

    let existing = userProgress.toArray().find(func(p) { p.subject == subject });

    let updatedProgress = switch (existing) {
      case (null) {
        let newProg : SubjectProgress = {
          subject;
          totalMinutes = minutes;
        };
        userProgress.add(newProg);
        userProgress;
      };
      case (?_) {
        userProgress.map<SubjectProgress, SubjectProgress>(
          func(prog) {
            if (prog.subject == subject) { { prog with totalMinutes = prog.totalMinutes + minutes } } else {
              prog;
            };
          }
        );
      };
    };

    subjectProgress.add(caller, updatedProgress);
  };

  public shared ({ caller }) func logMCQ(subject : Text, attempted : Nat, correct : Nat) : async () {
    ensureRegistered(caller);

    let userStats = switch (mcqStats.get(caller)) {
      case (null) { List.empty<MCQStats>() };
      case (?list) { list };
    };

    let existing = userStats.toArray().find(func(s) { s.subject == subject });

    let updatedStats = switch (existing) {
      case (null) {
        let newStats : MCQStats = {
          subject;
          attempted;
          correct;
        };
        userStats.add(newStats);
        userStats;
      };
      case (?_) {
        userStats.map<MCQStats, MCQStats>(
          func(stat) {
            if (stat.subject == subject) {
              {
                stat with
                attempted = stat.attempted + attempted;
                correct = stat.correct + correct;
              };
            } else {
              stat;
            };
          }
        );
      };
    };

    mcqStats.add(caller, updatedStats);
  };

  public query ({ caller }) func getSubjectProgress() : async [SubjectProgress] {
    switch (subjectProgress.get(caller)) {
      case (null) { [] };
      case (?userProgress) { userProgress.toArray() };
    };
  };

  public query ({ caller }) func getMCQStats() : async [MCQStats] {
    switch (mcqStats.get(caller)) {
      case (null) { [] };
      case (?userStats) { userStats.toArray() };
    };
  };

  // Admin function to assign roles
  public shared ({ caller }) func assignRole(user : Principal, role : AccessControl.UserRole) : async () {
    AccessControl.assignRole(accessControlState, caller, user, role);
  };
};
