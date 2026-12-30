import { useEffect } from 'react';

export default function SeoHead({ title, description }) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | PARIS HOLIDAYS`
      : 'PARIS HOLIDAYS | Luxury Tourist Bus Rental in Nilambur, Kerala';
    document.title = fullTitle;

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }
  }, [title, description]);

  return null;
}
