import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Instagram, Twitter, Facebook } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-primary-900 dark:bg-surface text-white dark:text-foreground border-t border-border">
      <div className="container-custom py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-white/20 dark:bg-primary-500 flex items-center justify-center text-white font-display font-bold text-lg">
                F
              </div>
              <span className="font-display text-xl font-bold">
                Fresh<span className="text-accent-citrus">Mart</span>
              </span>
            </Link>
            <p className="text-sm text-white/70 dark:text-muted-foreground leading-relaxed mb-6">
              Your neighborhood grocery store with the freshest produce, pantry staples, and daily essentials.
            </p>
            <div className="flex gap-3">
              {[
                { icon: Instagram, href: '#' },
                { icon: Twitter, href: '#' },
                { icon: Facebook, href: '#' },
              ].map(({ icon: Icon, href }, i) => (
                <a
                  key={i}
                  href={href}
                  className="w-10 h-10 rounded-xl bg-white/10 dark:bg-muted flex items-center justify-center hover:bg-white/20 dark:hover:bg-primary-500 transition-colors"
                  aria-label={`Social link ${i + 1}`}
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Quick Links</h4>
            <ul className="space-y-2.5">
              {[
                { label: 'All Products', href: '/products' },
                { label: 'Categories', href: '/categories' },
                { label: 'My Orders', href: '/account' },
                { label: 'My Cart', href: '/cart' },
                { label: 'My Account', href: '/account' },
              ].map(link => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-white/70 dark:text-muted-foreground hover:text-white dark:hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Customer Service</h4>
            <ul className="space-y-2.5">
              {['FAQ', 'Shipping Policy', 'Return Policy', 'Privacy Policy', 'Terms of Service'].map(label => (
                <li key={label}>
                  <a href="#" className="text-sm text-white/70 dark:text-muted-foreground hover:text-white dark:hover:text-foreground transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-sm text-white/70 dark:text-muted-foreground">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span>42 Market Street, Koramangala 4th Block, Bangalore - 560034</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-white/70 dark:text-muted-foreground">
                <Phone className="w-4 h-4 shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-white/70 dark:text-muted-foreground">
                <Mail className="w-4 h-4 shrink-0" />
                <span>hello@freshmart.in</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-white/70 dark:text-muted-foreground">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Mon-Sat: 7AM - 10PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-white/10 dark:border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/50 dark:text-muted-foreground">
            © {currentYear} Fresh Mart. All rights reserved. Powered by GroceryOS.
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-xs text-white/50 dark:text-muted-foreground hover:text-white dark:hover:text-foreground transition-colors">
              Privacy
            </a>
            <a href="#" className="text-xs text-white/50 dark:text-muted-foreground hover:text-white dark:hover:text-foreground transition-colors">
              Terms
            </a>
            <a href="#" className="text-xs text-white/50 dark:text-muted-foreground hover:text-white dark:hover:text-foreground transition-colors">
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
