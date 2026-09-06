import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, X } from 'lucide-react';
import { publicApi } from '../../lib/api';
import { Announcement as AnnouncementType } from '../../types';
import { useStore } from '../../context/StoreContext';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<AnnouncementType[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const { store } = useStore();

  useEffect(() => {
    publicApi.getAnnouncements(store?.slug)
      .then((data: any) => setAnnouncements(data.announcements || []))
      .catch(console.error);
  }, [store?.slug]);

  const visible = announcements.filter(a => !dismissed.has(a.id));

  if (visible.length === 0) return null;

  return (
    <div className="fixed top-16 lg:top-20 left-0 right-0 z-30">
      <AnimatePresence>
        {visible.map(ann => (
          <motion.div
            key={ann.id}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-gradient-to-r from-primary-500 to-primary-600 text-white"
          >
            <div className="container-custom py-2.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Megaphone className="w-4 h-4 shrink-0" />
                <p className="text-sm font-medium truncate">
                  <span className="font-bold">{ann.title}</span>
                  <span className="hidden sm:inline"> — {ann.message}</span>
                </p>
              </div>
              <button
                onClick={() => setDismissed(prev => new Set(prev).add(ann.id))}
                className="p-1 rounded-lg hover:bg-white/20 transition-colors shrink-0"
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
