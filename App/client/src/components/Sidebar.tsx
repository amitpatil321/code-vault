import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Plus, Search, Ungroup, Star, Trash2, Folder, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useSnippets } from "@/hooks/use-snippets";
import { useFolders } from "@/hooks/use-folders";
import { useToast } from "@/hooks/use-toast";

export function Sidebar() {
  const [location] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  
  const { data: snippets = [] } = useSnippets({ search: searchQuery });
  const { data: folders = [], createFolder } = useFolders();
  const { toast } = useToast();

  const allSnippets = snippets.filter((s: any) => !s.isDeleted);
  const favoriteSnippets = snippets.filter((s: any) => s.isFavorite && !s.isDeleted);
  const trashedSnippets = snippets.filter((s: any) => s.isDeleted);

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    
    try {
      await createFolder.mutateAsync({ name: newFolderName.trim() });
      setNewFolderName("");
      setIsCreateFolderOpen(false);
      toast({
        title: "Success",
        description: "Folder created successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create folder",
        variant: "destructive",
      });
    }
  };

  const handleExport = () => {
    const data = {
      folders,
      snippets: allSnippets,
      exportDate: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `snippetvault-export-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Success",
      description: "Data exported successfully",
    });
  };

  const isActive = (path: string) => location === path;

  return (
    <div className="w-80 sidebar-bg border-r theme-transition flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
            <Ungroup className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">SnippetVault</h1>
            <p className="text-sm text-muted-foreground">Code Snippet Manager</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            type="text"
            placeholder="Search snippets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-muted/50 border-border focus:ring-primary"
            data-testid="search-snippets"
          />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-2 overflow-y-auto">
        {/* Platform Section */}
        <div className="mb-6">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-2">
            Platform
          </h3>
          <ul className="space-y-1">
            <li>
              <Link href="/">
                <a
                  className={`flex items-center px-3 py-2.5 rounded-xl transition-colors group ${
                    isActive("/")
                      ? "bg-primary/10 text-primary border-l-4 border-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                  data-testid="nav-all-snippets"
                >
                  <Ungroup className="w-5 h-5 mr-3" />
                  <span className="font-medium">All Snippets</span>
                  <span className="ml-auto bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-xs font-medium">
                    {allSnippets.length}
                  </span>
                </a>
              </Link>
            </li>
            <li>
              <Link href="/favorites">
                <a
                  className={`flex items-center px-3 py-2.5 rounded-xl transition-colors group ${
                    isActive("/favorites")
                      ? "bg-primary/10 text-primary border-l-4 border-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                  data-testid="nav-favorites"
                >
                  <Star className="w-5 h-5 mr-3" />
                  <span className="font-medium">Favorites</span>
                  <span className="ml-auto bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-xs font-medium">
                    {favoriteSnippets.length}
                  </span>
                </a>
              </Link>
            </li>
            <li>
              <Link href="/trash">
                <a
                  className={`flex items-center px-3 py-2.5 rounded-xl transition-colors group ${
                    isActive("/trash")
                      ? "bg-primary/10 text-primary border-l-4 border-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                  data-testid="nav-trash"
                >
                  <Trash2 className="w-5 h-5 mr-3" />
                  <span className="font-medium">Trash</span>
                  <span className="ml-auto bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-xs font-medium">
                    {trashedSnippets.length}
                  </span>
                </a>
              </Link>
            </li>
          </ul>
        </div>

        {/* Folders Section */}
        <div>
          <div className="flex items-center justify-between mb-3 px-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Folders
            </h3>
            <Dialog open={isCreateFolderOpen} onOpenChange={setIsCreateFolderOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-accent"
                  data-testid="button-create-folder"
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Folder</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="folder-name">Folder Name</Label>
                    <Input
                      id="folder-name"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Enter folder name..."
                      data-testid="input-folder-name"
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="outline"
                      onClick={() => setIsCreateFolderOpen(false)}
                      data-testid="button-cancel-folder"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreateFolder}
                      disabled={!newFolderName.trim()}
                      data-testid="button-save-folder"
                    >
                      Create Folder
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          <ul className="space-y-1">
            {folders.map((folder: any) => {
              const folderSnippets = allSnippets.filter((s: any) => s.folderId === folder.id);
              return (
                <li key={folder.id}>
                  <Link href={`/folder/${folder.id}`}>
                    <a
                      className={`flex items-center px-3 py-2.5 rounded-xl transition-colors group ${
                        location.startsWith(`/folder/${folder.id}`)
                          ? "bg-primary/10 text-primary border-l-4 border-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      }`}
                      data-testid={`nav-folder-${folder.id}`}
                    >
                      <Folder className="w-5 h-5 mr-3" />
                      <span className="font-medium truncate">{folder.name}</span>
                      <span className="ml-auto bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-xs font-medium">
                        {folderSnippets.length}
                      </span>
                    </a>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t border-border">
        <Button
          variant="outline"
          className="w-full"
          onClick={handleExport}
          data-testid="button-export-data"
        >
          <Download className="w-4 h-4 mr-2" />
          Export Data
        </Button>
      </div>
    </div>
  );
}
