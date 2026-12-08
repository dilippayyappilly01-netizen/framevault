import React, { useEffect, useMemo, useRef, useState } from "react"
import { framer } from "framer-plugin"

interface CatalogItem {
  id: string
  name: string
  section: string
  title: string
  engine: string
  defaultBgColor: string
  hasImages: boolean
  intrinsicWidth: number
  intrinsicHeight: number
  moduleUrl: string | null
  hasModuleUrl: boolean
}

const STORAGE_KEY_LICENSE = "fv_framer_license_key"
const STORAGE_KEY_SERVER = "fv_framer_server_url"

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function App() {
  const [serverUrl, setServerUrl] = useState(
    () => localStorage.getItem(STORAGE_KEY_SERVER) || "https://framevault.cloud"
  )
  const [licenseKey, setLicenseKey] = useState(
    () => localStorage.getItem(STORAGE_KEY_LICENSE) || ""
  )
  const [authed, setAuthed] = useState(false)
  const [isOwner, setIsOwner] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [components, setComponents] = useState<CatalogItem[]>([])
  const [sections, setSections] = useState<Array<{ name: string; count: number }>>([])
  const [activeSection, setActiveSection] = useState("all")
  const [query, setQuery] = useState("")

  const [selected, setSelected] = useState<CatalogItem | null>(null)
  const [previewHtml, setPreviewHtml] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)

  const [syncingAll, setSyncingAll] = useState(false)
  const [syncStatus, setSyncStatus] = useState("")
  const cancelSyncRef = useRef(false)

  const cleanServer = useMemo(() => serverUrl.trim().replace(/\/+$/, ""), [serverUrl])

  async function apiFetch(path: string, init: RequestInit = {}) {
    const res = await fetch(`${cleanServer}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${licenseKey.trim()}`,
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`)
    }
    return data
  }

  async function handleConnect(e?: React.FormEvent) {
    if (e) e.preventDefault()
    if (!licenseKey.trim()) {
      setError("Enter your FrameVault license key (OK-PRO-...).")
      return
    }
    setLoading(true)
    setError("")
    try {
      const cat = await apiFetch("/api/framer-plugin/catalog")
      localStorage.setItem(STORAGE_KEY_LICENSE, licenseKey.trim())
      localStorage.setItem(STORAGE_KEY_SERVER, cleanServer)
      setIsOwner(Boolean(cat.isOwner))
      setComponents(cat.components || [])
      setSections(cat.sections || [])
      setAuthed(true)
      if (cat.components?.length > 0) {
        loadPreview(cat.components[0])
      }
    } catch (err: any) {
      setError(err?.message || "Unable to connect to FrameVault server.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (licenseKey.trim()) {
      handleConnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadPreview(item: CatalogItem) {
    setSelected(item)
    setPreviewHtml("")
    try {
      const res = await apiFetch(`/api/framer-plugin/preview/${encodeURIComponent(item.id)}`)
      setPreviewHtml(res.previewHtml || "")
    } catch {
      // Non-fatal preview error
    }
  }

  async function compileOrFindInsertUrl(item: CatalogItem): Promise<{
    insertURL: string
    width: number
    height: number
  }> {
    const codeData = await apiFetch(`/api/framer-plugin/code/${encodeURIComponent(item.id)}`)
    const fileStem = String(codeData.filename || `${codeData.componentName}.tsx`).replace(/\.framer\.tsx$/i, "").replace(/\.tsx$/i, "")
    const targetName = `FrameVault_${fileStem}`
    const tsxCode = String(codeData.tsx || codeData.code || "")

    const existingFiles = await framer.getCodeFiles()
    let codeFile = existingFiles.find(
      f => f.name === targetName || f.name === `${targetName}.tsx` || f.path?.endsWith(`${targetName}.tsx`)
    )

    if (codeFile) {
      await codeFile.setFileContent(tsxCode)
    } else {
      codeFile = await framer.createCodeFile(targetName, tsxCode)
    }

    // Poll until Framer finishes compiling the ES module and exposes insertURL
    for (let attempt = 0; attempt < 28; attempt++) {
      const refreshed = (await framer.getCodeFile(codeFile.id)) || codeFile
      const compExport = (refreshed.exports || []).find(
        (exp: any) => exp && exp.type === "component" && exp.insertURL
      ) as any
      if (compExport?.insertURL) {
        return {
          insertURL: String(compExport.insertURL),
          width: Number(codeData.intrinsicWidth || item.intrinsicWidth || 800),
          height: Number(codeData.intrinsicHeight || item.intrinsicHeight || 600),
        }
      }
      await sleep(250)
    }

    throw new Error(`Timed out waiting for Framer to compile ${targetName}.`)
  }

  async function handleInsert(item: CatalogItem, forceLocalCode = false) {
    setBusyId(item.id)
    try {
      let url = !forceLocalCode && item.moduleUrl ? item.moduleUrl : ""
      let w = item.intrinsicWidth || 800
      let h = item.intrinsicHeight || 600

      if (!url) {
        const compiled = await compileOrFindInsertUrl(item)
        url = compiled.insertURL
        w = compiled.width
        h = compiled.height
      }

      await framer.addComponentInstance({
        url,
        attributes: {
          width: `${w}px`,
          height: `${h}px`,
        },
      })
      framer.notify(`Inserted ${item.name} onto canvas!`)
    } catch (err: any) {
      framer.notify(err?.message || "Failed to insert component", { variant: "error" })
    } finally {
      setBusyId(null)
    }
  }

  async function handleCopyUrl(item: CatalogItem) {
    setBusyId(item.id)
    try {
      let url = item.moduleUrl || ""
      if (!url) {
        const compiled = await compileOrFindInsertUrl(item)
        url = compiled.insertURL
        if (isOwner && url.startsWith("https://")) {
          await apiFetch("/api/framer-plugin/sync-modules", {
            method: "POST",
            body: JSON.stringify({ modules: { [item.id]: url } }),
          }).catch(() => {})
        }
        setComponents(prev =>
          prev.map(c => (c.id === item.id ? { ...c, moduleUrl: url, hasModuleUrl: true } : c))
        )
      }
      await navigator.clipboard.writeText(url)
      framer.notify(`Copied Framer Canvas URL! Press Cmd+V / Ctrl+V on any Framer canvas.`)
    } catch (err: any) {
      framer.notify(err?.message || "Unable to copy module URL", { variant: "error" })
    } finally {
      setBusyId(null)
    }
  }

  async function handleOwnerBulkSync(onlyMissing = true) {
    if (syncingAll) {
      cancelSyncRef.current = true
      return
    }
    cancelSyncRef.current = false
    setSyncingAll(true)
    const targets = onlyMissing ? components.filter(c => !c.hasModuleUrl) : components
    if (targets.length === 0) {
      setSyncStatus("All components already have synced Framer Canvas URLs!")
      setSyncingAll(false)
      return
    }

    const batch: Record<string, string> = {}
    let done = 0
    let syncedTotal = 0

    try {
      for (const item of targets) {
        if (cancelSyncRef.current) break
        done += 1
        setSyncStatus(`Compiling ${done}/${targets.length}: ${item.section}/${item.name}...`)
        try {
          const compiled = await compileOrFindInsertUrl(item)
          if (compiled.insertURL.startsWith("https://")) {
            batch[item.id] = compiled.insertURL
            syncedTotal += 1
            setComponents(prev =>
              prev.map(c =>
                c.id === item.id
                  ? { ...c, moduleUrl: compiled.insertURL, hasModuleUrl: true }
                  : c
              )
            )
          }
        } catch (err: any) {
          console.warn(`Failed compiling ${item.id}:`, err)
        }

        if (Object.keys(batch).length >= 8 || done === targets.length || cancelSyncRef.current) {
          if (Object.keys(batch).length > 0) {
            await apiFetch("/api/framer-plugin/sync-modules", {
              method: "POST",
              body: JSON.stringify({ modules: { ...batch } }),
            })
            for (const k of Object.keys(batch)) delete batch[k]
          }
        }
      }
      setSyncStatus(
        cancelSyncRef.current
          ? `Paused after syncing ${syncedTotal} Framer Canvas URLs.`
          : `Synced ${syncedTotal} Framer Canvas Copy-Paste URLs to FrameVault!`
      )
      framer.notify(`Synced ${syncedTotal} Framer Canvas Copy-Paste URLs!`)
    } catch (err: any) {
      setSyncStatus(`Sync error: ${err?.message || "Failed"}`)
    } finally {
      setSyncingAll(false)
    }
  }

  const syncedCount = useMemo(
    () => components.filter(c => c.hasModuleUrl).length,
    [components]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return components.filter(c => {
      if (activeSection !== "all" && c.section !== activeSection) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        c.engine.toLowerCase().includes(q)
      )
    })
  }, [components, activeSection, query])

  if (!authed) {
    return (
      <div className="fv-plugin">
        <div className="fv-topbar">
          <div className="fv-brand">
            <span>FrameVault</span>
            <span className="fv-badge">Framer</span>
          </div>
        </div>
        <form className="fv-auth" onSubmit={handleConnect}>
          <p className="fv-muted">
            Insert all 243+ animated WebGL shaders, 3D orbs, carousels, cubes, and buttons directly onto your Framer canvas.
          </p>
          <div>
            <div className="fv-label">License Key (or Owner Key)</div>
            <input
              className="fv-input"
              type="password"
              placeholder="OK-PRO-XXXX-XXXX-XXXX-XXXX"
              value={licenseKey}
              onChange={e => setLicenseKey(e.target.value)}
            />
          </div>
          <div>
            <div className="fv-label">FrameVault Server URL</div>
            <input
              className="fv-input"
              type="url"
              placeholder="https://framevault.cloud"
              value={serverUrl}
              onChange={e => setServerUrl(e.target.value)}
            />
          </div>
          {error && <div className="fv-error">{error}</div>}
          <button className="fv-btn fv-btn-primary" type="submit" disabled={loading}>
            {loading ? "Connecting..." : "Unlock FrameVault in Framer"}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="fv-plugin">
      <div className="fv-topbar">
        <div className="fv-brand">
          <span>FrameVault</span>
          <span className="fv-badge">{components.length} Live</span>
        </div>
        <button
          className="fv-btn"
          style={{ padding: "4px 8px", fontSize: "10.5px" }}
          onClick={() => {
            localStorage.removeItem(STORAGE_KEY_LICENSE)
            setAuthed(false)
          }}
        >
          Sign Out
        </button>
      </div>

      {isOwner && (
        <div className="fv-owner-bar">
          <div className="fv-owner-row">
            <span style={{ fontWeight: 600, fontSize: "11px", color: "#93c5fd" }}>
              Owner Canvas URL Sync: {syncedCount} / {components.length} ready
            </span>
            <div style={{ display: "flex", gap: 5 }}>
              <button
                className="fv-btn fv-btn-primary"
                style={{ padding: "4px 8px", fontSize: "10.5px" }}
                onClick={() => handleOwnerBulkSync(true)}
              >
                {syncingAll ? "Stop Sync" : `Sync Missing (${components.length - syncedCount})`}
              </button>
              {!syncingAll && syncedCount > 0 && (
                <button
                  className="fv-btn"
                  style={{ padding: "4px 7px", fontSize: "10px" }}
                  onClick={() => handleOwnerBulkSync(false)}
                  title="Re-compile and re-sync all 243 Framer Canvas URLs"
                >
                  Re-sync All
                </button>
              )}
            </div>
          </div>
          {syncStatus && <div className="fv-muted" style={{ fontSize: "10.5px" }}>{syncStatus}</div>}
        </div>
      )}

      {selected && (
        <div className="fv-preview">
          {previewHtml ? (
            <iframe title={selected.title} srcDoc={previewHtml} sandbox="allow-scripts" />
          ) : (
            <div style={{ display: "grid", placeItems: "center", height: "100%" }} className="fv-muted">
              Loading live 60fps preview...
            </div>
          )}
          <div className="fv-preview-bar">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: "11.5px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {selected.title}
              </div>
              <div className="fv-muted" style={{ fontSize: "10px" }}>
                {selected.section.toUpperCase()} · {selected.intrinsicWidth}×{selected.intrinsicHeight}
              </div>
            </div>
            <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
              <button
                className="fv-btn"
                disabled={busyId === selected.id}
                onClick={() => handleCopyUrl(selected)}
                title="Copy https://framer.com/m/... URL to paste onto any Framer canvas"
              >
                Copy URL
              </button>
              <button
                className="fv-btn fv-btn-primary"
                disabled={busyId === selected.id}
                onClick={() => handleInsert(selected)}
              >
                {busyId === selected.id ? "Inserting..." : "Insert to Canvas"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="fv-controls">
        <input
          className="fv-input"
          placeholder="Search 243+ orbs, shaders, carousels, buttons..."
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <div className="fv-pills">
          <button
            className={`fv-pill ${activeSection === "all" ? "active" : ""}`}
            onClick={() => setActiveSection("all")}
          >
            All ({components.length})
          </button>
          {sections.map(sec => (
            <button
              key={sec.name}
              className={`fv-pill ${activeSection === sec.name ? "active" : ""}`}
              onClick={() => setActiveSection(sec.name)}
            >
              {sec.name.toUpperCase()} ({sec.count})
            </button>
          ))}
        </div>
      </div>

      <div className="fv-list">
        {filtered.map(item => (
          <div
            key={item.id}
            className={`fv-card ${selected?.id === item.id ? "selected" : ""}`}
            onClick={() => loadPreview(item)}
          >
            <div className="fv-card-head">
              <span className="fv-card-sec">{item.section}</span>
              {item.hasModuleUrl && <span className="fv-dot-ready" title="Direct Ctrl+V Canvas URL synced" />}
            </div>
            <div className="fv-card-name" title={item.title}>{item.name}</div>
            <div className="fv-card-actions" onClick={e => e.stopPropagation()}>
              <button
                className="fv-btn fv-btn-primary"
                disabled={busyId === item.id}
                onClick={() => handleInsert(item)}
              >
                {busyId === item.id ? "..." : "Insert"}
              </button>
              <button
                className="fv-btn"
                disabled={busyId === item.id}
                onClick={() => handleCopyUrl(item)}
                title="Copy Ctrl+V Framer Canvas URL"
              >
                URL
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
