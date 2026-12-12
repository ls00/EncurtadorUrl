const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const crypto = require("crypto");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const mongoUri = process.env.MONGO_URI;
const memoryLinks = new Map();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "frontend")));

let URLModel = null;

async function connectDatabase() {
  if (!mongoUri) return;
  await mongoose.connect(mongoUri);
  const URLSchema = new mongoose.Schema({
    originalUrl: { type: String, required: true },
    shortUrl: { type: String, required: true, unique: true }
  });
  URLModel = mongoose.model("URL", URLSchema);
}

function createCode() {
  return crypto.randomBytes(4).toString("base64url").slice(0, 7);
}

app.post("/api/shorten", async (req, res) => {
  const { originalUrl } = req.body;
  try {
    const parsedUrl = new URL(originalUrl);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return res.status(400).json({ message: "Use um endereço http:// ou https://." });
    }

    let shortUrl;
    do {
      shortUrl = createCode();
    } while (memoryLinks.has(shortUrl));

    memoryLinks.set(shortUrl, parsedUrl.href);
    if (URLModel) {
      await URLModel.create({ originalUrl: parsedUrl.href, shortUrl });
    }
    return res.status(201).json({ shortUrl });
  } catch (error) {
    return res.status(400).json({ message: "Informe uma URL válida." });
  }
});

app.get("/api/:shortUrl", async (req, res) => {
  const { shortUrl } = req.params;
  const savedUrl = memoryLinks.get(shortUrl);
  if (savedUrl) return res.redirect(savedUrl);

  if (URLModel) {
    const record = await URLModel.findOne({ shortUrl });
    if (record) return res.redirect(record.originalUrl);
  }
  return res.status(404).json({ message: "URL não encontrada." });
});

app.get("/:shortUrl", async (req, res, next) => {
  if (req.params.shortUrl.includes(".")) return next();
  const { shortUrl } = req.params;
  const savedUrl = memoryLinks.get(shortUrl);
  if (savedUrl) return res.redirect(savedUrl);

  if (URLModel) {
    const record = await URLModel.findOne({ shortUrl });
    if (record) return res.redirect(record.originalUrl);
  }
  return res.status(404).send("URL não encontrada.");
});

connectDatabase().catch((error) => {
  console.error("Não foi possível conectar ao MongoDB. Usando armazenamento em memória.", error.message);
});

app.listen(PORT, () => {
  console.log(`Encurta disponível em http://localhost:${PORT}`);
});