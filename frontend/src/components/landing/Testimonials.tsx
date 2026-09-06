import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { publicApi } from '../../lib/api';
import { Testimonial } from '../../types';
import { useStore } from '../../context/StoreContext';

export default function Testimonials() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [current, setCurrent] = useState(0);
  const { store } = useStore();

  useEffect(() => {
    publicApi.getTestimonials(store?.slug)
      .then((data: any) => setTestimonials(data.testimonials || []))
      .catch(console.error);
  }, [store?.slug]);

  if (testimonials.length === 0) return null;

  const next = () => setCurrent((c) => (c + 1) % testimonials.length);
  const prev = () => setCurrent((c) => (c - 1 + testimonials.length) % testimonials.length);

  return (
    <section className="py-20 bg-muted/30">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            What Our Customers Say
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Don't just take our word for it — hear from our happy shoppers
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto relative">
          <div className="bg-surface rounded-3xl border border-border p-8 md:p-12 relative overflow-hidden">
            {/* Quote icon */}
            <Quote className="absolute top-6 right-6 w-16 h-16 text-primary-500/10" />

            <motion.div
              key={current}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Stars */}
              <div className="flex gap-1 mb-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < testimonials[current].rating
                        ? 'fill-accent-citrus text-accent-citrus'
                        : 'text-border'
                    }`}
                  />
                ))}
              </div>

              {/* Message */}
              <p className="text-lg md:text-xl text-foreground leading-relaxed mb-8 font-body">
                "{testimonials[current].message}"
              </p>

              {/* Customer info */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary-500 flex items-center justify-center text-white font-bold text-lg">
                  {testimonials[current].customerName.charAt(0)}
                </div>
                <div>
                  <p className="font-medium text-foreground">{testimonials[current].customerName}</p>
                  {testimonials[current].customerRole && (
                    <p className="text-sm text-muted-foreground">{testimonials[current].customerRole}</p>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Navigation */}
          {testimonials.length > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={prev}
                className="p-2 rounded-xl bg-surface border border-border hover:bg-muted transition-colors"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="flex gap-2">
                {testimonials.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrent(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      i === current ? 'bg-primary-500 w-6' : 'bg-border hover:bg-muted-foreground'
                    }`}
                    aria-label={`Go to testimonial ${i + 1}`}
                  />
                ))}
              </div>
              <button
                onClick={next}
                className="p-2 rounded-xl bg-surface border border-border hover:bg-muted transition-colors"
                aria-label="Next testimonial"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
