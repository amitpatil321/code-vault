import { useState } from "react";
import { useParams } from "wouter";
import { Plus, Grid3X3, List, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SnippetCard } from "@/components/SnippetCard";
import { SnippetEditor } from "@/components/SnippetEditor";
import { useTheme } from "@/components/ThemeProvider";
import { useSnippets } from "@/hooks/use-snippets";
import { useFolders } from "@/hooks/use-folders";
import type { Snippet } from "@shared/schema";

export default function Dashboard() {
  const params = useParams();
  const { colorTheme, setTheme, setColorTheme } = useTheme();
  
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<Snippet | undefined>();

  // Determine current view
  const isTrashView = window.location.pathname === "/trash";
  const isFavoritesView = window.location.pathname === "/favorites";
  const currentFolderId = params.folderId;

  const filters = {
    folderId: currentFolderId,
    isFavorite: isFavoritesView ? true : undefined,
    isDeleted: isTrashView ? true : undefined,
    tags: selectedTags.length > 0 ? selectedTags : undefined,
  };

  const { data: snippets = [] } = useSnippets(filters);
  const { data: folders = [] } = useFolders();

  // Get current folder info
  const currentFolder = currentFolderId 
    ? folders.find((f: any) => f.id === currentFolderId)
    : null;

  // Get all unique tags from snippets
  const allTags = Array.from(
    new Set(snippets.flatMap((snippet: any) => snippet.tags || []))
  ).sort();

  const getPageTitle = () => {
    if (isTrashView) return "Trash";
    if (isFavoritesView) return "Favorites";
    if (currentFolder) return currentFolder.name;
    return "All Snippets";
  };

  const getPageDescription = () => {
    const count = snippets.length;
    if (isTrashView) return `${count} deleted snippets`;
    if (isFavoritesView) return `${count} favorite snippets`;
    if (currentFolder) return `${count} snippets in this folder`;
    return `${count} total snippets`;
  };

  const handleEditSnippet = (snippet: Snippet) => {
    setEditingSnippet(snippet);
    setIsEditorOpen(true);
  };

  const handleCreateSnippet = () => {
    setEditingSnippet(undefined);
    setIsEditorOpen(true);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Theme Selector */}
      <div className="fixed top-4 right-4 z-50 flex items-center space-x-2">
        <div className="flex items-center bg-card rounded-full p-1 shadow-lg border border-border">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={() => setTheme("light")}
            data-testid="button-theme-light"
          >
            ☀️
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={() => setTheme("dark")}
            data-testid="button-theme-dark"
          >
            🌙
          </Button>
        </div>
        
        <div className="flex items-center bg-card rounded-full p-1 shadow-lg border border-border">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full h-8 w-8 p-0"
            onClick={() => setColorTheme("indigo")}
            data-testid="button-color-indigo"
          >
            <div className="w-4 h-4 rounded-full bg-indigo-500" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full h-8 w-8 p-0"
            onClick={() => setColorTheme("purple")}
            data-testid="button-color-purple"
          >
            <div className="w-4 h-4 rounded-full bg-purple-500" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full h-8 w-8 p-0"
            onClick={() => setColorTheme("emerald")}
            data-testid="button-color-emerald"
          >
            <div className="w-4 h-4 rounded-full bg-emerald-500" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full h-8 w-8 p-0"
            onClick={() => setColorTheme("rose")}
            data-testid="button-color-rose"
          >
            <div className="w-4 h-4 rounded-full bg-rose-500" />
          </Button>
        </div>
      </div>

      {/* Header Bar */}
      <div className="bg-card border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">{getPageTitle()}</h2>
            <p className="text-muted-foreground mt-1">{getPageDescription()}</p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex items-center bg-muted rounded-xl p-1">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                className="rounded-lg"
                onClick={() => setViewMode("grid")}
                data-testid="button-view-grid"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                className="rounded-lg"
                onClick={() => setViewMode("list")}
                data-testid="button-view-list"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            {!isTrashView && (
              <Button
                onClick={handleCreateSnippet}
                className="bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90"
                data-testid="button-create-snippet"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Snippet
              </Button>
            )}
          </div>
        </div>

        {/* Filter Tags */}
        {allTags.length > 0 && (
          <div className="flex items-center space-x-2 mt-4">
            <span className="text-sm text-muted-foreground">Filter by tags:</span>
            <div className="flex flex-wrap gap-2">
              {allTags.slice(0, 10).map((tag: any) => (
                <Badge
                  key={tag}
                  variant={selectedTags.includes(tag) ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/20 transition-colors"
                  onClick={() => toggleTag(tag)}
                  data-testid={`filter-tag-${tag}`}
                >
                  {tag}
                </Badge>
              ))}
              {selectedTags.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-muted-foreground"
                  onClick={() => setSelectedTags([])}
                  data-testid="button-clear-filters"
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Snippets Content */}
      <div className="flex-1 p-8 overflow-y-auto">
        {snippets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="text-muted-foreground text-lg mb-2">
              {selectedTags.length > 0 ? "No snippets match your filters" : "No snippets found"}
            </div>
            <p className="text-muted-foreground text-sm mb-4">
              {isTrashView 
                ? "Your trash is empty" 
                : selectedTags.length > 0 
                  ? "Try removing some tag filters or create a new snippet"
                  : "Start by creating your first code snippet"
              }
            </p>
            {!isTrashView && (
              <Button onClick={handleCreateSnippet} data-testid="button-create-first-snippet">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Snippet
              </Button>
            )}
          </div>
        ) : (
          <div className={
            viewMode === "grid" 
              ? "grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" 
              : "space-y-4"
          }>
            {snippets.map((snippet: any) => (
              <SnippetCard
                key={snippet.id}
                snippet={snippet}
                onEdit={handleEditSnippet}
                showRestore={isTrashView}
              />
            ))}
          </div>
        )}
      </div>

      {/* Snippet Editor Dialog */}
      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingSnippet ? "Edit Snippet" : "Create New Snippet"}
            </DialogTitle>
          </DialogHeader>
          <SnippetEditor
            snippet={editingSnippet}
            onClose={() => setIsEditorOpen(false)}
            onSave={() => setIsEditorOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
