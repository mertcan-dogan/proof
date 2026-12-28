# Proof

A private daily journal for one person: identity, action, proof, review.
The app is in Turkish. It works offline and has no login, tracking or server.

**Your entries stay on your device.** Only the app's code is online, and the
published app is blocked from connecting to any other website.

## Use it

Open your app's web address on your iPhone **in Safari**, then
**Share > Add to Home Screen**. Always open it from the home-screen icon.

Do this *before* writing anything: Safari and the home-screen app keep separate
journals.

## Back up

1. In the app: **İlerleme > Yedekleme > Yedek dosyası oluştur**.
2. On iPhone choose **Dosyalar'a Kaydet** (Save to Files) and pick iCloud Drive.

The app reminds you when 7 days have passed. The file is not encrypted, so
anyone who opens it can read it. Never add it to this project folder's code.

**To restore:** *Yedekleme > Yedek dosyası seç*. On a new phone, use *Yedeğim
var, geri yükle* on the first screen. Restoring replaces the journal on that
device, after asking, and can be undone from the same page.

**You will lose your journal without a backup if** you delete the app from the
home screen, clear Safari's website data, lose the phone, or change the app's
web address.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 24 or newer. In PowerShell:

    npm --prefix $HOME\proof install
    npm --prefix $HOME\proof run dev

Then open http://localhost:5199. This is a separate practice journal.

## Update it

After changing the code, in PowerShell:

    git -C $HOME\proof add -A
    git -C $HOME\proof commit -m "Describe the change"
    git -C $HOME\proof push

GitHub runs the tests and publishes in a few minutes. If a test fails, the old
version stays online. The app then shows "yeni bir sürümü hazır"; tap **Şimdi
güncelle**. Your entries are kept.

## For developers

- `npm test` runs the tests, `npm run build` checks types and builds `dist/`.
- `src/lib/dates.ts` holds all date rules: Europe/London, days change at 3am.
- `src/lib/db.ts` is the only code that touches storage (IndexedDB). To change
  the stored shape, raise the version there and only ever add steps.
- `src/lib/backup.ts` defines and checks the backup file format.
