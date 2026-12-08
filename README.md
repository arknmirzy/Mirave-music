## Download & Installation

### Option A: Download from GitHub Releases (Recommended)
1. Open the **[Latest Releases (v1.7.0)](https://github.com/arknmirzy/Mirave-music/releases/latest)** page.
2. Download **`Mirave-Music.zip`**.
3. Extract the ZIP archive and open the **`Mirave-Music`** folder.

### Option B: Using Git
- **Fresh install:**
  ```bash
  git clone https://github.com/arknmirzy/Mirave-music.git
  cd Mirave-music
  ```
- **Update an existing clone:**
  ```bash
  cd Mirave-music
  git pull origin main
  ```

---

## How to Run

### 1. On Windows
Inside the extracted or cloned folder, double-click **`start.bat`**.
- On first launch, the script automatically runs `npm install`.
- Your browser will open to `http://localhost:3000`.

### 2. On Linux / macOS
Make sure **Node.js (>= 18)** is installed (`node -v`). If not:
- **Ubuntu/Debian:** `sudo apt update && sudo apt install -y nodejs npm`
- **Fedora:** `sudo dnf install -y nodejs npm`
- **Arch Linux:** `sudo pacman -S nodejs npm`
- **macOS (Homebrew):** `brew install node`

Run from inside the project folder (`Mirave-Music` or `Mirave-music`):
```bash
chmod +x start.sh
./start.sh
```
Or run manually:
```bash
npm install
npm start
```
Once the server is running, open **`http://localhost:3000`** in your browser if it does not open automatically.

---

## Listening on Mobile (Local Wi-Fi)

1. Make sure your phone and PC/laptop are connected to the same Wi-Fi network.
2. Start the app on your PC via `start.bat` or `./start.sh`.
3. Open the Mobile IP address shown in the terminal (e.g., `http://192.168.1.31:3000`) or scan the QR code from the pairing menu in the app.
4. In your mobile browser (Chrome / Safari), choose **Add to Home Screen** / **Install App** to use it as a standalone PWA.

---

## Stopping the Server

In the running terminal or Command Prompt window, press **`Ctrl + C`**.
