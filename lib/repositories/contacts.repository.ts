/**
 * Contacts Repository
 *
 * Repository implementation for contact management.
 */

import { SupabaseRepository } from '@/lib/data/supabase-repository';
import { getSupabaseClient } from '@/lib/data/client';
import { Filter, query, filters } from '@/lib/data';

export interface Contact {
  id: string;
  user_id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
  notes?: string;
  avatar_url?: string;
  groups: string[];
  created_at: string;
  updated_at: string;
}

/**
 * Contacts Repository with additional helper methods
 */
export class ContactsRepository extends SupabaseRepository<Contact> {
  constructor() {
    super('contacts', getSupabaseClient());
  }

  /**
   * Search contacts across name, email, phone, company
   */
  async searchContacts(searchQuery: string): Promise<Contact[]> {
    return this.findAll(
      filters.searchMultiple<Contact>(
        ['name', 'email', 'phone', 'company'] as Array<keyof Contact>,
        searchQuery
      )
    );
  }

  /**
   * Find contacts by group
   */
  async findByGroup(group: string): Promise<Contact[]> {
    return this.findAll(
      query<Contact>()
        .whereArrayContains('groups', [group])
        .orderBy('name', 'asc')
        .build()
    );
  }

  /**
   * Find contacts by company
   */
  async findByCompany(company: string): Promise<Contact[]> {
    return this.findAll(
      query<Contact>()
        .whereEquals('company', company)
        .orderBy('name', 'asc')
        .build()
    );
  }

  /**
   * Get all unique groups
   */
  async getAllGroups(): Promise<string[]> {
    const contacts = await this.findAll();
    const groupSet = new Set<string>();
    contacts.forEach((contact) => {
      contact.groups.forEach((group) => groupSet.add(group));
    });
    return Array.from(groupSet).sort();
  }

  /**
   * Get all unique companies
   */
  async getAllCompanies(): Promise<string[]> {
    const contacts = await this.findAll();
    const companySet = new Set<string>();
    contacts.forEach((contact) => {
      if (contact.company) {
        companySet.add(contact.company);
      }
    });
    return Array.from(companySet).sort();
  }

  /**
   * Add contact to group
   */
  async addToGroup(id: string, group: string): Promise<Contact> {
    const contact = await this.find(id);
    if (!contact) {
      throw new Error('Contact not found');
    }
    if (contact.groups.includes(group)) {
      return contact; // Already in group
    }
    return this.update(id, { groups: [...contact.groups, group] });
  }

  /**
   * Remove contact from group
   */
  async removeFromGroup(id: string, group: string): Promise<Contact> {
    const contact = await this.find(id);
    if (!contact) {
      throw new Error('Contact not found');
    }
    return this.update(id, { groups: contact.groups.filter((g) => g !== group) });
  }

  /**
   * Import contacts from vCard data
   */
  async importFromVCard(vcardData: Array<Partial<Contact>>): Promise<{ success: number; errors: number }> {
    const result = await this.createMany(vcardData);
    return {
      success: result.success.length,
      errors: result.errors.length,
    };
  }

  /**
   * Export contacts to vCard format
   */
  exportToVCard(contacts: Contact[]): string {
    return contacts
      .map((contact) => {
        let vcard = 'BEGIN:VCARD\nVERSION:3.0\n';
        vcard += `FN:${contact.name}\n`;
        if (contact.email) vcard += `EMAIL:${contact.email}\n`;
        if (contact.phone) vcard += `TEL:${contact.phone}\n`;
        if (contact.company) vcard += `ORG:${contact.company}\n`;
        if (contact.address) vcard += `ADR:;;${contact.address.replace(/\n/g, ';')};;;;\n`;
        if (contact.notes) vcard += `NOTE:${contact.notes}\n`;
        vcard += 'END:VCARD\n';
        return vcard;
      })
      .join('\n');
  }

  /**
   * Get contact initials for avatar
   */
  getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }

  /**
   * Get avatar color based on name
   */
  getAvatarColor(name: string): string {
    const colors = [
      'bg-blue-500',
      'bg-emerald-500',
      'bg-purple-500',
      'bg-rose-500',
      'bg-amber-500',
      'bg-cyan-500',
    ];
    const colorIndex = name.charCodeAt(0) % colors.length;
    return colors[colorIndex];
  }

  /**
   * Find contacts with missing information
   */
  async findIncomplete(): Promise<Contact[]> {
    const allContacts = await this.findAll();
    return allContacts.filter(
      (c) => !c.email || !c.phone || !c.company || !c.address
    );
  }

  /**
   * Get recent contacts (added in last N days)
   */
  async getRecentContacts(days: number = 7): Promise<Contact[]> {
    return this.findAll(filters.recent<Contact>(days));
  }

  /**
   * Detect potential duplicate contacts
   */
  async findPotentialDuplicates(): Promise<Array<{ contact: Contact; matches: Contact[] }>> {
    const contacts = await this.findAll();
    const duplicates: Array<{ contact: Contact; matches: Contact[] }> = [];

    contacts.forEach((contact) => {
      const matches = contacts.filter((c) => {
        if (c.id === contact.id) return false;

        // Check for similar names (simple fuzzy match)
        const nameSimilarity = this.calculateNameSimilarity(contact.name, c.name);
        if (nameSimilarity > 0.8) return true;

        // Check for same email
        if (contact.email && c.email && contact.email.toLowerCase() === c.email.toLowerCase()) {
          return true;
        }

        // Check for same phone
        if (contact.phone && c.phone && this.normalizePhone(contact.phone) === this.normalizePhone(c.phone)) {
          return true;
        }

        return false;
      });

      if (matches.length > 0) {
        duplicates.push({ contact, matches });
      }
    });

    // Remove reciprocal duplicates
    const seen = new Set<string>();
    return duplicates.filter((item) => {
      const key = [item.contact.id, ...item.matches.map((m) => m.id)].sort().join(',');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * Calculate name similarity (0-1)
   */
  private calculateNameSimilarity(name1: string, name2: string): number {
    const s1 = name1.toLowerCase().trim();
    const s2 = name2.toLowerCase().trim();

    if (s1 === s2) return 1;

    const maxLength = Math.max(s1.length, s2.length);
    if (maxLength === 0) return 1;

    let matches = 0;
    for (let i = 0; i < Math.min(s1.length, s2.length); i++) {
      if (s1[i] === s2[i]) matches++;
    }

    return matches / maxLength;
  }

  /**
   * Normalize phone number for comparison
   */
  private normalizePhone(phone: string): string {
    return phone.replace(/\D/g, '');
  }
}

// Export singleton instance
export const contactsRepository = new ContactsRepository();
