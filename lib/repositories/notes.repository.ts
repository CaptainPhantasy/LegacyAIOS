/**
 * Notes Repository
 *
 * Repository implementation for notes and notes folders.
 */

import { SupabaseRepository } from '@/lib/data/supabase-repository';
import { getSupabaseClient } from '@/lib/data/client';
import { Filter, query, filters } from '@/lib/data';

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: any; // TipTap JSON content
  content_text: string;
  tags: string[];
  folder_id: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface NoteFolder {
  id: string;
  user_id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
}

/**
 * Notes Repository with additional helper methods
 */
export class NotesRepository extends SupabaseRepository<Note> {
  constructor() {
    super('notes', getSupabaseClient());
  }

  /**
   * Find notes by folder
   */
  async findByFolder(folderId: string | null): Promise<Note[]> {
    return this.findAll(
      query<Note>()
        .where('folder_id', folderId)
        .orderBy('updated_at', 'desc')
        .build()
    );
  }

  /**
   * Find favorite notes
   */
  async findFavorites(): Promise<Note[]> {
    return this.findAll(filters.favorites<Note>());
  }

  /**
   * Find notes by tags (any tag matches)
   */
  async findByTags(tags: string[]): Promise<Note[]> {
    return this.findAll(filters.byTags<Note>(tags));
  }

  /**
   * Search notes by text (title or content)
   */
  async searchNotes(searchQuery: string): Promise<Note[]> {
    return this.findAll(
      filters.searchMultiple<Note>(
        ['title', 'content_text'] as Array<keyof Note>,
        searchQuery
      )
    );
  }

  /**
   * Get all unique tags across all notes
   */
  async getAllTags(): Promise<string[]> {
    const notes = await this.findAll();
    const tagSet = new Set<string>();
    notes.forEach((note) => {
      note.tags.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }

  /**
   * Toggle favorite status
   */
  async toggleFavorite(id: string): Promise<Note> {
    const note = await this.find(id);
    if (!note) {
      throw new Error('Note not found');
    }
    return this.update(id, { is_favorite: !note.is_favorite });
  }

  /**
   * Add tag to note
   */
  async addTag(id: string, tag: string): Promise<Note> {
    const note = await this.find(id);
    if (!note) {
      throw new Error('Note not found');
    }
    if (note.tags.includes(tag)) {
      return note; // Already has tag
    }
    return this.update(id, { tags: [...note.tags, tag] });
  }

  /**
   * Remove tag from note
   */
  async removeTag(id: string, tag: string): Promise<Note> {
    const note = await this.find(id);
    if (!note) {
      throw new Error('Note not found');
    }
    return this.update(id, { tags: note.tags.filter((t) => t !== tag) });
  }

  /**
   * Move note to folder
   */
  async moveToFolder(id: string, folderId: string | null): Promise<Note> {
    return this.update(id, { folder_id: folderId });
  }

  /**
   * Get recent notes (last 7 days)
   */
  async getRecentNotes(days: number = 7): Promise<Note[]> {
    return this.findAll(filters.recent<Note>(days));
  }
}

/**
 * Note Folders Repository
 */
export class NoteFoldersRepository extends SupabaseRepository<NoteFolder> {
  constructor() {
    super('notes_folders', getSupabaseClient());
  }

  /**
   * Find top-level folders (no parent)
   */
  async findRootFolders(): Promise<NoteFolder[]> {
    return this.findAll(
      query<NoteFolder>()
        .whereNull('parent_id')
        .orderBy('name', 'asc')
        .build()
    );
  }

  /**
   * Find child folders of a parent
   */
  async findChildFolders(parentId: string): Promise<NoteFolder[]> {
    return this.findAll(
      query<NoteFolder>()
        .where('parent_id', parentId)
        .orderBy('name', 'asc')
        .build()
    );
  }

  /**
   * Get folder tree (all folders organized hierarchically)
   */
  async getFolderTree(): Promise<NoteFolder[]> {
    return this.findAll(
      query<NoteFolder>().orderBy('name', 'asc').build()
    );
  }
}

// Export singleton instances
export const notesRepository = new NotesRepository();
export const noteFoldersRepository = new NoteFoldersRepository();
