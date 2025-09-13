import Database from "better-sqlite3";
import { type Folder, type InsertFolder, type Snippet, type InsertSnippet } from "@shared/schema";
import { randomUUID } from "crypto";
import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import type { IStorage } from "./storage";

export class SQLiteStorage implements IStorage {
  private db: Database.Database;

  constructor(dbPath: string = "./data/snippets.db") {
    // Ensure data directory exists
    const dataDir = join(process.cwd(), "data");
    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL"); // Write-Ahead Logging for better performance
    this.db.pragma("synchronous = NORMAL"); // Faster writes
    this.db.pragma("cache_size = 1000000"); // 1GB cache
    this.db.pragma("temp_store = MEMORY"); // Use memory for temporary tables
    
    this.initializeTables();
    this.createIndexes();
  }

  private initializeTables() {
    // Create folders table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS folders (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create snippets table with optimized structure
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS snippets (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        code TEXT NOT NULL,
        language TEXT NOT NULL,
        tags TEXT, -- JSON array as string for better compatibility
        folder_id TEXT,
        is_favorite INTEGER DEFAULT 0,
        is_deleted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (folder_id) REFERENCES folders(id)
      )
    `);

    // Create full-text search virtual table for blazing fast search
    this.db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS snippets_fts USING fts5(
        id UNINDEXED,
        title,
        description,
        code,
        tags,
        content='snippets',
        content_rowid='rowid'
      )
    `);

    // Triggers to keep FTS table in sync
    this.db.exec(`
      CREATE TRIGGER IF NOT EXISTS snippets_fts_insert AFTER INSERT ON snippets BEGIN
        INSERT INTO snippets_fts(id, title, description, code, tags)
        VALUES (new.id, new.title, new.description, new.code, new.tags);
      END;
    `);

    this.db.exec(`
      CREATE TRIGGER IF NOT EXISTS snippets_fts_delete AFTER DELETE ON snippets BEGIN
        DELETE FROM snippets_fts WHERE id = old.id;
      END;
    `);

    this.db.exec(`
      CREATE TRIGGER IF NOT EXISTS snippets_fts_update AFTER UPDATE ON snippets BEGIN
        DELETE FROM snippets_fts WHERE id = old.id;
        INSERT INTO snippets_fts(id, title, description, code, tags)
        VALUES (new.id, new.title, new.description, new.code, new.tags);
      END;
    `);
  }

  private createIndexes() {
    // Create indexes for fast filtering and sorting
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_snippets_folder_id ON snippets(folder_id)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_snippets_is_favorite ON snippets(is_favorite)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_snippets_is_deleted ON snippets(is_deleted)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_snippets_language ON snippets(language)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_snippets_updated_at ON snippets(updated_at DESC)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_snippets_composite ON snippets(is_deleted, folder_id, is_favorite)`);
  }

  // Folder methods
  async getFolders(): Promise<Folder[]> {
    const stmt = this.db.prepare("SELECT * FROM folders ORDER BY name");
    const rows = stmt.all() as any[];
    return rows.map(row => ({
      ...row,
      createdAt: new Date(row.created_at)
    }));
  }

  async createFolder(insertFolder: InsertFolder): Promise<Folder> {
    const id = randomUUID();
    const now = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO folders (id, name, created_at) 
      VALUES (?, ?, ?)
    `);
    
    stmt.run(id, insertFolder.name, now.toISOString());
    
    return {
      id,
      name: insertFolder.name,
      createdAt: now
    };
  }

  async updateFolder(id: string, folderUpdate: Partial<InsertFolder>): Promise<Folder | undefined> {
    const stmt = this.db.prepare("UPDATE folders SET name = ? WHERE id = ?");
    const result = stmt.run(folderUpdate.name, id);
    
    if (result.changes === 0) return undefined;
    
    const getStmt = this.db.prepare("SELECT * FROM folders WHERE id = ?");
    const row = getStmt.get(id) as any;
    
    return {
      ...row,
      createdAt: new Date(row.created_at)
    };
  }

  async deleteFolder(id: string): Promise<boolean> {
    const transaction = this.db.transaction(() => {
      // Move all snippets from this folder to no folder
      const updateStmt = this.db.prepare("UPDATE snippets SET folder_id = NULL WHERE folder_id = ?");
      updateStmt.run(id);
      
      // Delete the folder
      const deleteStmt = this.db.prepare("DELETE FROM folders WHERE id = ?");
      const result = deleteStmt.run(id);
      
      return result.changes > 0;
    });
    
    return transaction();
  }

  // Snippet methods
  async getSnippets(filters?: {
    folderId?: string;
    isFavorite?: boolean;
    isDeleted?: boolean;
    tags?: string[];
    search?: string;
  }): Promise<Snippet[]> {
    let query = "SELECT * FROM snippets WHERE 1=1";
    const params: any[] = [];

    // Build WHERE conditions
    if (filters) {
      if (filters.folderId !== undefined) {
        if (filters.folderId === null) {
          query += " AND folder_id IS NULL";
        } else {
          query += " AND folder_id = ?";
          params.push(filters.folderId);
        }
      }
      
      if (filters.isFavorite !== undefined) {
        query += " AND is_favorite = ?";
        params.push(filters.isFavorite ? 1 : 0);
      }
      
      if (filters.isDeleted !== undefined) {
        query += " AND is_deleted = ?";
        params.push(filters.isDeleted ? 1 : 0);
      }
      
      if (filters.tags && filters.tags.length > 0) {
        // Use JSON_EXTRACT-like functionality for tag filtering
        const tagConditions = filters.tags.map(() => "tags LIKE ?").join(" OR ");
        query += ` AND (${tagConditions})`;
        filters.tags.forEach(tag => params.push(`%"${tag}"%`));
      }
    }

    // Use FTS for search if provided
    if (filters?.search) {
      query = `
        SELECT s.* FROM snippets s
        JOIN snippets_fts fts ON s.id = fts.id
        WHERE fts MATCH ? 
        ${filters.folderId !== undefined ? (filters.folderId === null ? " AND s.folder_id IS NULL" : " AND s.folder_id = ?") : ""}
        ${filters.isFavorite !== undefined ? " AND s.is_favorite = ?" : ""}
        ${filters.isDeleted !== undefined ? " AND s.is_deleted = ?" : ""}
      `;
      
      params.unshift(`"${filters.search.replace(/"/g, '""')}"`); // Escape quotes and add at beginning
      
      // Add other filter params in correct order
      if (filters.folderId !== undefined && filters.folderId !== null) {
        params.push(filters.folderId);
      }
      if (filters.isFavorite !== undefined) {
        params.push(filters.isFavorite ? 1 : 0);
      }
      if (filters.isDeleted !== undefined) {
        params.push(filters.isDeleted ? 1 : 0);
      }
    }

    query += " ORDER BY updated_at DESC";

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params) as any[];
    
    return rows.map(row => ({
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : [],
      folderId: row.folder_id,
      isFavorite: Boolean(row.is_favorite),
      isDeleted: Boolean(row.is_deleted),
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : null
    }));
  }

  async getSnippet(id: string): Promise<Snippet | undefined> {
    const stmt = this.db.prepare("SELECT * FROM snippets WHERE id = ?");
    const row = stmt.get(id) as any;
    
    if (!row) return undefined;
    
    return {
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : [],
      folderId: row.folder_id,
      isFavorite: Boolean(row.is_favorite),
      isDeleted: Boolean(row.is_deleted),
      createdAt: new Date(row.created_at),
      updatedAt: row.updated_at ? new Date(row.updated_at) : null
    };
  }

  async createSnippet(insertSnippet: InsertSnippet): Promise<Snippet> {
    const id = randomUUID();
    const now = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO snippets (
        id, title, description, code, language, tags, folder_id,
        is_favorite, is_deleted, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      insertSnippet.title,
      insertSnippet.description || null,
      insertSnippet.code,
      insertSnippet.language,
      JSON.stringify(insertSnippet.tags || []),
      insertSnippet.folderId || null,
      insertSnippet.isFavorite ? 1 : 0,
      insertSnippet.isDeleted ? 1 : 0,
      now.toISOString(),
      now.toISOString()
    );
    
    return {
      id,
      title: insertSnippet.title,
      description: insertSnippet.description || null,
      code: insertSnippet.code,
      language: insertSnippet.language,
      tags: insertSnippet.tags || [],
      folderId: insertSnippet.folderId || null,
      isFavorite: insertSnippet.isFavorite || false,
      isDeleted: insertSnippet.isDeleted || false,
      createdAt: now,
      updatedAt: now
    };
  }

  async updateSnippet(id: string, snippetUpdate: Partial<InsertSnippet>): Promise<Snippet | undefined> {
    const updates: string[] = [];
    const params: any[] = [];
    
    Object.entries(snippetUpdate).forEach(([key, value]) => {
      if (value !== undefined) {
        if (key === 'tags') {
          updates.push("tags = ?");
          params.push(JSON.stringify(value));
        } else if (key === 'folderId') {
          updates.push("folder_id = ?");
          params.push(value);
        } else if (key === 'isFavorite') {
          updates.push("is_favorite = ?");
          params.push(value ? 1 : 0);
        } else if (key === 'isDeleted') {
          updates.push("is_deleted = ?");
          params.push(value ? 1 : 0);
        } else {
          updates.push(`${key} = ?`);
          params.push(value);
        }
      }
    });
    
    if (updates.length === 0) return undefined;
    
    updates.push("updated_at = ?");
    params.push(new Date().toISOString());
    params.push(id);
    
    const stmt = this.db.prepare(`UPDATE snippets SET ${updates.join(", ")} WHERE id = ?`);
    const result = stmt.run(...params);
    
    if (result.changes === 0) return undefined;
    
    return this.getSnippet(id);
  }

  async deleteSnippet(id: string): Promise<boolean> {
    const stmt = this.db.prepare("UPDATE snippets SET is_deleted = 1, updated_at = ? WHERE id = ?");
    const result = stmt.run(new Date().toISOString(), id);
    return result.changes > 0;
  }

  async restoreSnippet(id: string): Promise<boolean> {
    const stmt = this.db.prepare("UPDATE snippets SET is_deleted = 0, updated_at = ? WHERE id = ?");
    const result = stmt.run(new Date().toISOString(), id);
    return result.changes > 0;
  }

  async toggleFavorite(id: string): Promise<Snippet | undefined> {
    const getStmt = this.db.prepare("SELECT is_favorite FROM snippets WHERE id = ?");
    const row = getStmt.get(id) as any;
    
    if (!row) return undefined;
    
    const newFavorite = !Boolean(row.is_favorite);
    const updateStmt = this.db.prepare("UPDATE snippets SET is_favorite = ?, updated_at = ? WHERE id = ?");
    updateStmt.run(newFavorite ? 1 : 0, new Date().toISOString(), id);
    
    return this.getSnippet(id);
  }

  // Utility methods
  close() {
    this.db.close();
  }

  // Database maintenance
  vacuum() {
    this.db.exec("VACUUM");
  }

  // Get database statistics
  getStats() {
    const snippetCount = this.db.prepare("SELECT COUNT(*) as count FROM snippets WHERE is_deleted = 0").get() as { count: number };
    const folderCount = this.db.prepare("SELECT COUNT(*) as count FROM folders").get() as { count: number };
    const deletedCount = this.db.prepare("SELECT COUNT(*) as count FROM snippets WHERE is_deleted = 1").get() as { count: number };
    
    return {
      snippets: snippetCount.count,
      folders: folderCount.count,
      deleted: deletedCount.count
    };
  }
}