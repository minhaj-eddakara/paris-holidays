import React from 'react';
import { Outlet } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import { getWhatsAppLink } from '../../utils/constants';

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-paris-light">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />

      {/* Floating WhatsApp Quick Enquiry Button */}
      <a
        href={getWhatsAppLink('Hello PARIS HOLIDAYS, I would like to enquire about booking a private tourist coach.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact PARIS HOLIDAYS on WhatsApp"
        className="fixed bottom-4 right-4 z-40 inline-flex h-12 w-12 sm:h-auto sm:w-auto items-center justify-center gap-2 rounded-full bg-emerald-600 sm:px-4 sm:py-3 text-sm font-semibold text-white shadow-xl ring-2 ring-white/25 transition-transform duration-200 hover:scale-105 hover:bg-emerald-500"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
