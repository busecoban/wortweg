/**
 * Gives a JSON file to the user. Downloads do not work reliably in apps installed on iOS,
 * so an installed app opens the share sheet if the browser can share the file.
 */
export async function exportFile(name: string, json: string): Promise<void> {
  const file = new File([json], name, { type: 'application/json' })

  if (isInstalled() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      // The user closed the share sheet.
      if (error instanceof DOMException && error.name === 'AbortError') return
      throw error
    }
    return
  }

  download(file)
}

function isInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  // The browser may still be reading the file right after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
