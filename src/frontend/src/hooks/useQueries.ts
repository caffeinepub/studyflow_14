import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StudySession } from "../backend.d";
import { useActor } from "./useActor";

export function useGetAllSessions() {
  const { actor, isFetching } = useActor();
  return useQuery<Array<[bigint, StudySession]>>({
    queryKey: ["sessions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllSessions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllStats() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allStats"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllStats();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetDailyStats(date: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["dailyStats", date],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getDailyStats(date);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMotivationalQuotes() {
  const { actor, isFetching } = useActor();
  return useQuery<string[]>({
    queryKey: ["quotes"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMotivationalQuotes();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateSession() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      subject: string;
      scheduledDate: bigint;
      durationMinutes: bigint;
      notes: string | null;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.createSession(
        data.subject,
        data.scheduledDate,
        data.durationMinutes,
        data.notes,
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}

export function useUpdateSession() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      session,
    }: {
      id: bigint;
      session: StudySession;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateSession(id, session);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}

export function useDeleteSession() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("No actor");
      return actor.deleteSession(id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}

export function useUpdateDailyStats() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      date,
      minutes,
    }: {
      date: string;
      minutes: bigint;
    }) => {
      if (!actor) throw new Error("No actor");
      return actor.updateDailyStats(date, minutes);
    },
    onSuccess: (_data, { date }) =>
      queryClient.invalidateQueries({ queryKey: ["dailyStats", date] }),
  });
}
