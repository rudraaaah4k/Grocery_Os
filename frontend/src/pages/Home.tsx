import React from 'react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Hero from '../components/landing/Hero';
import Categories from '../components/landing/Categories';
import FeaturedProducts from '../components/landing/FeaturedProducts';
import StoreFeatures from '../components/landing/StoreFeatures';
import Testimonials from '../components/landing/Testimonials';
import Contact from '../components/landing/Contact';
import StoreTiming from '../components/landing/StoreTiming';
import Announcements from '../components/landing/Announcements';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Announcements />
      <main>
        <Hero />
        <Categories />
        <FeaturedProducts />
        <StoreFeatures />
        <Testimonials />
        <StoreTiming />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
