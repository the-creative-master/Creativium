#!/usr/bin/env node
/*
    Creativium account server.

    One file, no packages: Node.js 22 or newer (its built-in SQLite keeps the
    accounts; without it, a JSON file does). Run it with

        node backend.js

    Settings come from the environment:
        PORT              port to listen on            (default 8787)
        DATA_DIR          where the database lives    (default ./data)
        ORIGINS           websites allowed to call the API, comma separated
                          (default *; the API is called with a token the page
                          keeps, not with cookies, so * is fine for most)
        STATE_MAX_BYTES   largest synced data per account (default 4194304)

    There is no limit on the number of accounts. A failed sign-in is counted
    per address and name, so that guessing a password is slow; nothing else
    is limited.

    The API (JSON, token in the Authorization header as "Bearer <token>"):
        POST /api/signup    {name, password}          -> {token, user}
        POST /api/login     {name, password}          -> {token, user}
        GET  /api/me                                  -> {user}
        POST /api/logout                              -> {ok: true}
        GET  /api/state                               -> {updatedAt, data}
        PUT  /api/state     {updatedAt, data}         -> {updatedAt}
        GET  /api/health                              -> {ok: true, storage}
*/
"use strict";

const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 8787;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const ORIGINS = (process.env.ORIGINS || "*").split(",").map(item => item.trim()).filter(Boolean);
const STATE_MAX_BYTES = Number(process.env.STATE_MAX_BYTES) || 4 * 1024 * 1024;
const MAX_BODY = STATE_MAX_BYTES + 64 * 1024;
const SESSION_DAYS = 30;
const GUESS_LIMIT = 20;            // failed sign-ins per address and name...
const GUESS_WINDOW = 15 * 60 * 1000; // ...within this time

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

const Store = (() => {
    try {
        const { DatabaseSync } = require("node:sqlite");
        return class SQLiteStore {
            constructor() {
                fs.mkdirSync(DATA_DIR, { recursive: true });
                this.db = new DatabaseSync(path.join(DATA_DIR, "accounts.db"));
                this.db.exec(`
                    CREATE TABLE IF NOT EXISTS users (
                        id TEXT PRIMARY KEY,
                        name TEXT UNIQUE NOT NULL,
                        salt TEXT NOT NULL,
                        hash TEXT NOT NULL,
                        created_at INTEGER NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS sessions (
                        token_hash TEXT PRIMARY KEY,
                        user_id TEXT NOT NULL,
                        expires_at INTEGER NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS states (
                        user_id TEXT PRIMARY KEY,
                        updated_at INTEGER NOT NULL,
                        data TEXT NOT NULL
                    );
                `);
                this.kind = "sqlite";
            }
            userByName(name) {
                return this.db.prepare("SELECT * FROM users WHERE name = ?").get(name) || null;
            }
            createUser(user) {
                this.db.prepare("INSERT INTO users (id, name, salt, hash, created_at) VALUES (?, ?, ?, ?, ?)")
                    .run(user.id, user.name, user.salt, user.hash, user.createdAt);
            }
            createSession(tokenHash, userId, expiresAt) {
                this.db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
                    .run(tokenHash, userId, expiresAt);
            }
            session(tokenHash) {
                return this.db.prepare("SELECT * FROM sessions WHERE token_hash = ?").get(tokenHash) || null;
            }
            deleteSession(tokenHash) {
                this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
            }
            deleteSessionsFor(userId) {
                this.db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
            }
            purgeExpired(now) {
                this.db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
            }
            getState(userId) {
                return this.db.prepare("SELECT updated_at, data FROM states WHERE user_id = ?").get(userId) || null;
            }
            setState(userId, updatedAt, data) {
                this.db.prepare(
                    "INSERT INTO states (user_id, updated_at, data) VALUES (?, ?, ?) "
                    + "ON CONFLICT(user_id) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data"
                ).run(userId, updatedAt, data);
            }
        };
    } catch (error) {
        /* No built-in SQLite: a JSON file, written whole each time. */
        return class JSONStore {
            constructor() {
                this.file = path.join(DATA_DIR, "accounts.json");
                this.kind = "json";
                this.data = { users: [], sessions: {}, states: {} };
                fs.mkdirSync(DATA_DIR, { recursive: true });
                try {
                    const parsed = JSON.parse(fs.readFileSync(this.file, "utf8"));
                    if (parsed && Array.isArray(parsed.users)) this.data = parsed;
                } catch (error) {
                    if (error.code !== "ENOENT") throw error;
                }
            }
            persist() {
                const temporary = this.file + ".tmp";
                fs.writeFileSync(temporary, JSON.stringify(this.data));
                fs.renameSync(temporary, this.file);
            }
            userByName(name) {
                return this.data.users.find(user => user.name === name) || null;
            }
            createUser(user) {
                this.data.users.push(user);
                this.persist();
            }
            createSession(tokenHash, userId, expiresAt) {
                this.data.sessions[tokenHash] = { user_id: userId, expires_at: expiresAt };
                this.persist();
            }
            session(tokenHash) {
                return this.data.sessions[tokenHash] || null;
            }
            deleteSession(tokenHash) {
                delete this.data.sessions[tokenHash];
                this.persist();
            }
            deleteSessionsFor(userId) {
                for (const hash of Object.keys(this.data.sessions)) {
                    if (this.data.sessions[hash].user_id === userId) delete this.data.sessions[hash];
                }
                this.persist();
            }
            purgeExpired(now) {
                for (const hash of Object.keys(this.data.sessions)) {
                    if (this.data.sessions[hash].expires_at < now) delete this.data.sessions[hash];
                }
                this.persist();
            }
            getState(userId) {
                return this.data.states[userId] || null;
            }
            setState(userId, updatedAt, data) {
                this.data.states[userId] = { updated_at: updatedAt, data };
                this.persist();
            }
        };
    }
})();

const store = new Store();

/* ------------------------------------------------------------------ */
/* Accounts                                                            */
/* ------------------------------------------------------------------ */

const scrypt = (password, salt) => new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key.toString("hex")));
});

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    return { salt, hash: await scrypt(password, salt) };
}

async function verifyPassword(password, salt, expected) {
    const actual = Buffer.from(await scrypt(password, salt), "hex");
    const wanted = Buffer.from(expected, "hex");
    return actual.length === wanted.length && crypto.timingSafeEqual(actual, wanted);
}

const publicUser = user => ({ id: user.id, name: user.name });

function newSession(userId) {
    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
    store.createSession(sha256(token), userId, expiresAt);
    return token;
}

function sha256(text) {
    return crypto.createHash("sha256").update(text).digest("hex");
}

function userForToken(request) {
    const header = String(request.headers.authorization || "");
    const match = /^Bearer\s+([A-Za-z0-9_-]+)$/.exec(header);
    if (!match) return null;
    const session = store.session(sha256(match[1]));
    if (!session || session.expires_at < Date.now()) return null;
    return userById(session.user_id);
}

/* The stores above find users by name; this finds one by id. */
function userById(id) {
    if (store.kind === "sqlite") {
        return store.db.prepare("SELECT * FROM users WHERE id = ?").get(id) || null;
    }
    return store.data.users.find(user => user.id === id) || null;
}

const NAME_RULE = /^[A-Za-z0-9_.-]{3,32}$/;

function validName(name) {
    return typeof name === "string" && NAME_RULE.test(name);
}

function validPassword(password) {
    return typeof password === "string" && password.length >= 8 && password.length <= 200;
}

/* Failed sign-ins, per address and name. */
const failures = new Map();

function throttled(key) {
    const record = failures.get(key);
    if (!record) return false;
    if (Date.now() - record.first > GUESS_WINDOW) {
        failures.delete(key);
        return false;
    }
    return record.count >= GUESS_LIMIT;
}

function noteFailure(key) {
    const record = failures.get(key);
    if (!record || Date.now() - record.first > GUESS_WINDOW) {
        failures.set(key, { count: 1, first: Date.now() });
        return;
    }
    record.count++;
}

function clearFailures(key) {
    failures.delete(key);
}

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

function send(response, status, body, close) {
    const text = JSON.stringify(body);
    response.writeHead(status, {
        ...(close ? { "Connection": "close" } : {}),
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(text),
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": ORIGINS.includes("*") ? "*" : ORIGINS.join(", "),
        "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type"
    });
    response.end(text);
}

const fail = (response, status, code, message) => send(response, status, { error: code, message });

function readBody(request) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        request.on("data", chunk => {
            if (size > MAX_BODY) return;
            size += chunk.length;
            if (size > MAX_BODY) {
                /* The rest of the body is drained, not read; the reply says
                   why, and the connection closes so nothing is mistaken
                   for the next request. */
                request.resume();
                reject(Object.assign(new Error("too large"), { status: 413 }));
                return;
            }
            chunks.push(chunk);
        });
        request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        request.on("error", reject);
    });
}

async function jsonBody(request) {
    const text = await readBody(request);
    if (!text) return {};
    try {
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
        return parsed;
    } catch (error) {
        throw Object.assign(new Error("invalid JSON"), { status: 400 });
    }
}

async function handle(request, response) {
    const url = new URL(request.url, "http://localhost");
    const route = request.method + " " + url.pathname;

    if (request.method === "OPTIONS") {
        response.writeHead(204, {
            "Access-Control-Allow-Origin": ORIGINS.includes("*") ? "*" : ORIGINS.join(", "),
            "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
            "Access-Control-Allow-Headers": "Authorization, Content-Type",
            "Access-Control-Max-Age": "86400"
        });
        response.end();
        return;
    }

    if (route === "GET /") {
        send(response, 200, { name: "Creativium accounts", ok: true, api: "/api" });
        return;
    }
    if (route === "GET /api/health") {
        send(response, 200, { ok: true, storage: store.kind });
        return;
    }

    try {
        if (route === "POST /api/signup" || route === "POST /api/login") {
            const body = await jsonBody(request);
            const name = body.name;
            const password = body.password;
            const key = request.socket.remoteAddress + "|" + String(name);
            if (!validName(name)) {
                fail(response, 400, "bad-name", "A name has 3 to 32 letters, digits, dots, underscores or hyphens.");
                return;
            }
            if (!validPassword(password)) {
                fail(response, 400, "bad-password", "A password has at least 8 characters.");
                return;
            }
            if (throttled(key)) {
                fail(response, 429, "slow-down", "Too many wrong attempts. Try again in a few minutes.");
                return;
            }
            const existing = store.userByName(name);
            if (route === "POST /api/signup") {
                if (existing) {
                    fail(response, 409, "name-taken", "That name is already in use.");
                    return;
                }
                const { salt, hash } = await hashPassword(password);
                const user = { id: crypto.randomUUID(), name, salt, hash, createdAt: Date.now() };
                store.createUser(user);
                send(response, 201, { token: newSession(user.id), user: publicUser(user) });
                return;
            }
            if (!existing || !(await verifyPassword(password, existing.salt, existing.hash))) {
                noteFailure(key);
                fail(response, 401, "wrong-credentials", "That name and password do not match.");
                return;
            }
            clearFailures(key);
            send(response, 200, { token: newSession(existing.id), user: publicUser(existing) });
            return;
        }

        const user = userForToken(request);
        if (!user) {
            fail(response, 401, "sign-in-required", "Sign in first.");
            return;
        }
        if (route === "GET /api/me") {
            send(response, 200, { user: publicUser(user) });
            return;
        }
        if (route === "POST /api/logout") {
            const match = /^Bearer\s+([A-Za-z0-9_-]+)$/.exec(String(request.headers.authorization || ""));
            if (match) store.deleteSession(sha256(match[1]));
            send(response, 200, { ok: true });
            return;
        }
        if (route === "GET /api/state") {
            const state = store.getState(user.id);
            send(response, 200, {
                updatedAt: state ? state.updated_at : 0,
                data: state ? JSON.parse(state.data) : null
            });
            return;
        }
        if (route === "PUT /api/state") {
            const body = await jsonBody(request);
            if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
                fail(response, 400, "bad-state", "The data must be an object.");
                return;
            }
            const text = JSON.stringify(body.data);
            if (Buffer.byteLength(text) > STATE_MAX_BYTES) {
                fail(response, 413, "too-large", "The data is larger than this server keeps for one account.");
                return;
            }
            const updatedAt = Number(body.updatedAt) || Date.now();
            store.setState(user.id, updatedAt, text);
            send(response, 200, { updatedAt });
            return;
        }
        fail(response, 404, "not-found", "No such API call.");
    } catch (error) {
        if (error && error.status === 413) {
            send(response, 413, { error: "too-large", message: "The request is larger than this server accepts." }, true);
            return;
        }
        if (error && error.status === 400) {
            fail(response, 400, "bad-json", "The request is not valid JSON.");
            return;
        }
        console.error(error);
        fail(response, 500, "server-error", "Something went wrong on the server.");
    }
}

const purge = () => store.purgeExpired(Date.now());
purge();
setInterval(purge, 60 * 60 * 1000).unref();

http.createServer((request, response) => {
    handle(request, response).catch(error => {
        console.error(error);
        if (!response.headersSent) fail(response, 500, "server-error", "Something went wrong on the server.");
    });
}).listen(PORT, "0.0.0.0", () => {
    console.log("Creativium accounts listening on port " + PORT + " (" + store.kind + " storage in " + DATA_DIR + ")");
});
