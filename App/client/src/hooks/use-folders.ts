import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Folder, InsertFolder } from "@shared/schema";

export function useFolders() {
  const queryClient = useQueryClient();

  const foldersQuery = useQuery({
    queryKey: ["api", "folders"],
    queryFn: async () => {
      const response = await fetch("/api/folders");
      if (!response.ok) throw new Error("Failed to fetch folders");
      return response.json() as Promise<Folder[]>;
    },
  });

  const createFolder = useMutation({
    mutationFn: async (data: InsertFolder) => {
      const response = await apiRequest("POST", "/api/folders", data);
      return response.json() as Promise<Folder>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "folders"] });
    },
  });

  const updateFolder = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertFolder> }) => {
      const response = await apiRequest("PUT", `/api/folders/${id}`, data);
      return response.json() as Promise<Folder>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "folders"] });
    },
  });

  const deleteFolder = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/folders/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "folders"] });
      queryClient.invalidateQueries({ queryKey: ["api", "snippets"] });
    },
  });

  return {
    data: foldersQuery.data,
    isLoading: foldersQuery.isLoading,
    error: foldersQuery.error,
    createFolder,
    updateFolder,
    deleteFolder,
  };
}
