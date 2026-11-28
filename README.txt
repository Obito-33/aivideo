TP VTC WEBSITE

Files:
- index.html
- style.css
- script.js
- tpvtc-setup.sql
- assets/ (add your own image and music)

Supabase details already configured in script.js:
Project URL: https://hmwthntjqrfxmhczhscw.supabase.co
Admin username: jesustyson
Admin email: jamaltyson378@gmail.com
Admin UID: f226b4a1-201f-4685-8afe-07fd11df53de
The Supabase password is NOT stored in this code. Enter it in the Admin Login form.

IMPORTANT:
1. The bucket vtc-videos must exist and be Public.
2. Run tpvtc-setup.sql in Supabase SQL Editor. It adds file_path, policies and admin record.
3. Add these two files to the assets folder:
   - vtc-background.jpg (welcome screen background)
   - theme.mp3 (background music)
4. Upload index.html, style.css, script.js, tpvtc-setup.sql, README.txt and assets folder to the ROOT of your GitHub Pages repository.
5. Enable GitHub Pages: Settings > Pages > Deploy from a branch > main > /(root).
6. Visitors can view/download videos. Only the configured Supabase admin account can upload/edit/delete.
7. Maximum video size is 50 MB per video. Your Supabase plan has a separate total storage quota.

Security:
- Publishable key is intended for browser use; database access is controlled by RLS policies.
- Never put a Supabase secret/service_role key or database password in website code.
- Since the database password was shared in chat, change it in Supabase Database Settings.
