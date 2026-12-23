# Sandeep Kumar Bollavaram, portfolio

One long fall through the sky: out of the desk chair, onto each giant word, past the projects and down to "Let's talk." under a parachute. There are 20 project pages, each with a short video and a full walkthrough, a resume that is also a PDF, and a small flying game called Cloud Courier.

Built with Next.js 16, React 19 and TypeScript. The movement, the wind and the game are plain CSS, JavaScript and canvas, so visitors download no animation library. A speaker button turns on music and sounds; nothing of that is loaded before.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. For the finished version, which is much faster:

```bash
npm run build
npm start
```

## Change something

| What | Where |
|---|---|
| Name, links, about text, experience, certificates | `src/data/site.ts` |
| Projects: texts, colours, links, picture descriptions | `src/data/projects.ts` |
| Resume | `src/data/resume.ts`, then print the PDF again (see below) |
| Colours and sizes of the whole site | the top of `src/app/globals.css` |
| Pictures | `assets/`, then `npm run images` |
| Music and sounds | `scripts/sounds.mjs`, then `npm run sounds` (see below) |

Some files are made by a script. Build and start the site before the last two:

| Command | Makes |
|---|---|
| `npm run images` | all pictures in `public/img`, in several sizes |
| `npm run videos` | both videos of every project in `public/video`, and the few silent seconds that play on the page, from `../videos` (needs ffmpeg). `npm run videos -- walk vayu` makes only the walkthrough of Vayu |
| `npm run sounds` | the music and the short sounds in `public/sound`, from `assets/sound` (needs ffmpeg). With `-- --make <name>` it first asks ElevenLabs for a new one, which costs credits and needs `ELEVENLABS_API_KEY` |
| `npm run icons` | the browser and phone icons, from `src/app/icon.svg` |
| `npm run resume` | the resume PDF, printed from the resume page |
| `npm run share` | the pictures that show when a page is shared. `npm run share -- vayu` makes only that one |

## Add a project

1. Put three pictures in `assets/screens`: `<name>-main`, `<name>-a` and `<name>-b`. Put the first picture of the video in `assets/posters/<name>`.
2. Put both videos and their captions in `../videos/<name>/`: `brag.mp4` and `captions.vtt` for the short one, `walkthrough.mp4` and `walkthrough.vtt` for the long one.
3. Copy one block in `src/data/projects.ts` and change it. The project page, the list on the home page, the "Next project" links and the sitemap follow by themselves. The six large prints on the home page are chosen in `featured`, at the end of that file. `peek` says which seconds of the walkthrough play on the page.
4. Run `npm run videos -- <name>` and then `npm run images`.
5. Build, start, and run `npm run share -- <name>`.

## How it works

- `src/components/Fall.tsx` is the fall on the home page. The page holds markers, and the figure moves between them. The place depends only on how far you have scrolled, so scrolling back plays it backwards.
- There is only one of him. A desk waits empty on every word (`Him.tsx`: the furniture alone, and the same picture with him in it). Where the falling figure arrives, the second picture takes over. On all other pages `src/lib/places.ts` does the same with the places on that page. A new pose needs two pictures in `assets/people`, `<name>` and `<name>-empty`, and the place of the figure in `src/lib/seats.ts`.
- `src/components/VideoWindow.tsx` is the window with the player, for both videos of a project. `WatchVideo.tsx` is the yellow button that opens it with the short one, and `Walkthrough.tsx` the large print that slides up and opens it with the walkthrough. A video is loaded only when somebody opens it.
- `src/lib/sound.ts` is the switch for the sound, and `player.ts` plays it. The wind is made in the browser, so it follows the scrolling.
- `src/lib/wind.ts` draws the air that rushes past. It gets faster and stronger with the scrolling.
- `src/lib/courier.ts` holds the rules of the game, `courier-draw.ts` draws it, and `src/components/Courier.tsx` is the page around it.
- `src/components/Motion.tsx` lets things appear as they come into view.
- Visitors who ask for less movement get a still page, and a calm version of the game with two choices. The pages can be read without JavaScript too.

## Test

```bash
npm run build
npm test
```

This opens the site in Chrome and takes about two minutes. It checks every page, link, picture and video, 16 window sizes, the menu, the sound, the keyboard, screen reader rules, that he is never in two places at once, a whole flight in the game, and the game on six phone screens. `npm test links access` runs only those parts, and `npm test outside` also opens the links that leave the site.

## Put it online

The site lives at www.sandeepkumarbollavaram.in, in the Vercel project `portfolio-v-2`. That project follows this repository: every push to `master` is built and published by itself, and a push to any other branch makes a preview that only the owner can open. So build and test first, then:

```bash
git add -A
git commit -m "What changed"
git push
```

If something is wrong with a new version, `vercel rollback` brings the one before it back. The site from before 22 December 2026 is still in the history of this repository.

Private keys belong in `.env.local`. Git and Vercel both ignore that file. For another address, set `NEXT_PUBLIC_SITE_URL`.

## Credits

- Fonts: Dela Gothic One and Onest, both under the SIL Open Font License (`src/fonts`).
- Music and sounds: made with ElevenLabs.
- Carvings and stone in Kanchipuram VR: photos by ten people on Wikimedia Commons, cropped and recoloured. All of them are in `src/data/photos.ts` and on the project page, with their licences. What was made from a CC BY-SA photo has the same licence.
- Pistol photo on the Weapon Detection page: `weapon-detection-f1lih` on Roboflow Universe, CC BY 4.0.
