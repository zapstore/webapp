## What you need

An Android phone running Android 10 or later. For now, Zapstore and the apps in its catalog are for 64-bit ARM phones (`arm64-v8a`). Support for 32-bit ARM (`armeabi-v7a`) is coming soon.

## Install Zapstore

```help-example get-zapstore
```

On your phone, tap the button and download the APK. On a computer, scan the QR code it shows with your phone. When Android asks, allow your browser to install apps.

Open Zapstore and it’s ready to use. There is nothing to sign up for.

## Find an app

The home screen shows stacks, which are lists of apps people put together, and the apps others are commenting on and [zapping](/help/social#zaps). Search covers the whole catalog and works offline.

![Home screen with curated stacks and recent activity](/public/home/screens/z-home.webp "phone")
![Search results for the word tor](/public/home/screens/z-search.webp "phone")
![An app page with its description, zap button and install bar](/public/home/screens/z-detail.webp "phone")

## Install an app

Before anything downloads, Zapstore shows who signed the app, whether its developer has [claimed](/help/security#claimed-and-unclaimed) it, and a security report.

1. Tap **Install** on the app page.
2. Read the sheet. A claimed app names its developer. An unclaimed app says so.
3. Tap **Install** again. Zapstore downloads the file and verifies it.
4. Android asks you to confirm the install.

![The install sheet for an app claimed by its developer](/public/home/screens/z-install.webp "phone")
![Download progress on the install bar](/public/home/screens/z-download.webp "phone")

Tap **Full report and release details** for the permissions, the package name, the file’s SHA-256, the signing certificate and the source. [Security](/help/security) explains each one.

## Keep apps up to date

Zapstore checks for new versions on your phone and lists them under **Updates**. Nothing about your installed apps is uploaded.

```help-diagram update-check
```

While Zapstore is open, it checks every few minutes. In **Settings** you choose how often it checks in the background (every hour by default) and whether background updates may use metered networks, such as mobile data.

Whenever Android allows it, updates install silently, without asking you each time.

![Installed apps with the update check status](/public/home/screens/z-updates.webp "phone")
![Settings with update frequency and the Tor or Direct network choice](/public/home/screens/z-tor.webp "phone")

> [!NOTE]
> Social features are optional. You only sign in to comment, zap, or share stacks, and you can turn **Social** off in Settings. See [Social](/help/social).
