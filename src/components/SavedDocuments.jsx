import React from 'react';
import { FolderOpen, Trash2, FileText, Plus } from 'lucide-react';
import { getTemplateById } from '../data/templates';

export default function SavedDocuments({ drafts, searchQuery, onOpenDraft, onDeleteDraft, onCreateNew }) {
  const filtered = drafts.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      getTemplateById(d.templateId).name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ padding: '1.5vw', gap: '1.2vw' }} className="flex flex-col h-full overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 style={{ fontSize: '1.2vw' }} className="font-bold text-slate-900">
            Saved Documents (IndexedDB)
          </h2>
          <p style={{ fontSize: '0.8vw', marginTop: '0.2vw' }} className="text-slate-500">
            All drafts are stored locally in your browser&apos;s IndexedDB.
          </p>
        </div>
        <button
          onClick={onCreateNew}
          style={{ padding: '0.5vw 1vw', gap: '0.4vw', borderRadius: '0.45vw', fontSize: '0.8vw' }}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center cursor-pointer"
        >
          <Plus style={{ width: '0.95vw', height: '0.95vw' }} />
          <span>New Document</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div
          style={{ padding: '3vw', borderRadius: '0.75vw', gap: '0.6vw' }}
          className="bg-white border border-slate-200 flex flex-col items-center justify-center text-center"
        >
          <FileText style={{ width: '2.5vw', height: '2.5vw' }} className="text-slate-300" />
          <div style={{ fontSize: '0.95vw' }} className="font-semibold text-slate-700">
            No saved documents found
          </div>
          <p style={{ fontSize: '0.78vw' }} className="text-slate-400">
            Create a document and click &quot;Save Draft&quot; to store it here.
          </p>
        </div>
      ) : (
        <div style={{ gap: '0.8vw' }} className="grid grid-cols-3">
          {filtered.map((draft) => {
            const tpl = getTemplateById(draft.templateId);
            return (
              <div
                key={draft.id}
                style={{ padding: '1.1vw', borderRadius: '0.7vw', gap: '0.8vw' }}
                className="bg-white border border-slate-200 flex flex-col justify-between"
              >
                <div>
                  <span
                    style={{ fontSize: '0.66vw', padding: '0.15vw 0.45vw', borderRadius: '0.3vw' }}
                    className="bg-blue-50 text-blue-700 font-semibold"
                  >
                    {tpl.name}
                  </span>
                  <h3 style={{ fontSize: '0.92vw', marginTop: '0.45vw' }} className="font-bold text-slate-900 truncate">
                    {draft.title}
                  </h3>
                  <p style={{ fontSize: '0.72vw', marginTop: '0.2vw' }} className="text-slate-400">
                    Last edited: {new Date(draft.updatedAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-[0.6vw] border-t border-slate-100">
                  <button
                    onClick={() => onOpenDraft(draft)}
                    style={{ padding: '0.38vw 0.75vw', gap: '0.35vw', borderRadius: '0.4vw', fontSize: '0.75vw' }}
                    className="flex items-center bg-slate-900 hover:bg-blue-600 text-white font-medium cursor-pointer"
                  >
                    <FolderOpen style={{ width: '0.85vw', height: '0.85vw' }} />
                    <span>Open</span>
                  </button>
                  <button
                    onClick={() => onDeleteDraft(draft.id)}
                    style={{ padding: '0.38vw', borderRadius: '0.4vw' }}
                    className="text-rose-500 hover:bg-rose-50 cursor-pointer"
                    title="Delete draft"
                  >
                    <Trash2 style={{ width: '0.9vw', height: '0.9vw' }} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

