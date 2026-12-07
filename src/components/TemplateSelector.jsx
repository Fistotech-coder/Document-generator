import React from 'react';
import {
  FileText,
  Award,
  Briefcase,
  UserCheck,
  History,
  Receipt,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { TEMPLATES } from '../data/templates';

const ICON_MAP = {
  'internship-offer': FileText,
  'internship-certificate': Award,
  'on-role-offer': Briefcase,
  'relieving-letter': UserCheck,
  'experience-letter': History,
  payslip: Receipt,
  'appraisal-letter': TrendingUp,
};

export default function TemplateSelector({ searchQuery, onSelectTemplate }) {
  const filtered = TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ padding: '1.5vw', gap: '1.2vw' }} className="flex flex-col h-full overflow-y-auto">
      <div>
        <h2 style={{ fontSize: '1.2vw' }} className="font-bold text-slate-900">
          Select a Document Template
        </h2>
        <p style={{ fontSize: '0.82vw', marginTop: '0.2vw' }} className="text-slate-500">
          Choose one of the 7 official FIST-O TECH PRIVATE LIMITED HR templates to load into the live A4 editor.
        </p>
      </div>

      <div style={{ gap: '1.1vw' }} className="grid grid-cols-3">
        {filtered.map((tpl) => {
          const Icon = ICON_MAP[tpl.id] || FileText;
          return (
            <div
              key={tpl.id}
              style={{ padding: '1.25vw', borderRadius: '0.75vw', gap: '0.9vw' }}
              className="bg-white border border-slate-200 hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div style={{ gap: '0.75vw' }} className="flex flex-col">
                <div className="flex items-center justify-between">
                  <div
                    style={{
                      width: '2.6vw',
                      height: '2.6vw',
                      borderRadius: '0.6vw',
                      backgroundColor: `${tpl.accentColor}15`,
                      color: tpl.accentColor,
                    }}
                    className="flex items-center justify-center"
                  >
                    <Icon style={{ width: '1.3vw', height: '1.3vw' }} />
                  </div>
                  <span
                    style={{ fontSize: '0.7vw', padding: '0.2vw 0.55vw', borderRadius: '0.35vw' }}
                    className="bg-slate-100 text-slate-700 font-semibold"
                  >
                    {tpl.category}
                  </span>
                </div>

                <div>
                  <h3 style={{ fontSize: '0.98vw' }} className="font-bold text-slate-900">
                    {tpl.name}
                  </h3>
                  <p style={{ fontSize: '0.78vw', marginTop: '0.3vw' }} className="text-slate-500 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onSelectTemplate(tpl.id)}
                style={{
                  padding: '0.55vw 0.9vw',
                  borderRadius: '0.45vw',
                  fontSize: '0.8vw',
                  gap: '0.4vw',
                }}
                className="w-full bg-slate-900 hover:bg-blue-600 text-white font-semibold flex items-center justify-center transition-colors cursor-pointer"
              >
                <span>Use Template</span>
                <ArrowRight style={{ width: '0.9vw', height: '0.9vw' }} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

