'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Search, Plus, Upload, Download, Mail, Phone, X, Sparkles, AlertCircle } from 'lucide-react';
import { appEvents } from '@/lib/events/app-event-bus';
import Image from 'next/image';

const supabase = createClientComponentClient();

interface Contact {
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

type ViewMode = 'list' | 'detail' | 'edit' | 'new';

const emptyContact = (): Omit<Contact, 'id' | 'user_id' | 'created_at' | 'updated_at'> => ({
  name: '',
  email: '',
  phone: '',
  company: '',
  address: '',
  notes: '',
  avatar_url: '',
  groups: [],
});

export default function ContactsApp() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('contacts')
        .select('*')
        .order('name', { ascending: true });

      if (fetchError) throw fetchError;
      setContacts(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === selectedId) || null,
    [contacts, selectedId]
  );

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return contacts;
    const query = searchQuery.toLowerCase();
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.email?.toLowerCase().includes(query) ||
        c.phone?.includes(query) ||
        c.company?.toLowerCase().includes(query)
    );
  }, [contacts, searchQuery]);

  const groupedContacts = useMemo(() => {
    const groups: Record<string, Contact[]> = {};
    filteredContacts.forEach((contact) => {
      const initial = contact.name.charAt(0).toUpperCase();
      if (!groups[initial]) groups[initial] = [];
      groups[initial].push(contact);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredContacts]);

  const handleCreate = () => {
    setSelectedId(null);
    setViewMode('new');
  };

  const handleSelect = (contact: Contact) => {
    setSelectedId(contact.id);
    setViewMode('detail');
  };

  const handleEdit = () => {
    setViewMode('edit');
  };

  const handleCancel = () => {
    if (viewMode === 'new') {
      setViewMode('list');
      setSelectedId(null);
    } else {
      setViewMode('detail');
    }
  };

  const handleSave = async (contactData: Omit<Contact, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      setSyncing(true);
      setError(null);

      if (viewMode === 'new') {
        const { data, error: insertError } = await supabase
          .from('contacts')
          .insert([contactData])
          .select()
          .single();

        if (insertError) throw insertError;
        setContacts((prev) => [...prev, data]);
        setSelectedId(data.id);
        setViewMode('detail');

        // Emit contact.created event
        appEvents.emit('contact.created', {
          id: data.id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          company: data.company,
        });
      } else if (selectedId) {
        const oldContact = contacts.find((c) => c.id === selectedId);
        const { data, error: updateError } = await supabase
          .from('contacts')
          .update(contactData)
          .eq('id', selectedId)
          .select()
          .single();

        if (updateError) throw updateError;
        setContacts((prev) => prev.map((c) => (c.id === selectedId ? data : c)));
        setViewMode('detail');

        // Emit contact.updated event with changes
        if (oldContact) {
          const changes: string[] = [];
          if (oldContact.name !== data.name) changes.push('name');
          if (oldContact.email !== data.email) changes.push('email');
          if (oldContact.phone !== data.phone) changes.push('phone');
          if (oldContact.company !== data.company) changes.push('company');

          appEvents.emit('contact.updated', {
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone,
            company: data.company,
            changes,
          });
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save contact');
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;

    try {
      setSyncing(true);
      setError(null);

      const contactToDelete = contacts.find((c) => c.id === id);

      const { error: deleteError } = await supabase
        .from('contacts')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setContacts((prev) => prev.filter((c) => c.id !== id));
      setSelectedId(null);
      setViewMode('list');

      // Emit contact.deleted event
      if (contactToDelete) {
        appEvents.emit('contact.deleted', {
          id: contactToDelete.id,
          name: contactToDelete.name,
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete contact');
    } finally {
      setSyncing(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setSyncing(true);
      setError(null);
      const text = await file.text();
      const imported = parseVCard(text);

      const { data, error: insertError } = await supabase
        .from('contacts')
        .insert(imported)
        .select();

      if (insertError) throw insertError;
      setContacts((prev) => [...prev, ...data]);
      alert(`Imported ${data.length} contact(s)`);
    } catch (err: any) {
      setError(err.message || 'Failed to import contacts');
    } finally {
      setSyncing(false);
      event.target.value = '';
    }
  };

  const handleExport = () => {
    const vcard = generateVCard(filteredContacts);
    const blob = new Blob([vcard], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contacts-${new Date().toISOString().split('T')[0]}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full">
      {/* Contact List Sidebar */}
      <aside className="w-80 border-r border-black/10 bg-black/5 flex flex-col">
        {/* Header */}
        <div className="border-b border-black/10 bg-white/50 px-4 py-3">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Contacts</h1>
            <div className="flex gap-1">
              <label
                title="Import vCard"
                className="cursor-pointer rounded-md bg-white border border-black/10 p-1.5 text-slate-600 hover:border-emerald-400/50 hover:bg-emerald-500/10"
              >
                <Upload size={14} />
                <input type="file" accept=".vcf,.vcard" onChange={handleImport} className="hidden" />
              </label>
              <button
                onClick={handleExport}
                disabled={contacts.length === 0}
                title="Export vCard"
                className="rounded-md bg-white border border-black/10 p-1.5 text-slate-600 hover:border-emerald-400/50 hover:bg-emerald-500/10 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Download size={14} />
              </button>
              <button
                onClick={handleCreate}
                className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-400"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search contacts..."
              className="w-full rounded-md border border-black/10 bg-white pl-9 pr-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Contact List */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {loading ? (
            <p className="text-sm text-slate-500 text-center py-8">Loading contacts...</p>
          ) : groupedContacts.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              {searchQuery ? 'No contacts found' : 'No contacts yet'}
            </p>
          ) : (
            <div className="space-y-4">
              {groupedContacts.map(([initial, contactList]) => (
                <div key={initial}>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{initial}</div>
                  <div className="space-y-1">
                    {contactList.map((contact) => (
                      <button
                        key={contact.id}
                        onClick={() => handleSelect(contact)}
                        className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                          selectedId === contact.id
                            ? 'border-emerald-400/60 bg-emerald-500/10'
                            : 'border-transparent hover:border-black/10 hover:bg-white/50'
                        }`}
                      >
                        <ContactAvatar name={contact.name} avatarUrl={contact.avatar_url} size={32} />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-slate-900 truncate">{contact.name}</div>
                          {contact.company && (
                            <div className="text-xs text-slate-500 truncate">{contact.company}</div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-black/10 bg-white/50 px-4 py-2 text-xs text-slate-500">
          {syncing ? 'Syncing...' : `${contacts.length} contact${contacts.length !== 1 ? 's' : ''}`}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden">
        {error && (
          <div className="bg-rose-50 border-b border-rose-200 px-4 py-3 flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle size={16} />
            {error}
            <button onClick={() => setError(null)} className="ml-auto">
              <X size={14} />
            </button>
          </div>
        )}

        {viewMode === 'list' && !selectedContact ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <div className="text-6xl mb-4">👥</div>
            <p className="text-sm">Select a contact to view details</p>
            <button
              onClick={handleCreate}
              className="mt-4 rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400"
            >
              Create New Contact
            </button>
          </div>
        ) : viewMode === 'detail' && selectedContact ? (
          <ContactDetail
            contact={selectedContact}
            onEdit={handleEdit}
            onDelete={() => handleDelete(selectedContact.id)}
          />
        ) : (
          <ContactForm
            contact={viewMode === 'edit' && selectedContact ? selectedContact : null}
            onSave={handleSave}
            onCancel={handleCancel}
            syncing={syncing}
          />
        )}
      </main>
    </div>
  );
}

function ContactAvatar({ name, avatarUrl, size = 40 }: { name: string; avatarUrl?: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((n) => n.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  const colors = [
    'bg-blue-500',
    'bg-emerald-500',
    'bg-purple-500',
    'bg-rose-500',
    'bg-amber-500',
    'bg-cyan-500',
  ];
  const colorIndex = name.charCodeAt(0) % colors.length;

  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover"
        unoptimized
      />
    );
  }

  return (
    <div
      className={`${colors[colorIndex]} rounded-full flex items-center justify-center text-white font-semibold`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials}
    </div>
  );
}

function ContactDetail({
  contact,
  onEdit,
  onDelete,
}: {
  contact: Contact;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-black/10 bg-white/50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <ContactAvatar name={contact.name} avatarUrl={contact.avatar_url} size={64} />
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">{contact.name}</h2>
            {contact.company && <p className="text-sm text-slate-600 mt-1">{contact.company}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onEdit}
            className="rounded-md border border-black/10 bg-white px-4 py-2 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-600 hover:bg-rose-100"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="px-6 py-6 space-y-6">
        {contact.email && (
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Email</label>
            <a
              href={`mailto:${contact.email}`}
              className="flex items-center gap-2 text-slate-900 hover:text-emerald-600"
            >
              <Mail size={16} className="text-slate-400" />
              {contact.email}
            </a>
          </div>
        )}

        {contact.phone && (
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Phone</label>
            <a
              href={`tel:${contact.phone}`}
              className="flex items-center gap-2 text-slate-900 hover:text-emerald-600"
            >
              <Phone size={16} className="text-slate-400" />
              {contact.phone}
            </a>
          </div>
        )}

        {contact.address && (
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Address</label>
            <p className="text-slate-700 whitespace-pre-wrap">{contact.address}</p>
          </div>
        )}

        {contact.groups && contact.groups.length > 0 && (
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Groups</label>
            <div className="flex flex-wrap gap-2">
              {contact.groups.map((group) => (
                <span
                  key={group}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-700"
                >
                  {group}
                </span>
              ))}
            </div>
          </div>
        )}

        {contact.notes && (
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Notes</label>
            <p className="text-slate-700 whitespace-pre-wrap">{contact.notes}</p>
          </div>
        )}

        <div className="pt-4 border-t border-black/10 text-xs text-slate-400">
          <div>Created: {new Date(contact.created_at).toLocaleString()}</div>
          <div className="mt-1">Updated: {new Date(contact.updated_at).toLocaleString()}</div>
        </div>
      </div>
    </div>
  );
}

function ContactForm({
  contact,
  onSave,
  onCancel,
  syncing,
}: {
  contact: Contact | null;
  onSave: (data: Omit<Contact, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => void;
  onCancel: () => void;
  syncing: boolean;
}) {
  const [draft, setDraft] = useState(contact || emptyContact());
  const [groupInput, setGroupInput] = useState('');
  const [aiEnhancing, setAiEnhancing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(contact || emptyContact());
  }, [contact]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      alert('Name is required');
      return;
    }
    onSave(draft);
  };

  const handleAddGroup = () => {
    if (groupInput.trim() && !draft.groups.includes(groupInput.trim())) {
      setDraft((prev) => ({ ...prev, groups: [...prev.groups, groupInput.trim()] }));
      setGroupInput('');
    }
  };

  const handleRemoveGroup = (group: string) => {
    setDraft((prev) => ({ ...prev, groups: prev.groups.filter((g) => g !== group) }));
  };

  const handleAiEnhance = async () => {
    if (!draft.name.trim() && !draft.email?.trim() && !draft.phone?.trim()) {
      setAiError('Please enter at least a name, email, or phone number');
      return;
    }

    try {
      setAiEnhancing(true);
      setAiError(null);

      const response = await fetch('/api/contacts/ai-enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contact: draft }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'AI enhancement failed');
      }

      const result = await response.json();
      setDraft((prev) => ({ ...prev, ...result.enhanced }));
    } catch (err: any) {
      setAiError(err.message || 'Failed to enhance contact with AI');
    } finally {
      setAiEnhancing(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <form onSubmit={handleSubmit}>
        {/* Header */}
        <div className="border-b border-black/10 bg-white/50 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">
            {contact ? 'Edit Contact' : 'New Contact'}
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAiEnhance}
              disabled={aiEnhancing}
              className="flex items-center gap-2 rounded-md border border-purple-200 bg-purple-50 px-3 py-2 text-sm text-purple-600 hover:bg-purple-100 disabled:opacity-50"
            >
              <Sparkles size={14} />
              {aiEnhancing ? 'Enhancing...' : 'AI Enhance'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={syncing}
              className="rounded-md border border-black/10 bg-white px-4 py-2 text-sm hover:border-black/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={syncing}
              className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
            >
              {syncing ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {/* Form */}
        <div className="px-6 py-6 space-y-6 max-w-2xl">
          {aiError && (
            <div className="bg-amber-50 border border-amber-200 rounded-md px-4 py-3 flex items-start gap-2 text-sm text-amber-800">
              <AlertCircle size={16} className="mt-0.5" />
              <span>{aiError}</span>
              <button onClick={() => setAiError(null)} className="ml-auto">
                <X size={14} />
              </button>
            </div>
          )}

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">
              Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              required
              className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="John Doe"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Email</label>
              <input
                type="email"
                value={draft.email || ''}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
                placeholder="john@example.com"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Phone</label>
              <input
                type="tel"
                value={draft.phone || ''}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
                placeholder="+1 (555) 123-4567"
              />
            </div>
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Company</label>
            <input
              type="text"
              value={draft.company || ''}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="Acme Corporation"
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Address</label>
            <textarea
              value={draft.address || ''}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              rows={3}
              className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="123 Main St&#10;City, State 12345"
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Groups</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={groupInput}
                onChange={(e) => setGroupInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddGroup())}
                className="flex-1 rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
                placeholder="Add group (e.g., Friends, Work)"
              />
              <button
                type="button"
                onClick={handleAddGroup}
                className="rounded-md bg-slate-100 px-4 py-2 text-sm hover:bg-slate-200"
              >
                Add
              </button>
            </div>
            {draft.groups.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {draft.groups.map((group) => (
                  <span
                    key={group}
                    className="rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-700 flex items-center gap-2"
                  >
                    {group}
                    <button type="button" onClick={() => handleRemoveGroup(group)} className="hover:text-emerald-900">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Notes</label>
            <textarea
              value={draft.notes || ''}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              rows={5}
              className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="Additional notes about this contact..."
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500 block mb-2">Avatar URL</label>
            <input
              type="url"
              value={draft.avatar_url || ''}
              onChange={(e) => setDraft({ ...draft, avatar_url: e.target.value })}
              className="w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              placeholder="https://example.com/avatar.jpg"
            />
          </div>
        </div>
      </form>
    </div>
  );
}

// vCard parsing (basic implementation)
function parseVCard(vcardText: string): Omit<Contact, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] {
  const contacts: Omit<Contact, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] = [];
  const cards = vcardText.split('BEGIN:VCARD');

  cards.forEach((card) => {
    if (!card.trim()) return;

    const lines = card.split('\n').map((l) => l.trim());
    const contact = emptyContact();

    lines.forEach((line) => {
      if (line.startsWith('FN:')) contact.name = line.substring(3);
      else if (line.startsWith('EMAIL')) contact.email = line.split(':')[1];
      else if (line.startsWith('TEL')) contact.phone = line.split(':')[1];
      else if (line.startsWith('ORG:')) contact.company = line.substring(4);
      else if (line.startsWith('ADR')) contact.address = line.split(':')[1]?.replace(/;/g, '\n');
      else if (line.startsWith('NOTE:')) contact.notes = line.substring(5);
    });

    if (contact.name) contacts.push(contact);
  });

  return contacts;
}

// vCard generation
function generateVCard(contacts: Contact[]): string {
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