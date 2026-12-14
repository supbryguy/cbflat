# the cb flat

A hand-drawn, interactive floor plan of Charity and Bryan's home, set up as a little scavenger hunt for friends who visit.

Guests unlock the site with a passcode they get at the flat, watch a short welcome animation, then tap into each room to find the hidden doodles. Every find reveals a photo of the real thing and the story behind it.

Live at [cbflat.vercel.app](https://cbflat.vercel.app).

## What's inside

- **Floor plan:** traced from the architect's drawing, with door swings and open-plan gaps. Tap a room to zoom in.
- **Hidden items:** each room has grey silhouettes to discover. Finding one sets off confetti and shows the doodle in colour, a photo, and where it came from.
- **Progress:** a "found" counter on the main page and in each room. Finding everything triggers a celebration.
- **Lock screen:** a doodled front door that swings open on the right passcode.
- **Guest wall:** unlocks once every item is found. Guests pick their favourite item, add their name and an optional short note, and see a ranking of the most loved items plus everyone's notes.

## Running it locally

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site locally |
| `npm run lint` | Type-checks the project |

## Project layout

```
src/App.tsx            The main app: rooms, doors, hotspots, lock screen and celebration
src/GuestWall.tsx      Picking a favourite and the guest wall
src/doodles.tsx        Shared hand-drawn bits (the scribble underline)
api/_wall.ts           Shared storage rules for picks (Vercel Blob, one pick per guest)
api/favourites.ts      Serverless function that saves and lists guest picks
api/admin.ts           Serverless function for the admin page (lists, edits and deletes picks)
src/AdminPage.tsx      The admin page for editing and removing picks
src/index.css          Fonts and a few global styles
public/hotspots/       Doodle drawings for each item (PNG, transparent background)
public/hotspotsphotos/ Photos of the real items (JPG)
```

## Adding a new item

1. Add the doodle to `public/hotspots/` and the photo to `public/hotspotsphotos/`.
2. In `src/App.tsx`, find the room in the `ROOMS` list and add an entry to its `hotspots`:

```ts
{
  id: 'plant',                       // unique id
  x: 120, y: 80,                     // position on the floor plan
  title: 'pothos',
  description: 'somehow still alive',
  acquired: 'Singapore, 2024',
  image: '/hotspotsphotos/plant.jpg',
  customIcon: '/hotspots/plant.png',
  iconWidth: 40, iconHeight: 40,     // doodle size on the plan
  zoomLevel: 250                     // how far to zoom in when it's opened
}
```

Floor plan coordinates run from about 0 to 730 across and 0 to 545 down, with the top-left corner of the main bedroom at 0, 0.

## Hidden shortcuts

- **Long-press the title for 5 seconds** to lock the site again and reset progress.
- **Cmd/Ctrl + U** does the same.
- **Cmd/Ctrl + G** plays the "found everything" celebration.

## A note on the passcode

The passcode is checked in the browser, so it's a friendly gate rather than real security. Anyone who digs into the site's code can find it.

## Deploying

The site is hosted on Vercel and connected to this repo. Every push to `main` deploys to cbflat.vercel.app automatically.

If a push doesn't show up on the live site, open the cbflat project in Vercel, go to Deployments, and redeploy the latest commit. If pushes never trigger a deploy, reconnect the repo under Settings → Git.

## The guest wall

Picks are saved as small JSON files in the `cbflat-guestbook` Vercel Blob store, which is connected to the project through the `BLOB_READ_WRITE_TOKEN` variable. Live picks go in the `favourites/` folder; picks made on preview deployments go in `preview-favourites/`, so testing never touches the live wall.

- Notes show up straight away. To edit or remove one, type the admin password on the lock screen instead of the passcode. It opens an admin page listing every pick, where you can change a guest's item, name or note, or delete the pick. (If the site is already unlocked, long-press the title to lock it first.)
- The admin password is `ADMIN_PASSWORD` in `src/AdminPage.tsx` and `api/admin.ts`; change both to change it. Like the passcode, it's in the site's code, so it's a friendly gate rather than real security.
- Each guest has one pick, which they can change at any time. Guests are recognised by a long-lasting cookie (with the browser's saved data as a backup), so refreshing or coming back weeks later still counts as the same guest. Without logins, someone could still post again from another device or after clearing their cookies.
- When running locally (`npm run dev` or `npm run preview`), the wall is kept in memory and resets when the server stops.

## Built with

React, Vite, Tailwind CSS, Motion, canvas-confetti and Vercel Blob, with the [Pangolin](https://fonts.google.com/specimen/Pangolin) font.
