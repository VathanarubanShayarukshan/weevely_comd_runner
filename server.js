const express = require("express");
const path = require("path");
const fs = require("fs");
const https = require("https"); // Built-in module

const app = express();
app.use(express.json());
app.use(express.static(__dirname));
app.use(express.static('public'));

// SSL பிழைகளைத் தவிர்க்க (Development-க்கு மட்டும்)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// URL-லிருந்து கோப்பைப் பதிவிறக்கம் செய்ய ஒரு சிறிய Helper Function
function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) return reject(new Error("Download Failed: " + res.statusCode));
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on("finish", () => {
        file.close();
        resolve();
      });
    }).on("error", (err) => {
      reject(err);
    });
  });
}

app.post("/run", async (req, res) => {
  const { filePath, password, command } = req.body;
  let finalPath;

  try {
    if (filePath.startsWith("http")) {
      // 1. தற்காலிகக் கோப்பு பெயர்
      const tempFileName = `remote_${Date.now()}.js`;
      finalPath = path.join(__dirname, tempFileName);

      // 2. https மூலம் டவுன்லோட் செய்தல்
      await downloadFile(filePath, finalPath);
    } else {
      finalPath = path.resolve(filePath);
    }

    // 3. Cache நீக்குதல்
    delete require.cache[require.resolve(finalPath)];

    // 4. இயக்குதல்
    const runner = require(finalPath);
    const output = await runner.runCommand(command, password);

    // 5. டவுன்லோட் செய்யப்பட்ட கோப்பை நீக்குதல்
    if (filePath.startsWith("http")) {
      fs.unlinkSync(finalPath);
    }

    res.json({ success: true, output });
  } catch (err) {
    res.json({ success: false, output: `Error: ${err.message}` });
  }
});

app.listen(3000, () => console.log("✅ Server ready on http://localhost:3000"));