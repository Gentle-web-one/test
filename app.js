
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const configured =
  SUPABASE_URL.startsWith('https://') &&
  !SUPABASE_URL.includes('YOUR_') &&
  !SUPABASE_ANON_KEY.includes('YOUR_');

const db = configured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);

const escapeHTML = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const dateLabel = d =>
  new Date(d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

const today = d =>
  new Date(d).toDateString() === new Date().toDateString();

function requireConfig() {
  if (!db) {
    throw new Error(
      'Supabase is not configured. Check config.js.'
    );
  }
}

async function getVideos() {
  requireConfig();

  const { data, error } = await db
    .from('videos')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return data || [];
}

function card(v) {
  const fresh = today(v.created_at);

  return `
    <article class="video-card">

      <div class="thumb"
        style="background-image:url('${escapeHTML(v.thumbnail_url || '')}')">

        <span class="tag">
          ${fresh ? 'NEW' : escapeHTML(v.category)}
        </span>

        <button class="play"
          data-play="${v.id}"
          aria-label="Play ${escapeHTML(v.title)}">
          ▶
        </button>
      </div>

      <div class="video-info">
        <h3>${escapeHTML(v.title)}</h3>

        <p>${escapeHTML(v.description || '')}</p>

        <div class="video-meta">
          <span>${escapeHTML(v.category)}</span>
          <span>Uploaded ${dateLabel(v.created_at)}</span>
        </div>

        <div class="video-meta">
          <span>▶ ${Number(v.views || 0).toLocaleString()} views</span>
          <span>↓ ${Number(v.downloads || 0).toLocaleString()} downloads</span>
        </div>

        <button class="text-btn" data-play="${v.id}">
          Watch video →
        </button>
      </div>
    </article>
  `;
}

async function bump(id, field) {
  const { error } = await db.rpc(
    'increment_video_metric',
    {
      video_id: id,
      metric: field
    }
  );

  if (error) console.warn(error);
}

async function playVideo(v) {
  const dock = $('playerDock');
  const player = $('mainPlayer');

  if (!dock || !player) return;

  player.pause();
  player.src = v.video_url;

  $('dockTitle').textContent = v.title;

  const filename =
    (v.title || 'lumba-video')
      .replace(/[^a-z0-9-_]+/gi, '-') + '.mp4';

  $('downloadCurrent').href =
    v.video_url +
    (v.video_url.includes('?') ? '&' : '?') +
    'download=' + encodeURIComponent(filename);

  $('downloadCurrent').download = filename;

  $('downloadCurrent').onclick = () => {
    bump(v.id, 'downloads').catch(console.warn);
  };

  dock.hidden = false;

  player.play().catch(() => {});

  await bump(v.id, 'views');
}

async function loadLibrary() {
  const host = $('libraryVideos');

  if (!host) return;

  try {
    const videos = await getVideos();

    host.innerHTML = videos.length
      ? videos.map(card).join('')
      : '<p class="muted">No videos have been published yet. Please check again soon.</p>';

    const cats = [
      ...new Set(videos.map(v => v.category).filter(Boolean))
    ];

    $('categoryFilter').innerHTML =
      '<option value="">All categories</option>' +
      cats.map(c =>
        `<option>${escapeHTML(c)}</option>`
      ).join('');

    const render = () => {
      const q = $('searchVideos').value.toLowerCase();
      const cat = $('categoryFilter').value;
      const sort = $('sortVideos').value;

      let list = videos.filter(v =>
        (!cat || v.category === cat) &&
        [v.title, v.description, v.category]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );

      if (sort === 'popular') {
        list.sort((a, b) =>
          (b.views || 0) - (a.views || 0)
        );
      }

      host.innerHTML = list.length
        ? list.map(card).join('')
        : '<p class="muted">No matching videos found.</p>';
    };

    ['searchVideos', 'categoryFilter', 'sortVideos']
      .forEach(id => {
        $(id).addEventListener(
          id === 'searchVideos' ? 'input' : 'change',
          render
        );
      });

    host.addEventListener('click', e => {
      const b = e.target.closest('[data-play]');

      if (b) {
        const v = videos.find(
          x => String(x.id) === b.dataset.play
        );

        if (v) playVideo(v);
      }
    });

  } catch (e) {
    host.innerHTML =
      `<p class="error">${escapeHTML(e.message)}</p>`;
  }
}

async function home() {
  if ($('year')) {
    $('year').textContent = new Date().getFullYear();
  }

  if (!db) return;

  try {
    const { data: a } = await db
      .from('announcements')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (a) {
      if ($('announcementArea')) {
        $('announcementArea').hidden = false;
        $('announcementTitle').textContent = a.title;
        $('announcementBody').textContent = a.message;
      }

      if (
        $('popup') &&
        !sessionStorage.getItem('lumbaAnnouncementSeen')
      ) {
        $('popupTitle').textContent = a.title;
        $('popupBody').textContent = a.message;
        $('popup').hidden = false;
        sessionStorage.setItem('lumbaAnnouncementSeen', '1');
      }
    }

    const { data: s } = await db
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (s) {
      const links = [];

      if (s.whatsapp_number) {
        links.push(`
          <a class="btn" target="_blank" rel="noopener"
          href="https://wa.me/${encodeURIComponent(
            s.whatsapp_number.replace(/\D/g, '')
          )}">
          WhatsApp us
          </a>
        `);
      }

      if (s.contact_email) {
        links.push(`
          <a class="btn ghost"
          href="mailto:${encodeURIComponent(s.contact_email)}">
          ${escapeHTML(s.contact_email)}
          </a>
        `);
      }

      if (s.other_contact) {
        links.push(
          `<span>${escapeHTML(s.other_contact)}</span>`
        );
      }

      if ($('contactDetails')) {
        $('contactDetails').innerHTML = links.join('');
      }

      if ($('trainingContact') && s.whatsapp_number) {
        $('trainingContact').href =
          'https://wa.me/' +
          s.whatsapp_number.replace(/\D/g, '') +
          '?text=' +
          encodeURIComponent(
            'Hello Lumba AI Tech, I would like to learn how to make AI videos.'
          );
      }
    }

    const v = await getVideos();

    if ($('homeVideos')) {
      $('homeVideos').innerHTML =
        v.slice(0, 3).map(card).join('') ||
        '<p class="muted">New videos will appear here when published.</p>';

      $('homeVideos').addEventListener('click', e => {
        const b = e.target.closest('[data-play]');

        if (b) {
          location.href = 'library.html';
        }
      });
    }

  } catch (e) {
    console.warn(e);
  }
}

$('dismissAnnouncement')?.addEventListener('click', () => {
  $('announcementArea').hidden = true;
});

$('closePopup')?.addEventListener('click', () => {
  $('popup').hidden = true;
});

$('minimizePlayer')?.addEventListener('click', () => {
  $('playerDock').classList.toggle('minimized');
});

$('closePlayer')?.addEventListener('click', () => {
  $('mainPlayer').pause();
  $('playerDock').hidden = true;
});

// Allow the floating video panel to be repositioned by dragging its header.
const dockHeader = document.querySelector('.dock-head');
const dockPanel = $('playerDock');

if (dockHeader && dockPanel) {
  let dragging = false;
  let dx = 0;
  let dy = 0;

  dockHeader.style.cursor = 'move';

  dockHeader.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;

    dragging = true;

    const r = dockPanel.getBoundingClientRect();

    dx = e.clientX - r.left;
    dy = e.clientY - r.top;

    dockHeader.setPointerCapture(e.pointerId);
  });

  dockHeader.addEventListener('pointermove', e => {
    if (!dragging) return;

    dockPanel.style.left =
      Math.max(0, e.clientX - dx) + 'px';

    dockPanel.style.top =
      Math.max(0, e.clientY - dy) + 'px';

    dockPanel.style.right = 'auto';
    dockPanel.style.bottom = 'auto';
  });

  dockHeader.addEventListener('pointerup', () => {
    dragging = false;
  });

  dockHeader.addEventListener('pointercancel', () => {
    dragging = false;
  });
}

async function isAdmin() {
  const { data: { user } } = await db.auth.getUser();

  if (!user) return false;

  const { data, error } = await db
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  return !error && data?.role === 'admin';
}

async function showAdmin() {
  if (!db) return;

  $('loginPanel').hidden = true;
  $('adminPanel').hidden = false;

  await refreshAdmin();
}

async function refreshAdmin() {
  const vs = await getVideos();

  $('statVideos').textContent = vs.length;

  $('statViews').textContent =
    vs.reduce((n, v) => n + Number(v.views || 0), 0)
      .toLocaleString();

  $('statDownloads').textContent =
    vs.reduce((n, v) => n + Number(v.downloads || 0), 0)
      .toLocaleString();

  $('adminVideos').innerHTML =
    vs.map(v => `
      <div class="admin-video">
        <div>
          <b>${escapeHTML(v.title)}</b>
          <small>
            ${escapeHTML(v.category)} ·
            ${dateLabel(v.created_at)} ·
            ${v.views || 0} views ·
            ${v.downloads || 0} downloads
          </small>
        </div>
        <button class="danger"
          data-delete="${v.id}"
          data-path="${escapeHTML(v.storage_path || '')}">
          Delete
        </button>
      </div>
    `).join('') || 'No videos uploaded yet.';
}

async function initAdmin() {
  if (!$('loginForm')) return;

  if (!db) {
    $('loginMessage').textContent =
      'Supabase is not configured. Follow README.txt to connect your project.';
    return;
  }

  if (await isAdmin()) {
    await showAdmin();
  }

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();

    $('loginMessage').textContent = 'Signing in…';

    const username = $('adminEmail').value.trim();

    const email =
      username.toLowerCase() === 'admin'
        ? 'admin@lumbaaitech.com'
        : username;

    const { error } = await db.auth.signInWithPassword({
      email,
      password: $('adminPassword').value
    });

    if (error) {
      $('loginMessage').textContent = error.message;
      return;
    }

    if (!(await isAdmin())) {
      await db.auth.signOut();

      $('loginMessage').textContent =
        'This account does not have administrator permission.';

      return;
    }

    await showAdmin();
  });

  $('logoutButton').addEventListener('click', async () => {
    await db.auth.signOut();
    location.reload();
  });

  $('uploadForm').addEventListener('submit', async e => {
    e.preventDefault();

    const msg = $('uploadMessage');

    try {
      msg.textContent = 'Uploading…';

      const file = $('videoFile').files[0];
      const thumb = $('videoThumbnail').files[0];

      if (!file) {
        throw new Error('Choose a video file.');
      }

      const safe = file.name.replace(
        /[^a-z0-9._-]/gi,
        '_'
      );

      const path = `${crypto.randomUUID()}-${safe}`;

      const up = await db.storage
        .from('lumba-videos')
        .upload(path, file, {
          upsert: false,
          contentType: file.type || 'video/mp4'
        });

      if (up.error) throw up.error;

      const { data: { publicUrl } } =
        db.storage.from('lumba-videos')
          .getPublicUrl(path);

      let thumbnailUrl = null;

      if (thumb) {
        const tp =
          `${crypto.randomUUID()}-${thumb.name.replace(
            /[^a-z0-9._-]/gi,
            '_'
          )}`;

        const tu = await db.storage
          .from('lumba-thumbnails')
          .upload(tp, thumb);

        if (tu.error) throw tu.error;

        thumbnailUrl = db.storage
          .from('lumba-thumbnails')
          .getPublicUrl(tp).data.publicUrl;
      }

      const { error } = await db.from('videos').insert({
        title: $('videoTitle').value.trim(),
        description: $('videoDescription').value.trim(),
        category: $('videoCategory').value.trim(),
        video_url: publicUrl,
        storage_path: path,
        thumbnail_url: thumbnailUrl
      });

      if (error) throw error;

      e.target.reset();

      msg.textContent = 'Video published successfully.';

      await refreshAdmin();

    } catch (err) {
      msg.textContent = err.message;
    }
  });

  $('adminVideos').addEventListener('click', async e => {
    const b = e.target.closest('[data-delete]');

    if (!b || !confirm('Permanently delete this video?')) return;

    try {
      const id = b.dataset.delete;
      const path = b.dataset.path;

      if (path) {
        await db.storage.from('lumba-videos').remove([path]);
      }

      const { error } = await db
        .from('videos')
        .delete()
        .eq('id', id);

      if (error) throw error;

      await refreshAdmin();

    } catch (err) {
      alert(err.message);
    }
  });

  $('announcementForm').addEventListener('submit', async e => {
    e.preventDefault();

    const { error } = await db.from('announcements').insert({
      title: $('announcementTitleInput').value,
      message: $('announcementMessageInput').value,
      active: $('announcementActive').checked
    });

    $('announcementMessage').textContent =
      error ? error.message : 'Announcement published.';

    if (!error) e.target.reset();
  });

  $('settingsForm').addEventListener('submit', async e => {
    e.preventDefault();

    const { error } = await db.from('site_settings').upsert({
      id: 1,
      whatsapp_number: $('whatsappNumber').value,
      contact_email: $('contactEmail').value,
      other_contact: $('otherContact').value
    });

    $('settingsMessage').textContent =
      error ? error.message : 'Contact details saved.';
  });

  const { data: s } = await db
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (s) {
    $('whatsappNumber').value = s.whatsapp_number || '';
    $('contactEmail').value = s.contact_email || '';
    $('otherContact').value = s.other_contact || '';
  }
}

if ($('libraryVideos')) loadLibrary();
if ($('homeVideos')) home();

initAdmin().catch(e => console.error(e));
