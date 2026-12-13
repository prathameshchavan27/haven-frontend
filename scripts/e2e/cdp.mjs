// A tiny headless-Chrome driver over the DevTools protocol, so end-to-end
// checks need no extra dependencies. Requires Google Chrome and Node 22+.
import { spawn } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export const APP = process.env.APP_URL ?? "http://localhost:5173"
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function launch({ outDir, port = 9333 }) {
  mkdirSync(outDir, { recursive: true })
  const profile = mkdtempSync(path.join(tmpdir(), "haven-e2e-"))
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--window-size=1280,900",
      "about:blank",
    ],
    { stdio: "ignore" }
  )

  let ws
  for (let attempt = 0; attempt < 50 && !ws; attempt++) {
    try {
      const targets = await (await fetch(`http://localhost:${port}/json/list`)).json()
      const page = targets.find((target) => target.type === "page")
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl)
        await new Promise((resolve, reject) => {
          ws.onopen = resolve
          ws.onerror = reject
        })
      }
    } catch {
      ws = undefined
    }
    if (!ws) await sleep(200)
  }
  if (!ws) throw new Error("Chrome did not start")

  let nextId = 1
  const pending = new Map()
  const listeners = new Set()
  const consoleErrors = []

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(JSON.stringify(message.error)))
      else resolve(message.result)
    } else if (message.method) {
      listeners.forEach((listener) => listener(message))
    }
  }

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })

  await send("Page.enable")
  await send("Runtime.enable")
  await send("Network.enable")
  listeners.add((message) => {
    if (message.method === "Runtime.exceptionThrown") {
      const details = message.params.exceptionDetails
      consoleErrors.push(details.exception?.description ?? details.text)
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "))
    }
  })

  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ?? result.exceptionDetails.text
      )
    }
    return result.result.value
  }

  async function waitFor(expression, label, timeout = 8000) {
    const end = Date.now() + timeout
    let lastError
    while (Date.now() < end) {
      try {
        if (await evaluate(expression)) return
      } catch (error) {
        lastError = error
      }
      await sleep(100)
    }
    throw new Error(`Timed out waiting for: ${label}${lastError ? ` (${lastError.message})` : ""}`)
  }

  const browser = {
    send,
    evaluate,
    waitFor,
    listeners,
    consoleErrors,

    /** Loads a page and waits for the new document, not the old one. */
    async goto(url) {
      await evaluate("window.__e2eStale = true")
      await send("Page.navigate", { url: url.startsWith("http") ? url : APP + url })
      await waitFor(
        "!window.__e2eStale && document.readyState === 'complete' && !!document.querySelector('#root > *')",
        `load ${url}`
      )
    },

    async reload() {
      await evaluate("window.__e2eStale = true")
      await send("Page.reload")
      await waitFor(
        "!window.__e2eStale && document.readyState === 'complete' && !!document.querySelector('#root > *')",
        "reload"
      )
    },

    text: () => evaluate("document.body.innerText"),

    hasText: (text) => evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`),

    waitForText: (text, timeout) =>
      waitFor(`document.body.innerText.includes(${JSON.stringify(text)})`, `text "${text}"`, timeout),

    /** Sets a text field found by its <label>, the way a user's typing would. */
    async fill(label, value, scope = "document") {
      await evaluate(`(() => {
        const root = ${scope};
        const l = [...root.querySelectorAll('label')].find(l => l.textContent.replace('*', '').trim() === ${JSON.stringify(label)});
        if (!l) throw new Error('No label ' + ${JSON.stringify(label)});
        const input = document.getElementById(l.htmlFor);
        const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, ${JSON.stringify(value)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`)
    },

    /** A real mouse click at the element's centre (needed for Radix menus). */
    async click(elementExpression) {
      // Scroll only as far as needed: scrolling the page under an open
      // dropdown moves it away from the click.
      await evaluate(`(${elementExpression}).scrollIntoView({ block: 'nearest' })`)
      const box = await evaluate(`(() => {
        const r = (${elementExpression}).getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      })()`)
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
        await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 })
      }
    },

    /** Waits for, then clicks, the enabled button or link with this exact text. */
    async clickButton(name, scope = "document") {
      const find = `[...((${scope}) ?? document).querySelectorAll('button, a')].find(b => b.textContent.trim() === ${JSON.stringify(name)} && !b.disabled)`
      await waitFor(`!!${find}`, `button "${name}"`)
      return browser.click(find)
    },

    async screenshot(name) {
      const { data } = await send("Page.captureScreenshot", { format: "png" })
      writeFileSync(path.join(outDir, `${name}.png`), Buffer.from(data, "base64"))
    },

    async close() {
      ws.close()
      chrome.kill()
      await sleep(300)
      rmSync(profile, { recursive: true, force: true })
    },
  }
  return browser
}

/** Runs named steps, records PASS/FAIL, and screenshots each failure. */
export function createRunner(browser) {
  const results = []
  return {
    results,
    async step(name, fn) {
      try {
        await fn()
        results.push(["PASS", name])
      } catch (error) {
        results.push(["FAIL", name, error.message])
        await browser.screenshot(`fail-${results.length}`).catch(() => {})
      }
    },
    info(message) {
      results.push(["INFO", message])
    },
    report() {
      for (const row of results) console.log(row.filter(Boolean).join("  "))
      const failed = results.filter(([status]) => status === "FAIL").length
      console.log(`\n${results.filter(([s]) => s === "PASS").length} passed, ${failed} failed`)
      return failed
    },
  }
}

export function expect(condition, message) {
  if (!condition) throw new Error(message)
}

export async function login(browser, email, password) {
  await browser.goto("/login")
  if (await browser.evaluate("location.pathname !== '/login'")) return
  await browser.fill("Email", email)
  await browser.fill("Password", password)
  await browser.clickButton("Log in")
  await browser.waitFor("location.pathname !== '/login'", "leave /login after login", 10000)
}

export async function logout(browser) {
  // Radix blocks clicks on the page while a dropdown or dialog is closing.
  await browser.waitFor(
    "!document.querySelector('[role=listbox], [role=dialog]') && getComputedStyle(document.body).pointerEvents !== 'none'",
    "page clickable before logout"
  )
  await browser.click("document.querySelector('button[aria-label^=\"Account menu\"]')")
  await browser.waitFor("!!document.querySelector('[role=menuitem]')", "account menu")
  await browser.click("[...document.querySelectorAll('[role=menuitem]')].find(i => i.textContent.includes('Log out'))")
  await browser.waitFor("location.pathname === '/login'", "/login after logout")
}
