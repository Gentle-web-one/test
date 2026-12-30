
LUMBA AI TECH
WEBSITE AND VIDEO LIBRARY
=========================

FILES
-----
index.html             Main website
library.html           Public video library
admin.html             Admin dashboard
styles.css             Website styling
app.js                 Website functionality
config.js              Supabase configuration
supabase-schema.sql    Database setup
admin-setup.sql        Administrator permissions
README.txt             Instructions
.gitignore             Git exclusions


SUPABASE CONFIGURATION
----------------------
The config.js file contains:

Project URL:
https://knduhydqyadqznmirvag.supabase.co

Publishable key:
The supplied sb_publishable key.

Verify your Project URL in Supabase Project Settings.


DATABASE INSTALLATION
---------------------
1. Open Supabase.
2. Open SQL Editor.
3. Create a new query.
4. Paste the complete supabase-schema.sql.
5. Run the SQL.

Run the schema only once on a fresh project.


ADMINISTRATOR ACCOUNT
---------------------
Open Supabase Authentication → Users.

Create:

Email:
admin@lumbaaitech.com

Password:
azariah

Then open SQL Editor and execute admin-setup.sql.

The admin login page accepts:

Username: admin
Password: azariah

Change the temporary password immediately after
your first successful login.


GITHUB INSTALLATION
-------------------
Upload all files directly into the repository root.

Do not put them inside another folder.

Redeploy the website using Pxxl.


WEBSITE PAGES
-------------
Main website:
index.html

Video library:
library.html

Administrator:
admin.html


VIDEO LIBRARY
-------------
Visitors can browse, watch and download public videos
without registering.

Administrators can upload videos, publish announcements
and manage contact information.

Videos uploaded on the current calendar day are labelled NEW.

Recommended video format:
MP4 using H.264 encoding.

Public video storage means uploaded videos can be accessed
by anyone with the public media URL.

Only upload videos you have permission to distribute.


STATISTICS
----------
Views are counted when playback starts.

Downloads are counted when a visitor clicks Download.
This does not independently verify a completed download.


SECURITY
--------
Never expose a Supabase secret key or service-role key
in JavaScript, HTML or GitHub.

The publishable key is intended for browser use.
Database Row Level Security must remain enabled.


IMPORTANT LIMITATIONS
---------------------
Large uploads depend on Supabase storage limits and
network reliability.

The website is a static HTML/JavaScript application.
Private server-side environment variables cannot be
read directly by browser JavaScript.

The supplied config.js therefore holds the public
Supabase connection information.
