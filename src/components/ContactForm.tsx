'use client';

import { useState } from 'react';

const CONTACT_EMAIL = 'hello@foodmo.id';

/**
 * The site is a static export (no server to receive POSTs), so the form
 * composes an email in the visitor's mail app instead.
 */
export function ContactForm() {
  const [opened, setOpened] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') ?? '').trim();
    const email = String(fd.get('email') ?? '').trim();
    const subject = String(fd.get('subject') ?? '').trim() || `Pesan dari ${name}`;
    const message = String(fd.get('message') ?? '').trim();
    const body = `${message}\n\n—\n${name} <${email}>`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 bg-lembut p-[clamp(20px,3vw,40px)]">
      <div>
        <label htmlFor="contact-name" className="text-[15px] font-medium">
          Nama
        </label>
        <input id="contact-name" name="name" required className="isian" />
      </div>
      <div>
        <label htmlFor="contact-email" className="text-[15px] font-medium">
          Email
        </label>
        <input id="contact-email" name="email" type="email" required className="isian" />
      </div>
      <div>
        <label htmlFor="contact-subject" className="text-[15px] font-medium">
          Subjek
        </label>
        <input id="contact-subject" name="subject" className="isian" />
      </div>
      <div>
        <label htmlFor="contact-message" className="text-[15px] font-medium">
          Pesan
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          className="isian !h-auto py-3"
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className="tombol-utama">
          Kirim lewat email
        </button>
        {opened && (
          <span role="status" className="text-[15px] text-redup">
            Aplikasi emailmu akan terbuka. Tidak terbuka? Kirim ke{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-navy underline underline-offset-4">
              {CONTACT_EMAIL}
            </a>
            .
          </span>
        )}
      </div>
    </form>
  );
}
