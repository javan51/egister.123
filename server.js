const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "registers.json");

const defaultStore = {
  users: [
    { username: "fgcklwanda@gmail.com", password: "lwanda.123" }
  ],
  registers: []
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultStore, null, 2), "utf8");
  }
}

function readStore() {
  ensureStore();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  try {
    return JSON.parse(raw);
  } catch (error) {
    return defaultStore;
  }
}

function writeStore(store) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
}

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "FGCK LWANDA register API is running." });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  const store = readStore();
  const user = store.users.find(
    item => item.username === username && item.password === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid username or password." });
  }

  return res.json({
    ok: true,
    username: user.username,
    role: "admin"
  });
});

app.get("/api/registers", (req, res) => {
  const store = readStore();
  res.json(store.registers);
});

app.post("/api/registers", (req, res) => {
  const register = req.body;

  if (!register || !register.teacher || !Array.isArray(register.children)) {
    return res.status(400).json({ message: "Invalid register data." });
  }

  const store = readStore();
  const savedRegister = {
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
    ...register
  };

  store.registers.push(savedRegister);
  writeStore(store);

  return res.status(201).json(savedRegister);
});

app.delete("/api/registers/:id", (req, res) => {
  const { id } = req.params;
  const store = readStore();
  const originalLength = store.registers.length;
  store.registers = store.registers.filter(register => register.id !== id);

  if (store.registers.length === originalLength) {
    return res.status(404).json({ message: "Register not found." });
  }

  writeStore(store);
  return res.json({ ok: true, message: "Register deleted." });
});

app.listen(PORT, () => {
  console.log(`Register API running on http://localhost:${PORT}`);
});
