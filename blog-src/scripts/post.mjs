// Manage blog posts from the source of truth (src/content/posts/).
// Deleting files under ../blog does nothing — the build regenerates blog/ from
// here every time. Use this instead.
//
//   node scripts/post.mjs list
//   node scripts/post.mjs new <slug> [--locked]
//   node scripts/post.mjs rm  <slug>
//
// (or via npm: `npm run posts`, `npm run post -- new <slug>`, `npm run post -- rm <slug>`)
//
// --locked puts the post under posts/locked/ (gitignored — never committed) with a
// `password:` field; the build encrypts its body so only password holders can read it.
import { readdir, readFile, writeFile, rm, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const POSTS = fileURLToPath(new URL('../src/content/posts/', import.meta.url));
const ROOT = fileURLToPath(new URL('../', import.meta.url));

async function walk(dir, base = '') {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await walk(`${dir}${e.name}/`, rel)));
    else if (/\.(md|mdx)$/.test(e.name)) out.push(rel);
  }
  return out;
}

const slugOf = (rel) => rel.replace(/\.(md|mdx)$/, '').replace(/\/index$/, '').replace(/^locked\//, '');
const fm = (c, k) => {
  const m = c.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
};

// resolve a slug to its on-disk source (flat file or folder), or null
function resolve(slug) {
  for (const dir of ['', 'locked/']) {
    for (const cand of [`${slug}.mdx`, `${slug}.md`]) if (existsSync(POSTS + dir + cand)) return dir + cand;
    if (existsSync(POSTS + dir + slug)) return dir + slug; // folder (slug/index.*)
  }
  return null;
}

const [cmd, arg, flag] = process.argv.slice(2);

if (cmd === 'list') {
  const rows = [];
  for (const f of await walk(POSTS)) {
    const slug = slugOf(f);
    if (slug.startsWith('_')) continue; // hidden keep-alive placeholder(s)
    const c = await readFile(POSTS + f, 'utf8');
    rows.push({ slug, date: fm(c, 'date'), draft: fm(c, 'draft') === 'true', locked: !!fm(c, 'password'), title: fm(c, 'title'), file: f });
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : -1));
  console.log(`${rows.length} post(s):`);
  for (const r of rows) {
    console.log(`  ${(r.date || '----------').padEnd(11)} ${r.slug.padEnd(24)} ${r.draft ? '[draft] ' : ''}${r.locked ? '[locked] ' : ''}${r.title}`);
  }
} else if (cmd === 'new') {
  if (!arg) { console.error('usage: post new <slug>'); process.exit(1); }
  if (arg.startsWith('_')) { console.error('slug cannot start with "_"'); process.exit(1); }
  // the slug IS the URL — keep it lowercase/hyphenated so links never need escaping
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(arg)) {
    console.error(`bad slug "${arg}" — use lowercase a-z 0-9 and hyphens only, e.g. fuzzing101-01-xpdf`);
    process.exit(1);
  }
  if (resolve(arg)) { console.error(`post "${arg}" already exists`); process.exit(1); }
  const today = new Date().toISOString().slice(0, 10);
  const locked = flag === '--locked';
  const rel = `${locked ? 'locked/' : ''}${arg}`;
  const dir = `${POSTS}${rel}/`;
  // folder post: index.mdx + a dedicated images/ folder (.gitkeep so it commits empty)
  await mkdir(`${dir}images/`, { recursive: true });
  await writeFile(`${dir}images/.gitkeep`, '');
  const tmpl = `---
title: "${arg}"
date: ${today}
author: "mu1aq"
tags: []
description: ""
# cover: "./images/cover.png"   # 썸네일: 이미지를 images/ 에 넣고 이 줄 주석 해제
draft: false${locked ? '\npassword: ""                  # 필수 — 이 글 전용 비밀번호 (길고 랜덤하게)' : ''}
---

여기에 작성.

{/* 이미지: images/ 폴더에 넣고  ![설명](./images/파일.png)  로 삽입 */}
`;
  await writeFile(`${dir}index.mdx`, tmpl);
  console.log(`created src/content/posts/${rel}/index.mdx  → /blog/posts/${arg}/`);
  console.log(`  images → src/content/posts/${rel}/images/   (reference as ./images/...)`);
  if (locked) console.log('  locked: set `password:` — this folder is gitignored, back it up yourself');
  console.log('edit it, then:  npm run build');
} else if (cmd === 'rm') {
  if (!arg) { console.error('usage: post rm <slug>'); process.exit(1); }
  if (arg.startsWith('_')) { console.error(`"${arg}" is a keep-alive placeholder — do not delete it`); process.exit(1); }
  const target = resolve(arg);
  if (!target) { console.error(`no post "${arg}" (see: npm run posts)`); process.exit(1); }
  await rm(POSTS + target, { recursive: true, force: true });
  console.log(`removed ${target} — rebuilding blog/ …`);
  execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
  console.log(`done — "${arg}" is gone from /blog.`);
} else {
  console.log('usage: node scripts/post.mjs <list | new <slug> [--locked] | rm <slug>>');
}
