import { useState } from "react";
import { Star, Copy, MoreVertical, Edit, Trash2, FolderOpen, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useSnippets } from "@/hooks/use-snippets";
import { useFolders } from "@/hooks/use-folders";
import type { Snippet } from "@shared/schema";

interface SnippetCardProps {
  snippet: Snippet;
  onEdit: (snippet: Snippet) => void;
  showRestore?: boolean;
}

export function SnippetCard({ snippet, onEdit, showRestore = false }: SnippetCardProps) {
  const { toast } = useToast();
  const { toggleFavorite, deleteSnippet, restoreSnippet, updateSnippet } = useSnippets();
  const { data: folders = [] } = useFolders();
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState(snippet.folderId || "none");

  const formatDate = (date: Date | string | null) => {
    if (!date) return "Unknown";
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
      Math.ceil((dateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      "day"
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      toast({
        title: "Success",
        description: "Snippet copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy snippet",
        variant: "destructive",
      });
    }
  };

  const handleToggleFavorite = async () => {
    try {
      await toggleFavorite.mutateAsync(snippet.id);
      toast({
        title: "Success",
        description: snippet.isFavorite ? "Removed from favorites" : "Added to favorites",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update favorite status",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSnippet.mutateAsync(snippet.id);
      toast({
        title: "Success",
        description: "Snippet moved to trash",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete snippet",
        variant: "destructive",
      });
    }
  };

  const handleRestore = async () => {
    try {
      await restoreSnippet.mutateAsync(snippet.id);
      toast({
        title: "Success",
        description: "Snippet restored successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to restore snippet",
        variant: "destructive",
      });
    }
  };

  const handleMoveToFolder = async () => {
    try {
      const folderId = selectedFolderId === "none" ? null : selectedFolderId;
      await updateSnippet.mutateAsync({
        id: snippet.id,
        data: { folderId }
      });
      
      setIsMoveDialogOpen(false);
      const folderName = folderId ? folders.find((f: any) => f.id === folderId)?.name : "No folder";
      toast({
        title: "Success",
        description: `Snippet moved to ${folderName}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to move snippet",
        variant: "destructive",
      });
    }
  };

  const getLanguageIcon = (language: string) => {
    const icons: Record<string, string> = {
      javascript: "🟨",
      typescript: "🔷",
      python: "🐍",
      java: "☕",
      css: "🎨",
      html: "📄",
      react: "⚛️",
      vue: "💚",
      angular: "🅰️",
      php: "🐘",
      ruby: "💎",
      go: "🐹",
      rust: "🦀",
      cpp: "⚙️",
      csharp: "📘",
    };
    return icons[language.toLowerCase()] || "📄";
  };

  return (
    <div className="snippet-card rounded-2xl border hover-lift animate-fade-in overflow-hidden theme-transition">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-foreground mb-2 truncate">
              {snippet.title}
            </h3>
            {snippet.description && (
              <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2">
                {snippet.description}
              </p>
            )}
          </div>
          <div className="flex items-center space-x-2 ml-4 flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={handleToggleFavorite}
              data-testid={`button-favorite-${snippet.id}`}
            >
              <Star
                className={`h-4 w-4 ${
                  snippet.isFavorite 
                    ? "text-yellow-500 fill-yellow-500" 
                    : "text-muted-foreground"
                }`}
              />
            </Button>
            
            {showRestore ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={handleRestore}
                data-testid={`button-restore-${snippet.id}`}
              >
                <RotateCcw className="h-4 w-4 text-muted-foreground" />
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    data-testid={`button-menu-${snippet.id}`}
                  >
                    <MoreVertical className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEdit(snippet)} data-testid={`menu-edit-${snippet.id}`}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Snippet
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => setIsMoveDialogOpen(true)}
                    data-testid={`menu-move-${snippet.id}`}
                  >
                    <FolderOpen className="w-4 h-4 mr-2" />
                    Move to Folder
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={handleDelete}
                    className="text-destructive focus:text-destructive"
                    data-testid={`menu-delete-${snippet.id}`}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Snippet
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* Code Preview */}
        <div className="code-block rounded-xl p-4 mb-4 overflow-hidden">
          <pre className="text-sm text-foreground font-mono leading-relaxed overflow-x-auto">
            <code className="whitespace-pre-wrap break-words">
              {snippet.code.length > 200 
                ? `${snippet.code.substring(0, 200)}...` 
                : snippet.code
              }
            </code>
          </pre>
        </div>

        {/* Tags and Language */}
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {snippet.tags && snippet.tags.map((tag) => (
              <Badge 
                key={tag} 
                variant="secondary" 
                className="text-xs bg-primary/10 text-primary border-primary/20"
                data-testid={`tag-${tag}`}
              >
                {tag}
              </Badge>
            ))}
          </div>
          <div className="flex items-center text-xs text-muted-foreground ml-4">
            <span className="mr-1.5">{getLanguageIcon(snippet.language)}</span>
            <span>{snippet.language}</span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-6 py-4 bg-muted/30 border-t border-border flex items-center justify-between">
        <div className="flex items-center text-xs text-muted-foreground">
          <span>Last modified: {formatDate(snippet.updatedAt || snippet.createdAt)}</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopy}
          data-testid={`button-copy-${snippet.id}`}
        >
          <Copy className="w-4 h-4 mr-1.5" />
          Copy
        </Button>
      </div>

      {/* Move to Folder Dialog */}
      <Dialog open={isMoveDialogOpen} onOpenChange={setIsMoveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move Snippet to Folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="folder-select">Select Folder</Label>
              <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
                <SelectTrigger data-testid="select-move-folder">
                  <SelectValue placeholder="Select a folder" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No folder</SelectItem>
                  {folders.map((folder: any) => (
                    <SelectItem key={folder.id} value={folder.id}>
                      {folder.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setIsMoveDialogOpen(false)}
                data-testid="button-cancel-move"
              >
                Cancel
              </Button>
              <Button
                onClick={handleMoveToFolder}
                data-testid="button-confirm-move"
              >
                Move Snippet
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
