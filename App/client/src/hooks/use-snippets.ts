import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Snippet, InsertSnippet } from "@shared/schema";

interface SnippetFilters {
  folderId?: string;
  isFavorite?: boolean;
  isDeleted?: boolean;
  tags?: string[];
  search?: string;
}

export function useSnippets(filters: SnippetFilters = {}) {
  const queryClient = useQueryClient();

  const snippetsQuery = useQuery({
    queryKey: ["api", "snippets", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      
      if (filters.folderId) params.append("folderId", filters.folderId);
      if (filters.isFavorite !== undefined) params.append("isFavorite", filters.isFavorite.toString());
      if (filters.isDeleted !== undefined) params.append("isDeleted", filters.isDeleted.toString());
      if (filters.tags?.length) params.append("tags", filters.tags.join(","));
      if (filters.search) params.append("search", filters.search);

      const response = await fetch(`/api/snippets?${params}`);
      if (!response.ok) throw new Error("Failed to fetch snippets");
      return response.json() as Promise<Snippet[]>;
    },
  });

  const createSnippet = useMutation({
    mutationFn: async (data: InsertSnippet) => {
      const response = await apiRequest("POST", "/api/snippets", data);
      return response.json() as Promise<Snippet>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "snippets"] });
    },
  });

  const updateSnippet = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertSnippet> }) => {
      const response = await apiRequest("PUT", `/api/snippets/${id}`, data);
      return response.json() as Promise<Snippet>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "snippets"] });
    },
  });

  const deleteSnippet = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/snippets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "snippets"] });
    },
  });

  const restoreSnippet = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/snippets/${id}/restore`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "snippets"] });
    },
  });

  const toggleFavorite = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("POST", `/api/snippets/${id}/favorite`);
      return response.json() as Promise<Snippet>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api", "snippets"] });
    },
  });

  return {
    data: snippetsQuery.data,
    isLoading: snippetsQuery.isLoading,
    error: snippetsQuery.error,
    createSnippet,
    updateSnippet,
    deleteSnippet,
    restoreSnippet,
    toggleFavorite,
  };
}
