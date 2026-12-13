// End-to-end check of the pools module against the running dev server and
// backend. The owner's ride is created through the API (E2E_HOSTEL_ID and
// E2E_WAYPOINT_ID default to BoHomes Haridwar and Mcleodganj Mall Road), so
// the traveller has a fresh pool to join. Leaves pools and members in the
// database. The backend allows one new pool per user per minute, so a run
// takes a couple of minutes.
//
//   E2E_EMAIL=… E2E_PASSWORD=… E2E_OTHER_EMAIL=… E2E_OTHER_PASSWORD=… \
//     node scripts/e2e/pools.mjs [outDir]
import { createRunner, expect, launch, login, logout } from "./cdp.mjs"

const API = process.env.API_URL ?? "http://localhost:8080/api/v1"
const owner = { email: process.env.E2E_EMAIL, password: process.env.E2E_PASSWORD }
const other = { email: process.env.E2E_OTHER_EMAIL, password: process.env.E2E_OTHER_PASSWORD }
if (!owner.email || !owner.password || !other.email || !other.password) {
  console.error("Set E2E_EMAIL, E2E_PASSWORD, E2E_OTHER_EMAIL and E2E_OTHER_PASSWORD.")
  process.exit(2)
}

const stamp = Date.now() % 100000
const pickup = `E2E Gate ${stamp}`
const title = `Cab from ${pickup}`

async function createOwnerPool() {
  const login = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(owner),
  }).then((response) => response.json())
  const departure = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
  departure.setHours(9, 0, 0, 0)
  const local = new Date(departure.getTime() - departure.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
  const send = () => fetch(`${API}/pools`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${login.accessToken}` },
    body: JSON.stringify({
      type: "TRANSPORT",
      // BoHomes, Haridwar by default.
      hostelHubId: process.env.E2E_HOSTEL_ID ?? "f9159b78-1d42-438a-8558-ae012641e938",
      capacity: 3,
      creatorJoining: true,
      pickupLocation: pickup,
      // Mcleodganj Mall Road by default.
      targetWaypointId: process.env.E2E_WAYPOINT_ID ?? "4ea43b98-f3ce-4bfe-9a1f-5489dc787581",
      vehicleCategory: "CAB",
      departureTime: local,
    }),
  })
  let response = await send()
  // The backend allows one new pool per user per minute.
  if (response.status === 429) {
    const wait = Number(response.headers.get("Retry-After") ?? 60) + 2
    console.log(`Pool rate limit hit; retrying in ${wait}s…`)
    await new Promise((resolve) => setTimeout(resolve, wait * 1000))
    response = await send()
  }
  const text = await response.text()
  if (!text) throw new Error(`Creating the test pool failed (HTTP ${response.status}, empty body)`)
  return JSON.parse(text)
}

const browser = await launch({ outDir: process.argv[2] ?? "e2e-output" })
const { step, info, report } = createRunner(browser)
const dialog = "document.querySelector('[role=dialog][data-state=open]')"
const dialogGone =
  "!document.querySelector('[role=dialog]') && getComputedStyle(document.body).pointerEvents !== 'none'"
const cardFor = (text) =>
  `[...document.querySelectorAll('main ul li')].find(li => li.innerText.includes(${JSON.stringify(text)}))`
let poolUrl = ""

async function pickSelect(triggerExpression, optionText) {
  await browser.click(triggerExpression)
  await browser.waitFor(`[...document.querySelectorAll('[role=option]')].some(o => o.textContent.trim() === ${JSON.stringify(optionText)})`, `option ${optionText}`)
  await browser.click(`[...document.querySelectorAll('[role=option]')].find(o => o.textContent.trim() === ${JSON.stringify(optionText)})`)
  await browser.waitFor("!document.querySelector('[role=listbox]')", "select closed")
}

try {
  await step("Setup: the owner has a fresh open pool", async () => {
    const pool = await createOwnerPool()
    expect(pool.externalId && pool.status === "OPEN", JSON.stringify(pool))
    poolUrl = `/pools/${pool.externalId}`
  })

  await step("A traveller opens Pools from the nav and sees the new pool", async () => {
    await login(browser, other.email, other.password)
    await browser.click("[...document.querySelectorAll('header nav a')].find(a => a.textContent.trim() === 'Pools')")
    await browser.waitFor("location.pathname === '/pools'", "/pools")
    await browser.waitForText(title, 10000)
    const card = await browser.evaluate(`${cardFor(title)}?.innerText ?? ''`)
    expect(card.includes("Shared ride"), `card missing type: ${card}`)
    expect(card.includes("Open"), `card missing status: ${card}`)
    expect(card.includes("1 of 3 seats filled"), `card missing seats: ${card}`)
    await browser.waitFor(`${cardFor(title)}?.innerText.includes('BoHomes')`, "hostel name on card")
    await browser.screenshot("pools-list")
  })

  await step("Filters narrow the list and can be cleared", async () => {
    await pickSelect("document.querySelector('[aria-label=\"Pool status\"]')", "Locked")
    await browser.waitFor("location.search.includes('status=LOCKED')", "status in URL")
    await browser.waitFor(`!document.querySelector('ul[aria-busy=true]') && !document.body.innerText.includes(${JSON.stringify(title)})`, "open pool filtered out")
    const statuses = await browser.evaluate("[...document.querySelectorAll('main ul li [data-slot=badge]')].map(b => b.textContent.trim())")
    expect(statuses.every((s) => s === "Locked"), `statuses: ${statuses.join()}`)
    await pickSelect("document.querySelector('[aria-label=\"Pool type\"]')", "Group activity")
    await browser.waitForText("No pools match these filters")
    await browser.clickButton("Clear filters")
    await browser.waitForText(title)
    expect(await browser.evaluate("location.search === ''"), "filters not cleared from URL")
  })

  await step("Pool page shows trip details, seats and the join form", async () => {
    await browser.click(`${cardFor(title)}.querySelector('a')`)
    await browser.waitFor(`location.pathname === ${JSON.stringify(poolUrl)}`, "pool page")
    await browser.waitForText("Trip details")
    await browser.waitForText("BoHomes, Haridwar")
    const text = await browser.text()
    for (const expected of ["Departure", pickup, "Cab", "1 of 3 seats filled", "2 seats free", "Request to join"]) {
      expect(text.includes(expected), `missing "${expected}"`)
    }
    await browser.screenshot("pool-detail")
  })

  await step("Request two seats; the request survives a reload", async () => {
    await pickSelect("document.getElementById([...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Seats').htmlFor)", "2 seats (me + 1)")
    await browser.clickButton("Request to join")
    await browser.waitForText("Your request")
    await browser.waitForText("You asked for 2 seats")
    await browser.waitForText("Pending")
    await browser.screenshot("pool-requested")
    await browser.reload()
    await browser.waitForText("You asked for 2 seats")
  })

  await step("Cancel the request after confirming", async () => {
    await browser.clickButton("Cancel request")
    await browser.waitForText("Cancel your request?")
    await browser.clickButton("Cancel request", dialog)
    await browser.waitForText("Request to join")
    await browser.waitFor(dialogGone, "dialog closed")
  })

  await step("Ask again after cancelling (records the seats the backend kept)", async () => {
    await browser.clickButton("Request to join")
    // Not "Your request": the cancel toast ("Your request was cancelled.") matches that.
    await browser.waitForText("You asked for")
    const seats = await browser.evaluate("document.body.innerText.match(/You asked for (\\d+) seat/)?.[1]")
    if (seats !== "1") info(`asked again for 1 seat, but the backend kept ${seats} (rejoin ignores requestedSeats)`)
  })

  await step("Request status comes from the server, not this browser", async () => {
    await browser.evaluate("localStorage.clear(); localStorage.setItem('haven.session', '1')")
    await browser.reload()
    await browser.waitForText("You asked for", 10000)
    await browser.waitForText("Pending")
  })

  // Runs before the ride submission: the backend allows one pool attempt per
  // user per minute, and only this one is expected to succeed.
  await step("Create an activity pool from a hostel link", async () => {
    const hostelId = await browser.evaluate(`fetch('${API}${poolUrl}').then(r => r.json()).then(p => p.hostelHubId)`)
    await browser.goto(`/pools/new?hostel=${hostelId}`)
    const hostelTrigger = "document.getElementById([...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Hostel').htmlFor)"
    await browser.waitFor(`${hostelTrigger}?.textContent.includes('BoHomes, Haridwar')`, "hostel preselected", 10000)

    await browser.click("document.querySelector('[role=radio][value=ACTIVITY]')")
    await browser.waitForText("Price per person (₹)")
    expect(!(await browser.hasText("Pickup point")), "ride fields still shown")
    await browser.fill("Price per person (₹)", "abc")
    await browser.clickButton("Create pool")
    await browser.waitForText("Enter an amount like 500 or 499.50.")
    await browser.waitForText("Choose when it starts.")
    await browser.screenshot("create-pool-activity")

    let body = null
    const capture = (message) => {
      if (message.method === "Network.requestWillBeSent" && message.params.request.method === "POST" && message.params.request.url.endsWith("/v1/pools")) {
        body = JSON.parse(message.params.request.postData ?? "null")
      }
    }
    browser.listeners.add(capture)
    const future = new Date(Date.now() + 4 * 864e5)
    const local = new Date(future.getTime() - future.getTimezoneOffset() * 60000).toISOString().slice(0, 11) + "16:00"
    await browser.fill("Starts", local)
    await browser.fill("Price per person (₹)", "250")
    await browser.fill("Seats", "5")
    await browser.clickButton("Create pool")
    await browser.waitFor("/^\\/pools\\/[0-9a-f-]{36}$/.test(location.pathname) || !!document.querySelector('[role=alert][data-slot=alert]') || !!document.querySelector('form [role=alert]')", "result", 10000)
    browser.listeners.delete(capture)

    expect(body, "no POST /v1/pools request seen")
    info(`activity request: ${JSON.stringify(body)}`)
    expect(body.type === "ACTIVITY" && body.hostelHubId === hostelId && body.price === 250 && body.capacity === 5, JSON.stringify(body))
    expect(body.activityTime === `${local}:00` && !("pickupLocation" in body), JSON.stringify(body))
    const error = await browser.evaluate("document.querySelector('form [role=alert]')?.innerText ?? ''")
    expect(await browser.evaluate("location.pathname !== '/pools/new'"), `not created: ${error}`)
    await browser.waitForText("Group activity")
    await browser.waitForText("BoHomes, Haridwar")
    await browser.waitForText("Details for group activities aren't available yet.")
    await browser.screenshot("activity-pool-created")
  })

  await step("Create form: ride fields validate, and a scooter caps the seats", async () => {
    await browser.goto("/pools")
    await browser.clickButton("Create pool")
    await browser.waitFor("location.pathname === '/pools/new'", "/pools/new")
    await browser.clickButton("Create pool")
    for (const message of ["Say where everyone meets.", "Choose where the ride is going.", "Choose when you're leaving."]) {
      await browser.waitForText(message)
    }
    await browser.click("document.querySelector('[role=radio][value=SCOOTER]')")
    await browser.waitFor("document.querySelector('input[type=number]').value === '2'", "seats capped at 2")
    await browser.fill("Departure", "2020-01-01T09:00")
    await browser.clickButton("Create pool")
    await browser.waitForText("Choose a time in the future.")
    await browser.screenshot("create-pool-errors")
  })

  await step("Create form: choosing a destination by region and place", async () => {
    const himachal = await browser.evaluate(`fetch('${API}/masterdata/countries/1/states').then(r => r.json()).then(s => s.find(x => x.name === 'Himachal Pradesh').id)`)
    expect(himachal, "no Himachal Pradesh")
    await pickSelect("document.querySelector('[aria-label=\"Destination region\"]')", "Himachal Pradesh")
    await browser.waitFor("!document.querySelector('[aria-label=\"Destination place\"]').disabled", "places loaded", 10000)
    await pickSelect("document.querySelector('[aria-label=\"Destination place\"]')", "Bhagsu Waterfall")
  })

  await step("Create form: submits the expected request, then the pool or an error", async () => {
    let body = null
    const capture = (message) => {
      if (message.method === "Network.requestWillBeSent" && message.params.request.method === "POST" && message.params.request.url.endsWith("/v1/pools")) {
        body = JSON.parse(message.params.request.postData ?? "null")
      }
    }
    browser.listeners.add(capture)
    await browser.click("document.querySelector('[role=radio][value=CAB]')")
    // The backend requires a hostel for now.
    await pickSelect("document.getElementById([...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Hostel').htmlFor)", "BoHomes, Rishikesh")
    await browser.fill("Pickup point", `E2E Form ${stamp}`)
    const future = new Date(Date.now() + 5 * 864e5)
    const local = new Date(future.getTime() - future.getTimezoneOffset() * 60000).toISOString().slice(0, 11) + "10:30"
    await browser.fill("Departure", local)
    await browser.fill("Seats", "3")
    const submitAndWait = async () => {
      await browser.clickButton("Create pool")
      await browser.waitFor("/^\\/pools\\/[0-9a-f-]{36}$/.test(location.pathname) || !!document.querySelector('[role=alert][data-slot=alert]')", "result", 10000)
    }
    await submitAndWait()
    // The activity pool above used this user's one pool for the minute.
    if (await browser.hasText("Too many attempts")) {
      info("rate limited after the activity pool; waiting a minute to retry the ride")
      await new Promise((resolve) => setTimeout(resolve, 62000))
      await submitAndWait()
    }
    browser.listeners.delete(capture)

    expect(body, "no POST /v1/pools request seen")
    expect(body.type === "TRANSPORT" && body.vehicleCategory === "CAB" && body.capacity === 3 && body.creatorJoining === true, JSON.stringify(body))
    expect(/^[0-9a-f-]{36}$/.test(body.targetWaypointId), `targetWaypointId ${body.targetWaypointId}`)
    expect(body.departureTime === `${local}:00`, `departureTime ${body.departureTime}`)
    expect(/^[0-9a-f-]{36}$/.test(body.hostelHubId ?? ""), `hostelHubId ${body.hostelHubId}`)
    info(`request: ${JSON.stringify(body)}`)

    const alert = await browser.evaluate("document.querySelector('[role=alert][data-slot=alert]')?.innerText ?? ''")
    expect(await browser.evaluate("location.pathname !== '/pools/new'"), `ride not created: ${alert}`)
    await browser.waitForText(`Cab from E2E Form ${stamp}`)
    await browser.waitForText("Requests")
    await browser.screenshot("ride-created")
  })

  await step("Create form opened from a hostel preselects it; it can be cleared", async () => {
    const hostelId = await browser.evaluate(`fetch('${API}${poolUrl}').then(r => r.json()).then(p => p.hostelHubId)`)
    await browser.goto(`/pools/new?hostel=${hostelId}`)
    const hostelTrigger = "document.getElementById([...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Hostel').htmlFor)"
    await browser.waitFor(`${hostelTrigger}.textContent.includes('BoHomes, Haridwar')`, "hostel preselected", 10000)
    await browser.click(hostelTrigger)
    await browser.waitFor("document.querySelectorAll('[role=option]').length > 0", "hostel options")
    const options = await browser.evaluate("[...document.querySelectorAll('[role=option]')].map(o => o.textContent.trim())")
    info(`hostel options for a traveller: ${options.join(" | ")}`)
    await browser.click("[...document.querySelectorAll('[role=option]')].find(o => o.textContent.trim() === 'No hostel')")
    await browser.waitFor(`${hostelTrigger}.textContent.includes('No hostel')`, "hostel cleared")
  })

  await step("The organiser sees the waiting request and who's going", async () => {
    await logout(browser)
    await login(browser, owner.email, owner.password)
    await browser.goto(poolUrl)
    // textContent: the section heading is styled uppercase, which innerText reflects.
    await browser.waitFor("document.body.textContent.includes('Waiting for you')", "waiting section", 10000)
    expect(!(await browser.hasText("Request to join")), "owner sees the join button")
    const text = await browser.text()
    expect(text.includes("You (organiser)"), "organiser missing from Going")
    expect(/Traveller [0-9A-F]{4}/.test(text), "traveller row missing")
    expect(text.includes("1 waiting"), "waiting count missing")
    await browser.screenshot("pool-requests")
  })

  await step("Approving fills the pool and locks it", async () => {
    await browser.click("document.querySelector('button[aria-label^=\"Approve Traveller\"]')")
    await browser.waitFor("!document.body.textContent.includes('Waiting for you')", "request moved out of waiting", 10000)
    await browser.waitForText("No requests waiting.")
    await browser.waitForText("3 of 3 seats filled")
    await browser.waitFor("[...document.querySelectorAll('main [data-slot=badge]')].some(b => b.textContent.trim() === 'Locked')", "pool locked")
    await browser.screenshot("pool-approved")
  })

  await step("The traveller sees they're in, and can leave", async () => {
    await logout(browser)
    await login(browser, other.email, other.password)
    await browser.goto(poolUrl)
    await browser.waitForText("You're in.", 10000)
    await browser.clickButton("Leave pool")
    await browser.waitForText("Leave this pool?")
    await browser.clickButton("Leave pool", dialog)
    await browser.waitFor(dialogGone, "dialog closed")
    await browser.waitForText("1 of 3 seats filled", 10000)
    await browser.waitForText("Request to join")
    await browser.waitFor("[...document.querySelectorAll('main [data-slot=badge]')].some(b => b.textContent.trim() === 'Open')", "pool reopened")
  })

  await step("Unknown pool shows a not-found state", async () => {
    await browser.goto("/pools/00000000-0000-0000-0000-000000000000")
    await browser.waitForText("We couldn't find that pool", 10000)
  })

  await step("Mobile (360px): list and detail have no horizontal overflow", async () => {
    await browser.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 760, deviceScaleFactor: 2, mobile: true })
    for (const page of ["/pools", poolUrl, "/pools/new"]) {
      await browser.goto(page)
      await browser.waitFor("!document.querySelector('[role=status][aria-label^=\"Loading\"]') && document.querySelectorAll('main h1').length > 0", "loaded")
      const width = await browser.evaluate("document.documentElement.scrollWidth")
      expect(width <= 360, `${page} scrollWidth ${width}`)
    }
    await browser.screenshot("pool-detail-mobile")
  })
} finally {
  info(`pool: ${poolUrl}`)
  const unexpected = browser.consoleErrors.filter((e) => !/status of 40[134]|status of 409|AxiosError/.test(e))
  info(`unexpected console errors: ${unexpected.length}${unexpected.length ? "\n" + unexpected.slice(0, 5).join("\n") : ""}`)
  const failed = report()
  await browser.close()
  process.exitCode = failed ? 1 : 0
}
