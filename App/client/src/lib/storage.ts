// Client-side storage utilities for caching and offline functionality
export class LocalStorageManager {
  private prefix = "snippetvault_";

  setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(
        `${this.prefix}${key}`,
        JSON.stringify(value)
      );
    } catch (error) {
      console.warn("Failed to save to localStorage:", error);
    }
  }

  getItem<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(`${this.prefix}${key}`);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.warn("Failed to read from localStorage:", error);
      return null;
    }
  }

  removeItem(key: string): void {
    localStorage.removeItem(`${this.prefix}${key}`);
  }

  clear(): void {
    Object.keys(localStorage)
      .filter(key => key.startsWith(this.prefix))
      .forEach(key => localStorage.removeItem(key));
  }
}

export const storage = new LocalStorageManager();
