import React from 'react';
import { motion } from 'framer-motion';
import { Leaf, Truck, Shield, Clock, Percent, HeartHandshake } from 'lucide-react';

const features = [
  { icon: Leaf, title: 'Farm Fresh', description: 'Direct from local farms to your kitchen. Quality you can taste.' },
  { icon: Truck, title: 'Fast Delivery', description: '30-minute delivery to your doorstep. Never wait for groceries again.' },
  { icon: Shield, title: 'Quality Assured', description: 'Every product is quality-checked before it reaches you.' },
  { icon: Clock, title: 'Easy Pickup', description: 'Order online, pick up in-store. Ready in just 15 minutes.' },
  { icon: Percent, title: 'Best Prices', description: 'Competitive prices with weekly deals and exclusive offers.' },
  { icon: HeartHandshake, title: 'Customer First', description: 'Dedicated support team. Your satisfaction is our priority.' },
];

export default function StoreFeatures() {
  return (
    <section id="about" className="py-20">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            Why Choose Fresh Mart?
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            We're not just a grocery store — we're your neighborhood's freshest destination
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group p-6 rounded-2xl bg-surface border border-border hover:border-primary-500/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/5"
            >
              <div className="w-12 h-12 rounded-2xl bg-primary-500/10 dark:bg-primary-500/20 flex items-center justify-center mb-4 text-primary-500 group-hover:bg-primary-500 group-hover:text-white transition-all duration-300">
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
