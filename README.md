# X Cleaner – bulk delete X (Twitter) DMs, tweets and reposts

**English** · [Türkçe](README.tr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md)

**X Cleaner** is a free browser extension (Manifest V3, made for Brave) to **mass delete direct messages on X / Twitter**, delete your **old tweets** and undo reposts, and **back up (archive) your DMs** first. No API key, no server, no data sent anywhere: it presses the on-screen buttons for you.

## Features

- Bulk delete X / Twitter DMs **for everyone** (your own messages)
- Delete tweets and replies, including old ones found through search; undo reposts
- Export a chat to a single HTML file (DM backup)
- Delete by date range, from a message code, or from an archive file
- Rehearsal mode, safety lock against **Just me**, double verification
- Handles X rate limits with random delays and breaks
- Interface in English, Turkish, German, Spanish and French

> Choose the panel language in the menu next to its title. The X interface itself must be set to **English or Turkish**.

## Read this first

- **Deletion cannot be undone.** Archive first.
- **You cannot delete the other person's messages from their account.** "Delete for everyone" exists only for your own messages (except in groups you administer). You can only remove theirs from your own view.
- **X forbids automating its website.** Your account may be restricted or suspended; random delays and breaks do not remove that risk. Do not lower the delay.
- Deleting by scanning the chat has been tried on the real X. **Delete from archive** and **double verification** have only been tested on the synthetic chat: start with a limit of **1**.
- No warranty. Use at your own risk.

## Install (once)

1. Type `brave://extensions` in the address bar.
2. Turn on **Developer mode** (top right).
3. **Load unpacked** → choose the `x-cleaner` folder.
4. In the extension's **Details**, turn on **Allow in private windows** if you use one.
5. Open x.com (press F5 if it was already open). The panel appears at the top right.

After updating: press **↻** on the extension in `brave://extensions`, then **F5** on the X tab. Do not update or reload while a deletion is running.

## Archive – `Archive` (deletes nothing)

Open a chat → **Archive** → choose one:

- **Add only new ones to old archive**: pick the old `X-Archive_…html` file. It reads from the bottom up, stops after 30 messages that are already archived, and downloads a **new file**. The old file stays.
- **Archive everything**: reads the whole chat.

The file opens as a chat view when double-clicked. **It contains your private messages unencrypted.** Videos and voice messages are not saved. Check important images by eye.

### Marks next to messages

- **✓ a1b2c3** – in the archive.
- **● new a1b2c3** – not in the archive.

The six-character code is also printed under the same message in the archive file. Matching uses X's full message ID, not the short code. For the marks, only message IDs (no text) are stored on your computer. To forget them: **Advanced → Forget this chat’s archive record**.

**Check the whole chat** counts messages missing from the archive; **Add missing to archive** puts them in place.

## Deleting messages – `Delete messages`

Choose either **your own messages (for everyone)** or **the other side's (only for you)**; one job does not do both.

### So that "Just me" is never pressed

On your own message, X's **Delete** shows **Just me** and, below it, a red **Everyone**, which deletes without a second warning. The program presses only two rows: **Delete**, then **Everyone**.

1. The message must be yours according to two separate signs on the page; if they disagree it is skipped.
2. The row must read exactly **Everyone**, be the only one, and be **red**. Otherwise nothing is pressed.
3. During a job, every click on a row saying **Just me** / **for me** is blocked and deletion stops.
4. At the end, the log counts the rows actually pressed.

### First deletion

1. Archive.
2. Send `test` in the chat.
3. **Rehearsal (deletes nothing)**: the program opens the menu, shows the row it would press with a yellow frame, and closes it. If the frame is on **Everyone**, answer **Yes**.
4. With **At most** set to **1**, press **Delete** twice. `test` should disappear.
5. Then try 10, then leave it empty (all).

The rehearsal is required once per new tab and after every update.

### Where to start

- From the last message backwards / from the first message forwards.
- From the position on screen, backwards / forwards.
- **Start at code (optional)**: type the six-character code shown next to a message or in the archive.
- **Resume**: selected automatically after a deletion.

X cannot jump straight to a message, so the program scrolls there. Messages without **Everyone** are tried once, then remembered and passed over.

### Delete from an archive, by code

The program does not search the chat for what to delete; it takes the list from your archive file.

1. Choose **From archive: code to older (up)** or **From archive: code to newer (down)**.
2. **Choose archive file**.
3. Type the start code (empty = from the newest / oldest).
4. Enter the number to delete. **Count** shows how many the file holds, without touching the chat.
5. Press **Delete** twice.

It touches **only the messages in that list**, passes over ones that are already gone, and then downloads a **new archive** in which deleted messages are struck through and labelled **This message was deleted**. X's limit (500 per 15 minutes) still applies. Only deletions made by version 0.16.0 or later are recorded. If the browser asks about multiple downloads, allow it.

## Double verification – `Double verification` (deletes nothing)

**Archive** section → **Double verification** → choose the archive file. Every listed message is looked up in the chat (✓), then the chat is scanned again (✓✓). Deleted ones show as **⌫** and are not counted as problems; a message marked deleted but still present shows in red. Long chats take minutes; keep the tab in front.

## Not deleting the wrong message

- It deletes only from the starting point, in the chosen direction, **in order**. If you scroll during a job it returns to its place, or stops.
- Messages you send during a "from the last message" job are not touched.
- **Stop** or switching chats also protects the message whose menu is open.
- The confirmation text says where it will start. Read it before the second click.
- A date range (both ends included) can be used with "from the first" and "from the last". Messages whose date cannot be read are not touched.

## Deleting posts – `Posts`

1. In the **Posts** tab, choose a date.
2. Press **Open older ones in search**.
3. After the page reloads, choose the date again, set the limit to **1**, press **Delete** twice. Fill in your username if it is empty.
4. The **open** link in the log should say the page does not exist.

The profile timeline shows only about the last 3200 posts; use search for older ones.

## Delays and breaks

- A random delay (default 2 – 2.5 s) after every deletion.
- Optional breaks, for example 5 minutes after every 40 deletions.
- If X says to wait, the program waits and continues; after three breaks without permission it stops.
- X sends its own counter with delete requests (50 per window observed for posts). The panel shows it and waits for the reset. The extension only reads the response headers of delete requests.

## Tests

The tests run against a synthetic chat and never contact X:

```
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://localhost:8765/test/safety.html`.

## If something fails

**Advanced → Inspect (deletes nothing)** produces a report without message text, usernames or ID numbers. Attach it to an issue. Keep the X tab in front and do not fully cover the window while it works.

## License

Copyright © 2026 ANdATIon. [GNU AGPL-3.0](LICENSE): you may use, change and share it; if you distribute it or offer it as a network service, you must publish the source under the same license.
