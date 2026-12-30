# Caseback

Caseback finds the official manual for a watch and teaches it one button press
at a time. Every step links to the page of the manual it came from.

![Home page with a working 3D Casio F-91W](docs/home.jpg)

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. It has been run on Node 26.

Recognising a watch from a photo needs a free Groq key. Copy `.env.example` to
`.env.local` and fill in `GROQ_API_KEY`. Without it, people type the number on
the back of the watch. Everything else works with no key.

Photo recognition has tests with faked replies, but nobody has run it against
the live service yet.

## Keep guides in a database

This is optional. Without it, guides are saved as files in `data/manuals`.

1. Create a project at [Neon](https://console.neon.tech) and leave its Data API
   off.
1. Copy the pooled connection string into `.env.local` as `DATABASE_URL`.
1. Create the table and copy in the guides from `data/manuals`:

```bash
npx tsx --env-file=.env.local --conditions=react-server scripts/db-setup.ts
```

Running it again is safe: it never replaces a guide that is already stored. With
`DATABASE_URL` set, the app no longer reads or writes `data/manuals`, and PDFs go
to the system's temporary folder.

## What is in it

- **Identify:** upload a photo, describe the watch, or pick its type.
- **Lessons:** each step highlights the button to press on the watch.
- **Play:** race to set a simulated watch in the fewest presses.
- **Doctor:** listens to a mechanical watch and works out how fast it runs.
- **Collection:** saved watches and bookmarks.

![A lesson with the C button highlighted](docs/lesson.jpg)

Four watches were written by hand: the Casio F-91W, DW-5600E and GA-2100, and
the Seiko 4R36. The catalogue lists 698 more entries.

| Maker | Entries |
| --- | --- |
| Citizen | 249 |
| Timex | 195 |
| Seiko | 137 |
| Miyota | 84 |
| Seiko TMI | 33 |

People can also search 1,855 model numbers: 1,521 from Seiko and 334 from
Citizen Europe. All but 7 are linked to the movement their maker names on the
product page. Models that share a movement share one guide.

Of the 117 Miyota and Seiko TMI movements, 91 turn into lessons.
Of the 137 Seiko manuals, 26 of the 35 newer guides turn into lessons. 977 Seiko
models get a time or date lesson from them. Older Seiko booklets, the GPS guides
and the one-sheet basic guide open as original pages.
Citizen manuals are read when someone opens one; 8 of the 16 we tried gave
lessons. Everything else opens as original pages or links to the maker's site.
Casio is not in the list: it publishes no list of modules and refuses to be
scanned. Type a module number and that one manual is fetched when it is opened.

Titan and Fossil publish no manuals we could find or open. For those, the
visitor says what the dial shows and gets a guide for a common movement of that
type, marked as not confirmed for their model.

## How a manual becomes a lesson

1. `lib/manuals/resolve.ts` finds the PDF. Only hosts listed in
   `lib/manuals/fetch.ts` are allowed.
1. `pdf.ts` and `layout.ts` pull out the text, page by page.
1. `parse.ts` (Casio), `seiko.ts` (Seiko) or `crown.ts` (other crown watches)
   turns it into steps. If none fits, the manual opens as its original pages.
1. `verify.ts` looks for every quote on the page it cites. A lesson that loses a
   step or a warning is dropped whole.
1. `lib/store.ts` saves the guide in the database, or in `data/manuals` when
   there is none.

Some PDFs lose digits when their text is extracted, so "30-day month" comes out
as "0-day month". The parsers reject any step with a missing character.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs all tests |
| `npm run typecheck` | Checks types |
| `npm run build` | Makes a production build |
| `npx tsx scripts/catalog.ts citizen` | Refreshes one maker's list |
| `npx tsx scripts/catalog.ts seikomodels` | Adds new Seiko models and manuals |
| `npx tsx scripts/catalog.ts citizenmodels` | Adds new Citizen Europe models |
| `npx tsx scripts/catalog.ts collect` | Rebuilds the list from saved files |

To check whether makers have changed or removed a manual we already read:

```bash
npx tsx --conditions=react-server scripts/check-manuals.ts
```

It marks the guide and never rewrites it. Add `--env-file=.env.local` after `tsx`
to check the guides in the database.

## Add a brand

1. Read the maker's terms and `robots.txt`. Tissot, Hamilton, Bulova, Garmin and
   Swatch were left out at this step.
1. Add the host to `MAKERS` in `lib/manuals/fetch.ts`. Skip this if the terms
   allow links but not downloads, as Orient's do.
1. Add a source to `scripts/catalog.ts` and run it.
1. If `crown.ts` reads the layout correctly, add the brand to
   `lib/manuals/brands.ts`. Compare several guides with their PDFs first.
1. Add a test with real text from one manual.

To link a Titan or Fossil model to a movement, add it to
`data/model-links.json`. Each link needs evidence: a statement from the maker or
a photo of the movement.

## Where things are

| Folder | Contents |
| --- | --- |
| `app` | Pages and API routes |
| `components/watch` | 3D watches, flat drawing and display |
| `lib/manuals` | Finding, reading and checking manuals |
| `lib/ticks` | Watch doctor |
| `data` | Catalogue, saved guides and hand-written watches |
| `db` | Database table |
| `.cache` | Downloaded PDFs, safe to delete |

## Before launch

- Set `DATABASE_URL` on any host without permanent storage, or saved guides are
  lost.
- `/api/source/[id]` serves makers' whole PDFs. Seiko's and Citizen's terms ask
  for permission before reuse.
- The F-91W copies Casio's face and logo. The model's licence does not cover
  the trademark. The footer says Caseback is not affiliated with Casio, which is
  not legal clearance.

## Credits

The F-91W model is by [zachernuk][model], based on
[a model by ivan_fragio][original]. Both are [CC BY 4.0][licence]. We changed
the materials, colours and display, and moved the right button to where it sits
on the real watch.

[model]: https://sketchfab.com/3d-models/casio-f-91w-7026d57540ff4574b413e97dbcb7a216
[original]: https://sketchfab.com/3d-models/reloj-casio-f91w-0518a9ae9cd14ae89efffa4213a8cce4
[licence]: https://creativecommons.org/licenses/by/4.0/
