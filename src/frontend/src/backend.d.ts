import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface FriendRequest {
    displayName: string;
    from: Principal;
}
export interface MCQStats {
    attempted: bigint;
    subject: string;
    correct: bigint;
}
export interface StudySession {
    subject: string;
    scheduledDate: bigint;
    completed: boolean;
    durationMinutes: bigint;
    notes?: string;
}
export interface SubjectProgress {
    subject: string;
    totalMinutes: bigint;
}
export interface UserProfile {
    displayName: string;
    sessionsCompleted: bigint;
    totalMinutes: bigint;
}
export interface StudyStat {
    date: string;
    totalMinutes: bigint;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addSubject(name: string): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    assignRole(user: Principal, role: UserRole): Promise<void>;
    createSession(subject: string, scheduledDate: bigint, durationMinutes: bigint, notes: string | null): Promise<bigint>;
    deleteSession(id: bigint): Promise<void>;
    getAllSessions(): Promise<Array<[bigint, StudySession]>>;
    getAllStats(): Promise<Array<StudyStat>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getDailyStats(date: string): Promise<StudyStat>;
    getFriendStats(friend: Principal): Promise<UserProfile>;
    getFriends(): Promise<Array<[Principal, UserProfile]>>;
    getIncomingRequests(): Promise<Array<FriendRequest>>;
    getMCQStats(): Promise<Array<MCQStats>>;
    getMotivationalQuotes(): Promise<Array<string>>;
    getMyProfile(): Promise<UserProfile | null>;
    getSession(id: bigint): Promise<StudySession>;
    getSubjectProgress(): Promise<Array<SubjectProgress>>;
    getSubjects(): Promise<Array<string>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    logMCQ(subject: string, attempted: bigint, correct: bigint): Promise<void>;
    logSubjectProgress(subject: string, minutes: bigint): Promise<void>;
    removeSubject(name: string): Promise<void>;
    respondFriendRequest(from: Principal, accept: boolean): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    sendFriendRequest(to: Principal): Promise<boolean>;
    setDisplayName(name: string): Promise<void>;
    updateDailyStats(date: string, minutes: bigint): Promise<void>;
    updateSession(id: bigint, updatedSession: StudySession): Promise<void>;
}
