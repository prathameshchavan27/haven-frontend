// End-to-end check of the itineraries module against the running dev server
// and backend. Creates data in the backend's database (there is no delete
// endpoint for itineraries).
//
//   E2E_EMAIL=… E2E_PASSWORD=… E2E_OTHER_EMAIL=… E2E_OTHER_PASSWORD=… \
//     node scripts/e2e/itineraries.mjs [outDir]
import { createRunner, expect, launch, login, logout } from "./cdp.mjs"

const owner = { email: process.env.E2E_EMAIL, password: process.env.E2E_PASSWORD }
const other = { email: process.env.E2E_OTHER_EMAIL, password: process.env.E2E_OTHER_PASSWORD }
if (!owner.email || !owner.password || !other.email || !other.password) {
  console.error("Set E2E_EMAIL, E2E_PASSWORD, E2E_OTHER_EMAIL and E2E_OTHER_PASSWORD.")
  process.exit(2)
}

const browser = await launch({ outDir: process.argv[2] ?? "e2e-output" })
const { step, info, report } = createRunner(browser)
const stamp = Date.now() % 100000
const title = `Kangra Valley Loop ${stamp}`
const dialog = "document.querySelector('[role=dialog][data-state=open]')"
// A closing dialog's overlay still swallows clicks, and a dialog opened from
// a dropdown can leave the page unclickable, so wait for both to clear.
const dialogGone =
  "!document.querySelector('[role=dialog]') && getComputedStyle(document.body).pointerEvents !== 'none'"
const daySection = (n) =>
  `[...document.querySelectorAll('section')].find(s => s.querySelector('h3')?.textContent.trim().startsWith('Day ${n}'))`
const stopNames = (n) =>
  browser.evaluate(`[...(${daySection(n)}).querySelectorAll('li h4')].map(h => h.textContent.trim())`)

async function openStopMenu(name, item) {
  await browser.click(`document.querySelector('button[aria-label="Actions for ${name}"]')`)
  await browser.waitFor("!!document.querySelector('[role=menuitem]')", "stop menu")
  await browser.click(`[...document.querySelectorAll('[role=menuitem]')].find(i => i.textContent.trim() === ${JSON.stringify(item)})`)
}

async function addStop(day, { place, city, time = "", map = "", notes = "" }) {
  await browser.click(`[...(${daySection(day)}).querySelectorAll('button')].find(b => b.textContent.trim() === 'Add stop')`)
  await browser.waitFor(`!!${dialog}`, "stop dialog")
  await browser.fill("Place", place, dialog)
  await browser.fill("City or town", city, dialog)
  await browser.fill("Time", time, dialog)
  await browser.fill("Map link", map, dialog)
  await browser.fill("Notes", notes, dialog)
  await browser.clickButton("Add stop", dialog)
  await browser.waitFor(dialogGone, "dialog closed")
  await browser.waitFor(`[...(${daySection(day)}).querySelectorAll('li h4')].some(h => h.textContent.trim() === ${JSON.stringify(place)})`, `stop ${place}`)
}

let itineraryUrl = ""
let blankUrl = ""
let cloneUrl = ""

try {
  await step("Owner logs in and opens Itineraries from the nav", async () => {
    await login(browser, owner.email, owner.password)
    await browser.click("[...document.querySelectorAll('header nav a')].find(a => a.textContent.trim() === 'Itineraries')")
    await browser.waitFor("location.pathname === '/itineraries'", "/itineraries")
    await browser.waitFor("!document.querySelector('[aria-label=\"Loading itineraries\"]')", "list loaded")
    await browser.screenshot("list-explore")
  })

  await step("Explore shows only public itineraries", async () => {
    const badges = await browser.evaluate("[...document.querySelectorAll('main ul li')].filter(li => li.innerText.includes('Private')).length")
    expect(badges === 0, `${badges} private cards in Explore`)
  })

  await step("Create form validates the title", async () => {
    await browser.clickButton("New itinerary")
    await browser.waitFor("location.pathname === '/itineraries/new'", "/itineraries/new")
    await browser.clickButton("Create itinerary")
    await browser.waitForText("Give your itinerary a title.")
  })

  await step("Create an itinerary with a region and public visibility", async () => {
    await browser.fill("Title", title)
    await browser.fill("Description", "Five slow days between Dharamshala and Bir.")
    await browser.click("document.getElementById([...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Region').htmlFor)")
    await browser.waitFor("[...document.querySelectorAll('[role=option]')].some(o => o.textContent.trim() === 'Himachal Pradesh')", "region options")
    await browser.click("[...document.querySelectorAll('[role=option]')].find(o => o.textContent.trim() === 'Himachal Pradesh')")
    await browser.waitFor("!document.querySelector('[role=listbox]')", "select closed")
    await browser.click("document.querySelector('[role=radio][value=PUBLIC]')")
    await browser.screenshot("create-form")
    await browser.clickButton("Create itinerary")
    await browser.waitFor("/^\\/itineraries\\/[0-9a-f-]{36}$/.test(location.pathname)", "detail page", 10000)
    itineraryUrl = await browser.evaluate("location.pathname")
    await browser.waitForText(title)
    await browser.waitForText("Plan your first day")
  })

  await step("Add two days", async () => {
    await browser.clickButton("Add day")
    await browser.waitFor(`!!${daySection(1)}`, "Day 1")
    await browser.clickButton("Add day")
    await browser.waitFor(`!!${daySection(2)}`, "Day 2")
    await browser.waitForText("2 days")
  })

  await step("Stop form validates required fields and the map link", async () => {
    await browser.click(`[...(${daySection(1)}).querySelectorAll('button')].find(b => b.textContent.trim() === 'Add stop')`)
    await browser.waitFor(`!!${dialog}`, "stop dialog")
    await browser.clickButton("Add stop", dialog)
    await browser.waitForText("Name this stop.")
    await browser.waitForText("Enter the city or town.")
    await browser.fill("Map link", "maps.google.com", dialog)
    await browser.clickButton("Add stop", dialog)
    await browser.waitForText("Enter a full link starting with https://")
    await browser.screenshot("stop-validation")
    await browser.clickButton("Cancel", dialog)
    await browser.waitFor(dialogGone, "dialog closed")
  })

  await step("Add three stops to Day 1", async () => {
    await addStop(1, {
      place: "Bhagsu Waterfall",
      city: "McLeod Ganj",
      time: "8:00 AM – 10:00 AM",
      map: "https://maps.google.com/?q=Bhagsu+Waterfall",
      notes: "Go early to beat the crowds.",
    })
    await addStop(1, { place: "Tsuglagkhang Complex", city: "McLeod Ganj", time: "11:00 AM" })
    await addStop(1, { place: "Triund Trailhead", city: "Dharamkot" })
    const names = await stopNames(1)
    expect(names.join("|") === "Bhagsu Waterfall|Tsuglagkhang Complex|Triund Trailhead", names.join("|"))
    expect(await browser.hasText("Go early to beat the crowds."), "notes not shown")
    expect(await browser.evaluate("!!document.querySelector('a[href^=\"https://maps.google.com\"]')"), "map link missing")
    await browser.screenshot("detail-owner")
  })

  await step("Move a stop up, and the order survives a reload", async () => {
    await openStopMenu("Triund Trailhead", "Move up")
    await browser.waitFor(`[...(${daySection(1)}).querySelectorAll('li h4')].map(h => h.textContent.trim()).join('|') === 'Bhagsu Waterfall|Triund Trailhead|Tsuglagkhang Complex'`, "reordered")
    await browser.reload()
    await browser.waitFor(`!!${daySection(1)}`, "reloaded")
    const names = await stopNames(1)
    expect(names.join("|") === "Bhagsu Waterfall|Triund Trailhead|Tsuglagkhang Complex", `after reload: ${names.join("|")}`)
  })

  await step("Edit a stop and keep its notes", async () => {
    await openStopMenu("Bhagsu Waterfall", "Edit")
    await browser.waitFor(`!!${dialog} && document.body.innerText.includes('Edit stop')`, "edit dialog")
    expect(
      await browser.evaluate(`[...${dialog}.querySelectorAll('textarea')].some(t => t.value === 'Go early to beat the crowds.')`),
      "notes not prefilled"
    )
    await browser.fill("Time", "7:30 AM – 9:30 AM", dialog)
    await browser.clickButton("Save changes", dialog)
    await browser.waitForText("7:30 AM – 9:30 AM")
    await browser.waitFor(dialogGone, "dialog closed")
    expect(await browser.hasText("Go early to beat the crowds."), "notes lost after edit")
  })

  await step("Delete a stop after confirming", async () => {
    await openStopMenu("Tsuglagkhang Complex", "Delete")
    await browser.waitForText("Delete this stop?")
    await browser.clickButton("Delete", dialog)
    await browser.waitFor(`![...(${daySection(1)}).querySelectorAll('li h4')].some(h => h.textContent.includes('Tsuglagkhang'))`, "stop removed")
    await browser.waitFor(dialogGone, "dialog closed")
  })

  await step("Delete a day after confirming", async () => {
    await browser.click(`document.querySelector('button[aria-label="More actions for Day 2"]')`)
    await browser.waitFor("!!document.querySelector('[role=menuitem]')", "day menu")
    await browser.click("[...document.querySelectorAll('[role=menuitem]')].find(i => i.textContent.includes('Delete day'))")
    await browser.waitForText("Delete Day 2?")
    await browser.clickButton("Delete", dialog)
    await browser.waitFor(`!${daySection(2)}`, "Day 2 removed")
    await browser.waitForText("1 day")
    await browser.waitFor(dialogGone, "dialog closed")
  })

  await step("Edit details: rename and make private", async () => {
    await browser.clickButton("Edit details")
    await browser.waitFor(`!!${dialog}`, "edit dialog")
    await browser.fill("Title", `${title} (edited)`, dialog)
    await browser.click(`${dialog}.querySelector('[role=radio][value=PRIVATE]')`)
    await browser.clickButton("Save changes", dialog)
    await browser.waitForText(`${title} (edited)`)
    await browser.waitFor("[...document.querySelectorAll('[data-slot=badge]')].some(b => b.textContent.includes('Private'))", "Private badge")
    await browser.waitFor(dialogGone, "dialog closed")
  })

  await step("My itineraries lists it as private; Explore hides it", async () => {
    await browser.goto("/itineraries?tab=mine")
    await browser.waitForText(`${title} (edited)`)
    expect(
      await browser.evaluate(`[...document.querySelectorAll('main ul li')].find(li => li.innerText.includes(${JSON.stringify(title)}))?.innerText.includes('Private')`),
      "no Private badge on card"
    )
    await browser.screenshot("list-mine")
    await browser.clickButton("Explore")
    await browser.waitFor(
      "[...document.querySelectorAll('[role=tab]')].find(t => t.textContent.trim() === 'Explore')?.getAttribute('aria-selected') === 'true'",
      "Explore tab selected"
    )
    await browser.waitFor(
      `!document.querySelector('[aria-label="Loading itineraries"]') && !!document.querySelector('main ul li') && !document.body.innerText.includes(${JSON.stringify(title)})`,
      "Explore list without the private itinerary"
    )
    const activeTabs = await browser.evaluate("[...document.querySelectorAll('[role=tab][data-state=active]')].map(t => t.textContent.trim())")
    expect(activeTabs.join() === "Explore", `active tabs: ${activeTabs.join()}`)
    await browser.screenshot("list-explore-after-tab")
  })

  await step("Make it public again; the region filter finds it", async () => {
    await browser.goto(itineraryUrl)
    await browser.clickButton("Edit details")
    await browser.waitFor(`!!${dialog}`, "edit dialog")
    await browser.click(`${dialog}.querySelector('[role=radio][value=PUBLIC]')`)
    await browser.clickButton("Save changes", dialog)
    await browser.waitFor("[...document.querySelectorAll('[data-slot=badge]')].some(b => b.textContent.includes('Public'))", "Public badge")
    await browser.waitFor(dialogGone, "dialog closed")
    const himachal = await browser.evaluate(`fetch('http://localhost:8080/api/v1/masterdata/countries/1/states').then(r => r.json()).then(s => s.find(x => x.name === 'Himachal Pradesh').id)`)
    await browser.goto(`/itineraries?region=${himachal}`)
    await browser.waitForText(`${title} (edited)`)
  })

  // The backend can't yet clone itineraries that have stops (it drops the
  // waypoints' required city), so a stop-less one covers the success path.
  await step("Create a second, stop-less public itinerary", async () => {
    await browser.goto("/itineraries/new")
    await browser.fill("Title", `${title} – blank`)
    await browser.click("document.querySelector('[role=radio][value=PUBLIC]')")
    await browser.clickButton("Create itinerary")
    await browser.waitFor("/^\\/itineraries\\/[0-9a-f-]{36}$/.test(location.pathname)", "detail page", 10000)
    blankUrl = await browser.evaluate("location.pathname")
    await browser.clickButton("Add day")
    await browser.waitFor(`!!${daySection(1)}`, "Day 1")
  })

  await step("Another user sees it read-only, without owner controls", async () => {
    await logout(browser)
    await login(browser, other.email, other.password)
    await browser.goto(itineraryUrl)
    await browser.waitForText("Copy to my itineraries")
    expect(!(await browser.hasText("Edit details")), "non-owner sees Edit details")
    expect(!(await browser.hasText("Add stop")), "non-owner sees Add stop")
    expect(!(await browser.evaluate("!!document.querySelector('button[aria-label^=\"Actions for\"]')")), "non-owner sees stop actions")
    await browser.screenshot("detail-visitor")
  })

  await step("Copying an itinerary with stops: copies it, or shows an error if the backend fails", async () => {
    await browser.clickButton("Copy to my itineraries")
    await browser.waitFor(
      `location.pathname !== ${JSON.stringify(itineraryUrl)} || document.body.innerText.includes("We couldn't copy this itinerary")`,
      "copy result",
      10000
    )
    if (await browser.evaluate(`location.pathname === ${JSON.stringify(itineraryUrl)}`)) {
      info("Copy with stops failed on the backend (known city bug); the error toast was shown and the page stayed put.")
      expect(await browser.hasText("Copy to my itineraries"), "page changed after a failed copy")
      expect(await browser.evaluate("!document.querySelector('button[disabled]')"), "button stuck disabled")
    } else {
      await browser.waitForText("Your copy")
      await browser.waitForText("Bhagsu Waterfall")
    }
  })

  await step("Copying a stop-less itinerary opens the copy", async () => {
    await browser.goto(blankUrl)
    await browser.clickButton("Copy to my itineraries")
    await browser.waitFor(`location.pathname !== ${JSON.stringify(blankUrl)}`, "navigated to copy", 10000)
    cloneUrl = await browser.evaluate("location.pathname")
    expect(/^\/itineraries\/[0-9a-f-]{36}$/.test(cloneUrl), `copy URL ${cloneUrl}`)
    await browser.waitForText("Your copy")
    await browser.waitForText("(Clone)")
    await browser.waitForText("Edit details")
    await browser.waitForText("Day 1")
  })

  await step("The original shows its copy count", async () => {
    await browser.goto(blankUrl)
    await browser.waitForText("Copied once")
  })

  await step("Owners can't see someone else's private copy", async () => {
    await browser.goto(cloneUrl)
    await browser.clickButton("Edit details")
    await browser.waitFor(`!!${dialog}`, "edit dialog")
    await browser.click(`${dialog}.querySelector('[role=radio][value=PRIVATE]')`)
    await browser.clickButton("Save changes", dialog)
    await browser.waitFor("[...document.querySelectorAll('[data-slot=badge]')].some(b => b.textContent.includes('Private'))", "Private badge")
    await browser.waitFor(dialogGone, "dialog closed")
    await logout(browser)
    await login(browser, owner.email, owner.password)
    await browser.goto(cloneUrl)
    await browser.waitForText("We couldn't find that itinerary")
  })

  await step("Places tab asks for a region first", async () => {
    await browser.goto("/itineraries?tab=places")
    await browser.waitForText("Pick a region to explore places")
    expect(
      await browser.evaluate("[...document.querySelectorAll('[role=tab][data-state=active]')].map(t => t.textContent.trim()).join() === 'Places'"),
      "Places tab not active"
    )
  })

  await step("Places lists this run's stops in their itinerary's region, merged by name", async () => {
    const himachal = await browser.evaluate(`fetch('http://localhost:8080/api/v1/masterdata/countries/1/states').then(r => r.json()).then(s => s.find(x => x.name === 'Himachal Pradesh').id)`)
    await browser.goto(`/itineraries?tab=places&region=${himachal}`)
    await browser.waitForText("Bhagsu Waterfall", 10000)
    await browser.waitForText("Triund Trailhead")
    await browser.waitForText("in Himachal Pradesh")
    const bhagsuCards = await browser.evaluate("[...document.querySelectorAll('main ul li h3')].filter(h => h.textContent.trim() === 'Bhagsu Waterfall').length")
    expect(bhagsuCards === 1, `Bhagsu Waterfall shown ${bhagsuCards} times`)
    expect(await browser.hasText("Go early to beat the crowds."), "notes missing")
    expect(await browser.evaluate("!!document.querySelector('main ul a[href^=\"https://maps.google.com\"]')"), "map link missing")
    const cardText = await browser.evaluate("[...document.querySelectorAll('main ul li')].find(li => li.querySelector('h3')?.textContent.trim() === 'Bhagsu Waterfall')?.innerText ?? ''")
    const merged = Number(cardText.match(/In (\d+) itineraries/)?.[1] ?? 1)
    // This run's itinerary and its copy both have the stop, so at least 2.
    expect(merged >= 2, `Bhagsu Waterfall merged from ${merged} stops; the copy's stop is missing`)
    info(`Bhagsu Waterfall merged from ${merged} stops`)
    await browser.screenshot("places")
  })

  await step("Places search filters and clears", async () => {
    await browser.fill("Search places", "bhagsu")
    await browser.waitFor("[...document.querySelectorAll('main ul li h3')].map(h => h.textContent.trim()).join() === 'Bhagsu Waterfall'", "only Bhagsu shown")
    await browser.waitFor("/^1 of \\d+ places/.test(document.querySelector('main [aria-live=polite] p')?.textContent ?? '')", "match count")
    await browser.fill("Search places", "zzzz-nothing")
    await browser.waitForText("No places match")
    await browser.clickButton("Clear search")
    await browser.waitForText("Triund Trailhead")
  })

  await step("A region with no places says so", async () => {
    const bihar = await browser.evaluate(`fetch('http://localhost:8080/api/v1/masterdata/countries/1/states').then(r => r.json()).then(s => s.find(x => x.name === 'Bihar').id)`)
    await browser.goto(`/itineraries?tab=places&region=${bihar}`)
    await browser.waitForText("No places in Bihar yet", 10000)
  })

  await step("Unknown itinerary shows a not-found state", async () => {
    await browser.goto("/itineraries/00000000-0000-0000-0000-000000000000")
    await browser.waitForText("We couldn't find that itinerary", 10000)
  })

  await step("Mobile (360px): list and detail have no horizontal overflow", async () => {
    await browser.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 760, deviceScaleFactor: 2, mobile: true })
    for (const page of ["/itineraries", itineraryUrl]) {
      await browser.goto(page)
      await browser.waitFor("!document.querySelector('[role=status][aria-label^=\"Loading\"]')", "loaded")
      await browser.waitFor("document.querySelectorAll('main h1').length > 0", "heading")
      const width = await browser.evaluate("document.documentElement.scrollWidth")
      expect(width <= 360, `${page} scrollWidth ${width}`)
    }
    await browser.screenshot("detail-mobile")
  })
} finally {
  info(`itinerary: ${itineraryUrl} · copy: ${cloneUrl}`)
  const unexpected = browser.consoleErrors.filter((e) => !/status of 40[134]|AxiosError/.test(e))
  info(`unexpected console errors: ${unexpected.length}${unexpected.length ? "\n" + unexpected.slice(0, 5).join("\n") : ""}`)
  const failed = report()
  await browser.close()
  process.exitCode = failed ? 1 : 0
}
