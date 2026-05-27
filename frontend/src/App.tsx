import React, { useMemo, useState } from 'react'
import { SettingsPanel, type ReaderSettings } from './components/SettingsPanel'

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [html, setHtml] = useState<string | null>(null)
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>({
    letterSpacing: 0,
    useOpenDyslexic: false,
  })

  const letterSpacingEm = (readerSettings.letterSpacing / 100) * 0.08
  const readerFont = readerSettings.useOpenDyslexic
    ? "OpenDyslexic, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial"
    : "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial"

  function wrapBionicWordsToNoBreak(inputHtml: string) {
    // Each bionic word is encoded as: <strong>prefix</strong>suffix
    // Inline styles (not Tailwind classes) so purge/build never strips them from injected HTML.
    const noBreak = 'display:inline-block;white-space:nowrap'
    return inputHtml.replace(
      /<strong>([^<]+)<\/strong>([A-Za-z']*)/g,
      (_m, bold, rest) =>
        `<span style="${noBreak}"><strong>${bold}</strong>${rest}</span>`
    )
  }

  const readerStyle = useMemo(
    () =>
      ({
        ['--ff-letter-spacing' as never]: `${letterSpacingEm}em`,
        ['--ff-reader-font' as never]: readerFont,
      }) as React.CSSProperties,
    [letterSpacingEm, readerFont]
  )

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!selectedFile) {
      setError('Please choose a PDF file first.')
      return
    }

    if (selectedFile.type && selectedFile.type !== 'application/pdf') {
      setError('Only PDF files are supported.')
      return
    }

    const formData = new FormData()
    formData.append('file', selectedFile)

    setIsUploading(true)
    setHtml(null)

    try {
      const response = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        const message =
          (data && typeof data.error === 'string' && data.error) ||
          `Upload failed with status ${response.status}.`
        throw new Error(message)
      }

      const data: { ok: boolean; html?: string; error?: string } = await response.json()
      if (!data.ok) {
        throw new Error(data.error || 'Upload failed on the server.')
      }

      const processed = wrapBionicWordsToNoBreak(data.html ?? '')
      setHtml(processed)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error while uploading PDF.'
      setError(message)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <>
      <main className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-8 lg:grid-cols-[380px_minmax(0,1fr)]">
        <section className="rounded-2xl border border-stone-800 bg-stone-900/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.22)] backdrop-blur">
          <header className="text-left">
            <h1 className="text-xl font-semibold tracking-tight text-stone-50">FocusFlow PDF Reader</h1>
            <p className="mt-2 text-sm leading-6 text-stone-400">
              Upload a PDF. We extract text, split into short reading chunks, then apply bionic emphasis.
            </p>
          </header>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2 border-b border-stone-800 pb-4">
              <label className="text-left text-sm font-medium text-stone-200">PDF upload</label>

              <label
                className="group relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-700 bg-stone-950/40 px-4 py-6 text-center transition-colors hover:border-stone-500 focus-within:ring-2 focus-within:ring-stone-500 focus-within:ring-offset-2 focus-within:ring-offset-stone-950"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const file = e.dataTransfer.files?.[0] ?? null
                  if (file) {
                    setSelectedFile(file)
                    setHtml(null)
                    setError(null)
                  }
                }}
              >
                <input
                  className="sr-only"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null
                    setSelectedFile(file)
                    setHtml(null)
                    setError(null)
                  }}
                />
                <svg
                  className="h-6 w-6 text-stone-300 transition-colors group-hover:text-stone-100"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 16V4m0 0 4 4M12 4 8 8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 16.5c0 1.933 1.567 3.5 3.5 3.5h9A3.5 3.5 0 0 0 20 16.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="text-sm font-medium text-stone-200">Drag & drop your PDF</div>
                <div className="text-xs text-stone-400">or click to browse</div>
                {selectedFile && (
                  <div className="mt-2 max-w-full truncate text-xs text-stone-300">
                    Selected: <span className="font-medium text-stone-100">{selectedFile.name}</span>
                  </div>
                )}
              </label>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-left text-sm text-red-200">
                {error}
              </div>
            )}

            <button
              className="w-full rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2 focus:ring-offset-stone-950 disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isUploading}
            >
              {isUploading ? 'Processing…' : 'Upload & Process'}
            </button>
          </form>

          <div className="mt-5 border-t border-stone-800 pt-4">
            <SettingsPanel settings={readerSettings} onChange={setReaderSettings} />
          </div>
        </section>

        <section className="rounded-2xl border border-stone-800 bg-stone-900/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.22)] backdrop-blur">
          <div className="flex items-center justify-between">
            <h2 className="text-left text-sm font-semibold text-stone-200">Processed text</h2>
          </div>

          <div className="mt-4">
            {!html && !isUploading && !error && (
              <p className="text-left text-sm leading-6 text-stone-400">
                Upload a PDF to see the processed reading view here.
              </p>
            )}
            {isUploading && (
              <p className="text-left text-sm leading-6 text-stone-400">
                Parsing and processing your PDF…
              </p>
            )}
            {html && (
              <div
                className="ff-reader max-h-[70vh] overflow-auto rounded-2xl border border-stone-200/60 bg-[#FDFBF7] px-12 py-10 text-left font-sans text-lg leading-loose text-stone-600 shadow-[0_8px_30px_rgb(0,0,0,0.04)] focus:outline-none focus:ring-2 focus:ring-stone-500 focus:ring-offset-2 focus:ring-offset-stone-950"
                tabIndex={0}
                role="region"
                aria-label="Processed PDF text"
                style={readerStyle}
                // html came from our own backend, already escaped there and only uses <p>, <strong>, <br/>.
                dangerouslySetInnerHTML={{ __html: html }}
              />
            )}
          </div>
        </section>
      </main>
    </>
  )
}

export default App
