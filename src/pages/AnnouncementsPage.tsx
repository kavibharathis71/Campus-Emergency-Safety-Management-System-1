import { useEffect, useState, type FormEvent } from 'react';
import { Edit2, Megaphone, Plus, Trash2 } from 'lucide-react';
import { ApiError, api } from '../api/client';
import { formatDateTime } from '../components/StatusBadge';
import type { Announcement, UserProfile } from '../shared/types';

interface AnnouncementsPageProps {
  user: UserProfile;
}

export function AnnouncementsPage({ user }: AnnouncementsPageProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [announcementType, setAnnouncementType] = useState<string>('Safety Instruction');
  const [priority, setPriority] = useState<string>('Normal');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await api.getAnnouncements();
      setAnnouncements(res.announcements);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setAnnouncementType('Safety Instruction');
    setPriority('Normal');
    setModalOpen(true);
  };

  const openEditModal = (a: Announcement) => {
    setEditingId(a.id);
    setTitle(a.title);
    setContent(a.content);
    setAnnouncementType(a.announcementType);
    setPriority(a.priority);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editingId) {
        await api.updateAnnouncement(editingId, { title, content, announcementType, priority });
      } else {
        await api.createAnnouncement({ title, content, announcementType, priority });
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.deleteAnnouncement(deleteTarget.id);
      setDeleteTarget(null);
      await loadAnnouncements();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete announcement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Campus Announcements</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Official campus safety instructions, evacuation drill schedules, and active alerts.
          </p>
        </div>

        {user.role === 'ADMIN' && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Publish Announcement</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading announcements...</div>
      ) : announcements.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Megaphone className="h-8 w-8 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-600">No announcements published yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <article key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    <span
                      className={`font-semibold ${
                        a.priority === 'Urgent'
                          ? 'text-red-600'
                          : a.priority === 'Important'
                            ? 'text-orange-600'
                            : 'text-slate-700'
                      }`}
                    >
                      {a.priority}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{a.announcementType}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatDateTime(a.createdAt)}</span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900">{a.title}</h3>
                </div>

                {user.role === 'ADMIN' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(a)}
                      aria-label={`Edit announcement ${a.title}`}
                      className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(a)}
                      aria-label={`Delete announcement ${a.title}`}
                      className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm text-slate-700 leading-relaxed">{a.content}</p>
              <div className="mt-3 text-xs text-slate-500">Published by {a.authorName}</div>
            </article>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Announcement' : 'Publish Announcement'}
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-slate-900">
              {editingId ? 'Edit Announcement' : 'Publish Campus Announcement'}
            </h3>

            <div>
              <label htmlFor="ann-title" className="block text-xs font-medium text-slate-700 mb-1">
                Announcement Title *
              </label>
              <input
                id="ann-title"
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ann-type" className="block text-xs font-medium text-slate-700 mb-1">
                  Type
                </label>
                <select
                  id="ann-type"
                  value={announcementType}
                  onChange={(e) => setAnnouncementType(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Safety Instruction">Safety Instruction</option>
                  <option value="Emergency Alert">Emergency Alert</option>
                  <option value="Campus Advisory">Campus Advisory</option>
                </select>
              </div>
              <div>
                <label htmlFor="ann-prio" className="block text-xs font-medium text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  id="ann-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="Normal">Normal</option>
                  <option value="Important">Important</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ann-content" className="block text-xs font-medium text-slate-700 mb-1">
                Message Content *
              </label>
              <textarea
                id="ann-content"
                rows={4}
                required
                minLength={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Announcement"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-red-700">Delete Announcement</h3>
            <p className="text-sm text-slate-600">
              Remove &ldquo;{deleteTarget.title}&rdquo; from campus announcements?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
