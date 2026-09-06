import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { publicApi } from '../../lib/api';
import { StoreTiming as StoreTimingType } from '../../types';
import { useStore } from '../../context/StoreContext';

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function StoreTiming() {
  const [timings, setTimings] = useState<StoreTimingType[]>([]);
  const { store } = useStore();

  useEffect(() => {
    publicApi.getStore(store?.slug)
      .then((data: any) => setTimings(data.store?.timings || []))
      .catch(console.error);
  }, [store?.slug]);

  const today = new Date().getDay();

  if (timings.length === 0) return null;

  return (
    <section className="py-20 bg-muted/30">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-md mx-auto"
        >
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/20 flex items-center justify-center mx-auto mb-4 text-primary-500">
              <Clock className="w-6 h-6" />
            </div>
            <h2 className="font-display text-3xl font-bold text-foreground mb-2">
              Store Hours
            </h2>
            <p className="text-muted-foreground text-sm">
              We're here when you need us
            </p>
          </div>

          <div className="bg-surface rounded-2xl border border-border overflow-hidden">
            {timings
              .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
              .map((timing) => (
                <div
                  key={timing.dayOfWeek}
                  className={`flex items-center justify-between px-5 py-3 border-b border-border last:border-0 transition-colors ${
                    timing.dayOfWeek === today
                      ? 'bg-primary-500/5 dark:bg-primary-500/10'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {timing.dayOfWeek === today && (
                      <div className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
                    )}
                    <span className={`text-sm ${timing.dayOfWeek === today ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                      {dayNames[timing.dayOfWeek]}
                    </span>
                  </div>
                  <span className={`text-sm font-mono ${timing.isClosed ? 'text-destructive' : timing.dayOfWeek === today ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
                    {timing.isClosed ? 'Closed' : `${timing.openTime} – ${timing.closeTime}`}
                  </span>
                </div>
              ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
