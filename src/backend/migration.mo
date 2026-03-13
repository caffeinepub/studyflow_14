import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";

module {
  type OldActor = {
    sessions : Map.Map<Principal, Map.Map<Nat, { subject : Text; scheduledDate : Int; durationMinutes : Nat; completed : Bool; notes : ?Text }>>;
    stats : Map.Map<Principal, Map.Map<Text, { date : Text; totalMinutes : Nat }>>;
    profiles : Map.Map<Principal, { displayName : Text; totalMinutes : Nat; sessionsCompleted : Nat }>;
    friends : Map.Map<Principal, List.List<Principal>>;
    friendRequests : Map.Map<Principal, List.List<{ from : Principal; displayName : Text }>>;
    sessionIdCounter : Nat;
  };

  type NewActor = {
    sessions : Map.Map<Principal, Map.Map<Nat, { subject : Text; scheduledDate : Int; durationMinutes : Nat; completed : Bool; notes : ?Text }>>;
    stats : Map.Map<Principal, Map.Map<Text, { date : Text; totalMinutes : Nat }>>;
    profiles : Map.Map<Principal, { displayName : Text; totalMinutes : Nat; sessionsCompleted : Nat }>;
    friends : Map.Map<Principal, List.List<Principal>>;
    friendRequests : Map.Map<Principal, List.List<{ from : Principal; displayName : Text }>>;
    sessionIdCounter : Nat;
    // New fields for extended functionality
    subjects : Map.Map<Principal, List.List<Text>>;
    subjectProgress : Map.Map<Principal, List.List<{ subject : Text; totalMinutes : Nat }>>;
    mcqStats : Map.Map<Principal, List.List<{ subject : Text; attempted : Nat; correct : Nat }>>;
  };

  public func run(old : OldActor) : NewActor {
    {
      old with
      subjects = Map.empty<Principal, List.List<Text>>();
      subjectProgress = Map.empty<Principal, List.List<{ subject : Text; totalMinutes : Nat }>>();
      mcqStats = Map.empty<Principal, List.List<{ subject : Text; attempted : Nat; correct : Nat }>>();
    };
  };
};
