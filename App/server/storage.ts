import { type Folder, type InsertFolder, type Snippet, type InsertSnippet } from "@shared/schema";
import { randomUUID } from "crypto";
import { SQLiteStorage } from "./sqlite-storage";

export interface IStorage {
  // Folders
  getFolders(): Promise<Folder[]>;
  createFolder(folder: InsertFolder): Promise<Folder>;
  updateFolder(id: string, folder: Partial<InsertFolder>): Promise<Folder | undefined>;
  deleteFolder(id: string): Promise<boolean>;

  // Snippets
  getSnippets(filters?: {
    folderId?: string;
    isFavorite?: boolean;
    isDeleted?: boolean;
    tags?: string[];
    search?: string;
  }): Promise<Snippet[]>;
  getSnippet(id: string): Promise<Snippet | undefined>;
  createSnippet(snippet: InsertSnippet): Promise<Snippet>;
  updateSnippet(id: string, snippet: Partial<InsertSnippet>): Promise<Snippet | undefined>;
  deleteSnippet(id: string): Promise<boolean>;
  restoreSnippet(id: string): Promise<boolean>;
  toggleFavorite(id: string): Promise<Snippet | undefined>;
}

export class MemStorage implements IStorage {
  private folders: Map<string, Folder> = new Map();
  private snippets: Map<string, Snippet> = new Map();

  constructor() {
    // Initialize with some default folders for demo
    this.createDefaultData();
  }

  private async createDefaultData() {
    // Create default folders
    const reactFolder = await this.createFolder({ name: "React Components" });
    const pythonFolder = await this.createFolder({ name: "Python Scripts" });
    const cssFolder = await this.createFolder({ name: "CSS Utilities" });
    await this.createFolder({ name: "Node.js Helpers" });
  }

  async getFolders(): Promise<Folder[]> {
    return Array.from(this.folders.values());
  }

  async createFolder(insertFolder: InsertFolder): Promise<Folder> {
    const id = randomUUID();
    const folder: Folder = {
      ...insertFolder,
      id,
      createdAt: new Date(),
    };
    this.folders.set(id, folder);
    return folder;
  }

  async updateFolder(id: string, folderUpdate: Partial<InsertFolder>): Promise<Folder | undefined> {
    const folder = this.folders.get(id);
    if (!folder) return undefined;

    const updatedFolder = { ...folder, ...folderUpdate };
    this.folders.set(id, updatedFolder);
    return updatedFolder;
  }

  async deleteFolder(id: string): Promise<boolean> {
    // Move all snippets from this folder to no folder
    const snippetsArray = Array.from(this.snippets.values());
    for (const snippet of snippetsArray) {
      if (snippet.folderId === id) {
        await this.updateSnippet(snippet.id, { folderId: null });
      }
    }
    return this.folders.delete(id);
  }

  async getSnippets(filters?: {
    folderId?: string;
    isFavorite?: boolean;
    isDeleted?: boolean;
    tags?: string[];
    search?: string;
  }): Promise<Snippet[]> {
    let snippets = Array.from(this.snippets.values());

    if (filters) {
      if (filters.folderId !== undefined) {
        snippets = snippets.filter(s => s.folderId === filters.folderId);
      }
      if (filters.isFavorite !== undefined) {
        snippets = snippets.filter(s => s.isFavorite === filters.isFavorite);
      }
      if (filters.isDeleted !== undefined) {
        snippets = snippets.filter(s => s.isDeleted === filters.isDeleted);
      }
      if (filters.tags && filters.tags.length > 0) {
        snippets = snippets.filter(s => 
          filters.tags!.some(tag => s.tags && s.tags.includes(tag))
        );
      }
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        snippets = snippets.filter(s => 
          s.title.toLowerCase().includes(searchTerm) ||
          s.description?.toLowerCase().includes(searchTerm) ||
          s.code.toLowerCase().includes(searchTerm) ||
          (s.tags && s.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
        );
      }
    }

    return snippets.sort((a, b) => 
      new Date(b.updatedAt || b.createdAt!).getTime() - 
      new Date(a.updatedAt || a.createdAt!).getTime()
    );
  }

  async getSnippet(id: string): Promise<Snippet | undefined> {
    return this.snippets.get(id);
  }

  async createSnippet(insertSnippet: InsertSnippet): Promise<Snippet> {
    const id = randomUUID();
    const now = new Date();
    const snippet: Snippet = {
      ...insertSnippet,
      id,
      description: insertSnippet.description || null,
      folderId: insertSnippet.folderId || null,
      tags: insertSnippet.tags || [],
      isFavorite: insertSnippet.isFavorite || false,
      isDeleted: insertSnippet.isDeleted || false,
      createdAt: now,
      updatedAt: now,
    };
    this.snippets.set(id, snippet);
    return snippet;
  }

  async updateSnippet(id: string, snippetUpdate: Partial<InsertSnippet>): Promise<Snippet | undefined> {
    const snippet = this.snippets.get(id);
    if (!snippet) return undefined;

    const updatedSnippet = {
      ...snippet,
      ...snippetUpdate,
      updatedAt: new Date(),
    };
    this.snippets.set(id, updatedSnippet);
    return updatedSnippet;
  }

  async deleteSnippet(id: string): Promise<boolean> {
    const snippet = this.snippets.get(id);
    if (!snippet) return false;

    const updatedSnippet = {
      ...snippet,
      isDeleted: true,
      updatedAt: new Date(),
    };
    this.snippets.set(id, updatedSnippet);
    return true;
  }

  async restoreSnippet(id: string): Promise<boolean> {
    const snippet = this.snippets.get(id);
    if (!snippet) return false;

    const updatedSnippet = {
      ...snippet,
      isDeleted: false,
      updatedAt: new Date(),
    };
    this.snippets.set(id, updatedSnippet);
    return true;
  }

  async toggleFavorite(id: string): Promise<Snippet | undefined> {
    const snippet = this.snippets.get(id);
    if (!snippet) return undefined;

    const updatedSnippet = {
      ...snippet,
      isFavorite: !snippet.isFavorite,
      updatedAt: new Date(),
    };
    this.snippets.set(id, updatedSnippet);
    return updatedSnippet;
  }
}

// Choose storage implementation
// For development: use MemStorage for quick testing
// For production: use SQLiteStorage for persistence and performance
export const storage = process.env.NODE_ENV === 'production' 
  ? new SQLiteStorage() 
  : new SQLiteStorage(); // Using SQLite for both dev and prod now
