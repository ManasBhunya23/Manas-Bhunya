# Portfolio

Static portfolio inspired by the reference site, rewritten around Manas Bhunya's current resume and concrete profile.

Open `index.html` in a browser. The site is split into three static pages:

- `index.html` - home and personal thesis
- `work.html` - projects, experience, and proof of work
- `about.html` - declaration, video resume section, testimonials, profile, and contact links

The current resume PDF is copied to `assets/Manas_Bhunya_Resume_2026.pdf`.

The video resume player on `about.html` uses `assets/video-resume.mp4`. Optional poster image path:
`assets/video-poster.jpg`.

Testimonials on `about.html` are wired to Supabase. If Supabase is unavailable, they fall back to local browser storage.

Required Supabase setup:

```sql
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  quote text not null,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.testimonials enable row level security;

create policy "Anyone can read testimonials"
on public.testimonials for select
to anon
using (true);

create policy "Anyone can submit testimonials"
on public.testimonials for insert
to anon
with check (
  length(name) between 1 and 80
  and length(role) between 1 and 120
  and length(quote) between 1 and 360
);
```

Create a public Storage bucket named `testimonial-photos`, then run:

```sql
create policy "Anyone can read testimonial photos"
on storage.objects for select
to anon
using (bucket_id = 'testimonial-photos');

create policy "Anyone can upload testimonial photos"
on storage.objects for insert
to anon
with check (bucket_id = 'testimonial-photos');
```

Files:

- `index.html`, `work.html`, `about.html` - page content and structure
- `styles.css` - layout, loader, responsive design, and animations
- `script.js` - loading transition, section reveal, speed meter, dark mode, animation controls, and background signal canvas
