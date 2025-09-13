import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertFolderSchema, insertSnippetSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Folders endpoints
  app.get("/api/folders", async (req, res) => {
    try {
      const folders = await storage.getFolders();
      res.json(folders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch folders" });
    }
  });

  app.post("/api/folders", async (req, res) => {
    try {
      const folderData = insertFolderSchema.parse(req.body);
      const folder = await storage.createFolder(folderData);
      res.json(folder);
    } catch (error) {
      res.status(400).json({ message: "Invalid folder data" });
    }
  });

  app.put("/api/folders/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const folderData = insertFolderSchema.partial().parse(req.body);
      const folder = await storage.updateFolder(id, folderData);
      if (!folder) {
        return res.status(404).json({ message: "Folder not found" });
      }
      res.json(folder);
    } catch (error) {
      res.status(400).json({ message: "Invalid folder data" });
    }
  });

  app.delete("/api/folders/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteFolder(id);
      if (!deleted) {
        return res.status(404).json({ message: "Folder not found" });
      }
      res.json({ message: "Folder deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete folder" });
    }
  });

  // Snippets endpoints
  app.get("/api/snippets", async (req, res) => {
    try {
      const filters = {
        folderId: req.query.folderId as string,
        isFavorite: req.query.isFavorite === "true" ? true : req.query.isFavorite === "false" ? false : undefined,
        isDeleted: req.query.isDeleted === "true" ? true : req.query.isDeleted === "false" ? false : undefined,
        tags: req.query.tags ? (req.query.tags as string).split(",") : undefined,
        search: req.query.search as string,
      };
      
      const snippets = await storage.getSnippets(filters);
      res.json(snippets);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch snippets" });
    }
  });

  app.get("/api/snippets/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const snippet = await storage.getSnippet(id);
      if (!snippet) {
        return res.status(404).json({ message: "Snippet not found" });
      }
      res.json(snippet);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch snippet" });
    }
  });

  app.post("/api/snippets", async (req, res) => {
    try {
      const snippetData = insertSnippetSchema.parse(req.body);
      const snippet = await storage.createSnippet(snippetData);
      res.json(snippet);
    } catch (error) {
      res.status(400).json({ message: "Invalid snippet data" });
    }
  });

  app.put("/api/snippets/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const snippetData = insertSnippetSchema.partial().parse(req.body);
      const snippet = await storage.updateSnippet(id, snippetData);
      if (!snippet) {
        return res.status(404).json({ message: "Snippet not found" });
      }
      res.json(snippet);
    } catch (error) {
      res.status(400).json({ message: "Invalid snippet data" });
    }
  });

  app.delete("/api/snippets/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteSnippet(id);
      if (!deleted) {
        return res.status(404).json({ message: "Snippet not found" });
      }
      res.json({ message: "Snippet moved to trash" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete snippet" });
    }
  });

  app.post("/api/snippets/:id/restore", async (req, res) => {
    try {
      const { id } = req.params;
      const restored = await storage.restoreSnippet(id);
      if (!restored) {
        return res.status(404).json({ message: "Snippet not found" });
      }
      res.json({ message: "Snippet restored successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to restore snippet" });
    }
  });

  app.post("/api/snippets/:id/favorite", async (req, res) => {
    try {
      const { id } = req.params;
      const snippet = await storage.toggleFavorite(id);
      if (!snippet) {
        return res.status(404).json({ message: "Snippet not found" });
      }
      res.json(snippet);
    } catch (error) {
      res.status(500).json({ message: "Failed to toggle favorite" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
