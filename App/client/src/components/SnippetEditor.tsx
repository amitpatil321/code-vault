import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFolders } from "@/hooks/use-folders";
import { useSnippets } from "@/hooks/use-snippets";
import { useToast } from "@/hooks/use-toast";
import type { Snippet } from "@shared/schema";
import { X } from "lucide-react";
import { useState } from "react";

interface SnippetEditorProps {
  snippet?: Snippet;
  onClose: () => void;
  onSave?: () => void;
}

const LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "java",
  "css",
  "html",
  "react",
  "vue",
  "angular",
  "php",
  "ruby",
  "go",
  "rust",
  "cpp",
  "csharp",
  "json",
  "yaml",
  "sql",
  "bash",
  "other",
];

export function SnippetEditor({
  snippet,
  onClose,
  onSave,
}: SnippetEditorProps) {
  const [title, setTitle] = useState(snippet?.title || "");
  const [description, setDescription] = useState(snippet?.description || "");
  const [code, setCode] = useState(snippet?.code || "");
  const [language, setLanguage] = useState(snippet?.language || "javascript");
  const [folderId, setFolderId] = useState(snippet?.folderId || "none");
  const [tags, setTags] = useState<string[]>(snippet?.tags || []);
  const [tagInput, setTagInput] = useState("");

  const { toast } = useToast();
  const { createSnippet, updateSnippet } = useSnippets();
  const { data: folders = [] } = useFolders();

  const isEditing = !!snippet;

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !code.trim()) {
      toast({
        title: "Error",
        description: "Title and code are required",
        variant: "destructive",
      });
      return;
    }

    try {
      const snippetData = {
        title: title.trim(),
        description: description.trim() || undefined,
        code: code.trim(),
        language,
        folderId: folderId === "none" ? null : folderId,
        tags,
        isFavorite: snippet?.isFavorite || false,
        isDeleted: false,
      };

      if (isEditing) {
        await updateSnippet.mutateAsync({ id: snippet.id, data: snippetData });
        toast({
          title: "Success",
          description: "Snippet updated successfully",
        });
      } else {
        await createSnippet.mutateAsync(snippetData);
        toast({
          title: "Success",
          description: "Snippet created successfully",
        });
      }

      onSave?.();
      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? "update" : "create"} snippet`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="gap-4 grid grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter snippet title..."
            data-testid="input-snippet-title"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="language">Language</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger data-testid="select-snippet-language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((lang) => (
                <SelectItem key={lang} value={lang}>
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter snippet description (optional)..."
          rows={3}
          data-testid="input-snippet-description"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="folder">Folder</Label>
        <Select value={folderId} onValueChange={setFolderId}>
          <SelectTrigger data-testid="select-snippet-folder">
            <SelectValue placeholder="Select a folder (optional)" />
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

      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="flex items-center gap-1"
            >
              {tag}
              <Button
                variant="ghost"
                size="sm"
                className="hover:bg-transparent p-0 w-4 h-4"
                onClick={() => handleRemoveTag(tag)}
                data-testid={`remove-tag-${tag}`}
              >
                <X className="w-3 h-3" />
              </Button>
            </Badge>
          ))}
        </div>
        <Input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Add tags (press Enter to add)..."
          data-testid="input-snippet-tags"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="code">Code *</Label>
        <Textarea
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste your code here..."
          rows={8}
          className="font-mono text-sm"
          data-testid="input-snippet-code"
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button
          variant="outline"
          onClick={onClose}
          data-testid="button-cancel-snippet"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={!title.trim() || !code.trim()}
          data-testid="button-save-snippet"
        >
          {isEditing ? "Update" : "Create"} Snippet
        </Button>
      </div>
    </div>
  );
}
